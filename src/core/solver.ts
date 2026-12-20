import type {
  DrawAssignment,
  ExclusionRule,
  FeasibilityDiagnostic,
  Participant,
  RepairLogEntry,
  RepairStrategy,
  SanitizedExchangeGroup,
  ExchangeGroup,
} from './types';

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    let rand = Math.random();
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      rand = buf[0] / 4294967296;
    }
    const j = Math.floor(rand * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildBlockedMap(
  participantIds: string[],
  exclusions: ExclusionRule[],
): Map<string, Set<string>> {
  const activeSet = new Set(participantIds);
  const blocked = new Map<string, Set<string>>();

  for (const id of participantIds) {
    blocked.set(id, new Set([id])); // Always block self-assignment
  }

  for (const rule of exclusions) {
    if (!activeSet.has(rule.fromId) || !activeSet.has(rule.toId)) continue;
    blocked.get(rule.fromId)?.add(rule.toId);
    if (rule.bidirectional) {
      blocked.get(rule.toId)?.add(rule.fromId);
    }
  }

  return blocked;
}

export function isEdgeAllowed(
  giverId: string,
  recipientId: string,
  blocked: Map<string, Set<string>>,
): boolean {
  if (giverId === recipientId) return false;
  return !(blocked.get(giverId)?.has(recipientId) ?? false);
}

/**
 * Checks whether a complete Secret Santa bijection exists using maximum
 * bipartite matching (Kuhn's augmenting-path algorithm).
 */
function hasCompleteMatching(
  ids: string[],
  blocked: Map<string, Set<string>>,
): boolean {
  const matchToGiver = new Map<string, string>();

  const tryAugment = (giverId: string, visitedRecipients: Set<string>): boolean => {
    const blockedForGiver = blocked.get(giverId) ?? new Set<string>();
    for (const recipientId of ids) {
      if (blockedForGiver.has(recipientId) || visitedRecipients.has(recipientId)) {
        continue;
      }
      visitedRecipients.add(recipientId);
      const currentOwner = matchToGiver.get(recipientId);
      if (!currentOwner || tryAugment(currentOwner, visitedRecipients)) {
        matchToGiver.set(recipientId, giverId);
        return true;
      }
    }
    return false;
  };

  for (const giverId of ids) {
    if (!tryAugment(giverId, new Set())) {
      return false;
    }
  }

  return true;
}

export function analyzeFeasibility(
  participants: Participant[],
  exclusions: ExclusionRule[],
): FeasibilityDiagnostic {
  const active = participants.filter((p) => p.status === 'active');
  const activeIds = active.map((p) => p.id);
  const issues: string[] = [];

  if (active.length < 3) {
    issues.push(
      `Need at least 3 active participants to run a Secret Santa draw (currently ${active.length}).`,
    );
    return { feasible: false, activeCount: active.length, issues };
  }

  const blocked = buildBlockedMap(activeIds, exclusions);

  for (const giver of active) {
    const validTargets = activeIds.filter((tid) => isEdgeAllowed(giver.id, tid, blocked));
    if (validTargets.length === 0) {
      issues.push(`${giver.name} has no eligible recipients left under the current off-limits rules.`);
    }
  }

  for (const recipient of active) {
    const validGivers = activeIds.filter((gid) => isEdgeAllowed(gid, recipient.id, blocked));
    if (validGivers.length === 0) {
      issues.push(`Nobody is eligible to draw ${recipient.name} under the current off-limits rules.`);
    }
  }

  if (issues.length === 0 && !hasCompleteMatching(activeIds, blocked)) {
    issues.push(
      'The combined off-limits rules form a bottleneck that prevents everyone from having a unique match. Remove at least one exclusion rule.',
    );
  }

  return {
    feasible: issues.length === 0,
    activeCount: active.length,
    issues,
  };
}

/**
 * Generates a randomized valid Secret Santa bijection satisfying all exclusion
 * rules using MRV (Minimum Remaining Values) backtracking.
 */
export function generateValidDraw(
  participants: Participant[],
  exclusions: ExclusionRule[],
): { ok: true; assignments: DrawAssignment[] } | { ok: false; reason: string } {
  const diagnostic = analyzeFeasibility(participants, exclusions);
  if (!diagnostic.feasible) {
    return { ok: false, reason: diagnostic.issues[0] ?? 'Draw constraints are infeasible.' };
  }

  const active = participants.filter((p) => p.status === 'active');
  const activeIds = active.map((p) => p.id);
  const blocked = buildBlockedMap(activeIds, exclusions);

  // Order givers by fewest valid targets (MRV) with random tie-breaking
  const candidateMap = new Map<string, string[]>();
  for (const id of activeIds) {
    const targets = shuffleArray(activeIds.filter((t) => isEdgeAllowed(id, t, blocked)));
    candidateMap.set(id, targets);
  }

  const orderedGivers = shuffleArray(activeIds).sort(
    (a, b) => (candidateMap.get(a)?.length ?? 0) - (candidateMap.get(b)?.length ?? 0),
  );

  const usedRecipients = new Set<string>();
  const result = new Map<string, string>();
  let steps = 0;
  const maxSteps = 200_000;

  const backtrack = (index: number): boolean => {
    if (index === orderedGivers.length) return true;
    if (++steps > maxSteps) return false;

    const giverId = orderedGivers[index];
    const candidates = candidateMap.get(giverId) ?? [];

    for (const recipientId of candidates) {
      if (usedRecipients.has(recipientId)) continue;
      usedRecipients.add(recipientId);
      result.set(giverId, recipientId);

      if (backtrack(index + 1)) {
        return true;
      }

      usedRecipients.delete(recipientId);
      result.delete(giverId);
    }

    return false;
  };

  if (!backtrack(0)) {
    return {
      ok: false,
      reason: 'Could not find a valid draw satisfying all off-limits pairs.',
    };
  }

  const assignments: DrawAssignment[] = activeIds.map((giverId) => ({
    giverId,
    recipientId: result.get(giverId)!,
  }));

  return { ok: true, assignments };
}

/**
 * Repairs an active draw when a participant drops out, WITHOUT revealing
 * assignments and minimizing disruption to existing (especially revealed) matches.
 */
export function repairDrawAfterDropout(
  participants: Participant[],
  exclusions: ExclusionRule[],
  currentAssignments: DrawAssignment[],
  droppedId: string,
  nowIso: string = new Date().toISOString(),
):
  | { ok: true; assignments: DrawAssignment[]; repairLog: RepairLogEntry }
  | { ok: false; reason: string } {
  const droppedParticipant = participants.find((p) => p.id === droppedId);
  if (!droppedParticipant) {
    return { ok: false, reason: 'Participant not found.' };
  }
  if (droppedParticipant.status === 'dropped') {
    return { ok: false, reason: 'Participant has already dropped out.' };
  }

  const remainingActive = participants.filter(
    (p) => p.status === 'active' && p.id !== droppedId,
  );
  if (remainingActive.length < 3) {
    return {
      ok: false,
      reason:
        'Fewer than 3 active participants remain after this dropout. Add a replacement participant or run a fresh draw once more people join.',
    };
  }

  const remainingIds = remainingActive.map((p) => p.id);
  const blocked = buildBlockedMap(remainingIds, exclusions);

  if (!hasCompleteMatching(remainingIds, blocked)) {
    return {
      ok: false,
      reason:
        'Remaining off-limits rules make a valid assignment impossible without relaxing an exclusion or adding a participant.',
    };
  }

  const giverOfDropped = currentAssignments.find((a) => a.recipientId === droppedId)?.giverId;
  const recipientOfDropped = currentAssignments.find((a) => a.giverId === droppedId)?.recipientId;

  const remainingEdges = currentAssignments.filter(
    (a) =>
      a.giverId !== droppedId &&
      a.recipientId !== droppedId &&
      remainingIds.includes(a.giverId) &&
      remainingIds.includes(a.recipientId),
  );

  const revealedSet = new Set(
    remainingActive.filter((p) => Boolean(p.revealedAt)).map((p) => p.id),
  );

  // Strategy 1: Direct Bridge (G -> X -> R becomes G -> R)
  if (
    giverOfDropped &&
    recipientOfDropped &&
    giverOfDropped !== droppedId &&
    recipientOfDropped !== droppedId &&
    isEdgeAllowed(giverOfDropped, recipientOfDropped, blocked) &&
    remainingEdges.length === remainingIds.length - 1
  ) {
    const nextAssignments: DrawAssignment[] = [
      ...remainingEdges,
      {
        giverId: giverOfDropped,
        recipientId: recipientOfDropped,
        updatedAt: nowIso,
        repairedFromDropout: true,
      },
    ];

    const preservedCount = remainingIds.length - 1;
    return {
      ok: true,
      assignments: nextAssignments,
      repairLog: {
        id: `repair-${Date.now()}`,
        timestamp: nowIso,
        droppedParticipantId: droppedId,
        droppedParticipantName: droppedParticipant.name,
        strategy: 'direct-bridge',
        affectedCount: 1,
        preservedCount,
        summary: `Direct bridge applied after ${droppedParticipant.name} dropped out: 1 envelope updated, ${preservedCount} unchanged, 0 assignments exposed.`,
      },
    };
  }

  // Strategy 2: Single 1-Swap (G -> T, H -> R), preferring unrevealed helper H
  if (
    giverOfDropped &&
    recipientOfDropped &&
    remainingEdges.length === remainingIds.length - 1
  ) {
    const sortedHelpers = [...remainingEdges].sort((a, b) => {
      const aRevealed = revealedSet.has(a.giverId) ? 1 : 0;
      const bRevealed = revealedSet.has(b.giverId) ? 1 : 0;
      return aRevealed - bRevealed;
    });

    for (const helperEdge of sortedHelpers) {
      const H = helperEdge.giverId;
      const T = helperEdge.recipientId;
      if (
        isEdgeAllowed(giverOfDropped, T, blocked) &&
        isEdgeAllowed(H, recipientOfDropped, blocked)
      ) {
        const nextAssignments: DrawAssignment[] = remainingEdges
          .filter((e) => e.giverId !== H)
          .concat([
            {
              giverId: giverOfDropped,
              recipientId: T,
              updatedAt: nowIso,
              repairedFromDropout: true,
            },
            {
              giverId: H,
              recipientId: recipientOfDropped,
              updatedAt: nowIso,
              repairedFromDropout: true,
            },
          ]);

        const preservedCount = remainingIds.length - 2;
        return {
          ok: true,
          assignments: nextAssignments,
          repairLog: {
            id: `repair-${Date.now()}`,
            timestamp: nowIso,
            droppedParticipantId: droppedId,
            droppedParticipantName: droppedParticipant.name,
            strategy: 'minimal-swap',
            affectedCount: 2,
            preservedCount,
            summary: `Direct bridge was blocked by off-limits rules, so a minimal 2-person swap repaired ${droppedParticipant.name}'s dropout: 2 envelopes updated, ${preservedCount} unchanged, 0 assignments exposed.`,
          },
        };
      }
    }
  }

  // Strategy 3: Minimum-Perturbation Branch-and-Bound Solver
  const prevTargetByGiver = new Map<string, string>();
  for (const edge of remainingEdges) {
    prevTargetByGiver.set(edge.giverId, edge.recipientId);
  }

  const candidatesByGiver = new Map<string, string[]>();
  for (const gid of remainingIds) {
    const prevTarget = prevTargetByGiver.get(gid);
    const allowed = remainingIds.filter((tid) => isEdgeAllowed(gid, tid, blocked));
    // Put previous target first so branch-and-bound finds low-cost solutions quickly
    allowed.sort((a, b) => (a === prevTarget ? -1 : b === prevTarget ? 1 : 0));
    candidatesByGiver.set(gid, allowed);
  }

  // Prioritize revealed givers and fewest candidates first
  const orderedGivers = [...remainingIds].sort((a, b) => {
    const revDiff = (revealedSet.has(b) ? 1 : 0) - (revealedSet.has(a) ? 1 : 0);
    if (revDiff !== 0) return revDiff;
    return (candidatesByGiver.get(a)?.length ?? 0) - (candidatesByGiver.get(b)?.length ?? 0);
  });

  let bestCost = Number.POSITIVE_INFINITY;
  let bestMap: Map<string, string> | null = null;
  const currentMap = new Map<string, string>();
  const usedRecipients = new Set<string>();
  let iterations = 0;
  const maxIterations = 120_000;

  const search = (idx: number, costSoFar: number) => {
    if (costSoFar >= bestCost) return;
    if (idx === orderedGivers.length) {
      bestCost = costSoFar;
      bestMap = new Map(currentMap);
      return;
    }
    if (++iterations > maxIterations) return;

    const gid = orderedGivers[idx];
    const prev = prevTargetByGiver.get(gid);
    const changePenalty = revealedSet.has(gid) ? 100 : 1;
    const candidates = candidatesByGiver.get(gid) ?? [];

    for (const tid of candidates) {
      if (usedRecipients.has(tid)) continue;
      const edgeCost = prev === tid ? 0 : changePenalty;
      if (costSoFar + edgeCost >= bestCost) continue;

      usedRecipients.add(tid);
      currentMap.set(gid, tid);
      search(idx + 1, costSoFar + edgeCost);
      usedRecipients.delete(tid);
      currentMap.delete(gid);
    }
  };

  search(0, 0);

  let finalMap: Map<string, string> | null = bestMap;
  let strategy: RepairStrategy = 'minimal-swap';

  if (!finalMap) {
    // Safety fallback if search budget exceeded on a large dense graph
    const fallback = generateValidDraw(remainingActive, exclusions);
    if (!fallback.ok) {
      return fallback;
    }
    finalMap = new Map(fallback.assignments.map((a) => [a.giverId, a.recipientId]));
    strategy = 'unrevealed-redraw';
  }

  let affectedCount = 0;
  const nextAssignments: DrawAssignment[] = remainingIds.map((gid) => {
    const nextTarget = finalMap!.get(gid)!;
    const prevTarget = prevTargetByGiver.get(gid);
    const changed = prevTarget !== nextTarget;
    if (changed) affectedCount += 1;
    const existingEdge = remainingEdges.find((e) => e.giverId === gid);
    return {
      giverId: gid,
      recipientId: nextTarget,
      updatedAt: changed ? nowIso : existingEdge?.updatedAt,
      repairedFromDropout: changed ? true : existingEdge?.repairedFromDropout,
    };
  });

  const preservedCount = remainingIds.length - affectedCount;

  return {
    ok: true,
    assignments: nextAssignments,
    repairLog: {
      id: `repair-${Date.now()}`,
      timestamp: nowIso,
      droppedParticipantId: droppedId,
      droppedParticipantName: droppedParticipant.name,
      strategy,
      affectedCount,
      preservedCount,
      summary: `Minimal-perturbation repair completed for ${droppedParticipant.name}'s dropout: ${affectedCount} envelope${affectedCount === 1 ? '' : 's'} updated, ${preservedCount} unchanged, 0 assignments exposed.`,
    },
  };
}

/**
 * Strips all assignment edges and secret participant tokens before returning
 * group data to the organizer UI.
 */
export function sanitizeGroupForOrganizer(group: ExchangeGroup): SanitizedExchangeGroup {
  const assignmentByGiver = new Map(group.assignments.map((a) => [a.giverId, a]));

  return {
    code: group.code,
    name: group.name,
    budgetMin: group.budgetMin,
    budgetMax: group.budgetMax,
    currency: group.currency,
    exchangeDate: group.exchangeDate,
    status: group.status,
    drawnAt: group.drawnAt,
    allowSelfJoin: true,
    participants: group.participants.map((p) => {
      const assignment = assignmentByGiver.get(p.id);
      return {
        id: p.id,
        name: p.name,
        city: p.city,
        status: p.status,
        revealedAt: p.revealedAt,
        giftStatus: p.giftStatus,
        wishlistCount: p.wishlist.length,
        hasUpdatedMatch: Boolean(assignment?.repairedFromDropout),
      };
    }),
    exclusions: group.exclusions,
    repairLogs: group.repairLogs,
    assignmentCount: group.assignments.length,
  };
}
