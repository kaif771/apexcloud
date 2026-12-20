import crypto from 'node:crypto';

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildBlockedMap(participantIds, exclusions = []) {
  const activeSet = new Set(participantIds);
  const blocked = new Map();

  for (const id of participantIds) {
    blocked.set(id, new Set([id]));
  }

  for (const rule of Array.isArray(exclusions) ? exclusions : []) {
    if (!rule || !activeSet.has(rule.fromId) || !activeSet.has(rule.toId)) continue;
    blocked.get(rule.fromId)?.add(rule.toId);
    if (rule.bidirectional) {
      blocked.get(rule.toId)?.add(rule.fromId);
    }
  }

  return blocked;
}

export function isEdgeAllowed(giverId, recipientId, blocked) {
  if (giverId === recipientId) return false;
  return !(blocked.get(giverId)?.has(recipientId) ?? false);
}

function hasCompleteMatching(ids, blocked) {
  const matchToGiver = new Map();

  const tryAugment = (giverId, visitedRecipients) => {
    const blockedForGiver = blocked.get(giverId) ?? new Set();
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

export function analyzeFeasibility(participants = [], exclusions = []) {
  const safeParticipants = Array.isArray(participants) ? participants : [];
  const safeExclusions = Array.isArray(exclusions) ? exclusions : [];
  const active = safeParticipants.filter((p) => p.status === 'active');
  const activeIds = active.map((p) => p.id);
  const issues = [];

  if (active.length < 3) {
    issues.push(
      `Need at least 3 active participants to run a Secret Santa draw (currently ${active.length}).`,
    );
    return { feasible: false, activeCount: active.length, issues };
  }

  const blocked = buildBlockedMap(activeIds, safeExclusions);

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

export function generateValidDraw(participants = [], exclusions = []) {
  const safeParticipants = Array.isArray(participants) ? participants : [];
  const safeExclusions = Array.isArray(exclusions) ? exclusions : [];
  const diagnostic = analyzeFeasibility(safeParticipants, safeExclusions);
  if (!diagnostic.feasible) {
    return { ok: false, reason: diagnostic.issues[0] ?? 'Draw constraints are infeasible.' };
  }

  const active = safeParticipants.filter((p) => p.status === 'active');
  const activeIds = active.map((p) => p.id);
  const blocked = buildBlockedMap(activeIds, safeExclusions);

  const candidateMap = new Map();
  for (const id of activeIds) {
    candidateMap.set(
      id,
      shuffleArray(activeIds.filter((t) => isEdgeAllowed(id, t, blocked))),
    );
  }

  const orderedGivers = shuffleArray(activeIds).sort(
    (a, b) => (candidateMap.get(a)?.length ?? 0) - (candidateMap.get(b)?.length ?? 0),
  );

  const usedRecipients = new Set();
  const result = new Map();
  let steps = 0;
  const maxSteps = 200_000;

  const backtrack = (index) => {
    if (index === orderedGivers.length) return true;
    if (++steps > maxSteps) return false;

    const giverId = orderedGivers[index];
    const candidates = candidateMap.get(giverId) ?? [];

    for (const recipientId of candidates) {
      if (usedRecipients.has(recipientId)) continue;
      usedRecipients.add(recipientId);
      result.set(giverId, recipientId);

      if (backtrack(index + 1)) return true;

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

  return {
    ok: true,
    assignments: activeIds.map((giverId) => ({
      giverId,
      recipientId: result.get(giverId),
    })),
  };
}

export function repairDrawAfterDropout(
  participants = [],
  exclusions = [],
  currentAssignments = [],
  droppedId,
  nowIso = new Date().toISOString(),
) {
  const safeParticipants = Array.isArray(participants) ? participants : [];
  const safeExclusions = Array.isArray(exclusions) ? exclusions : [];
  const safeAssignments = Array.isArray(currentAssignments) ? currentAssignments : [];
  const droppedParticipant = safeParticipants.find((p) => p.id === droppedId);
  if (!droppedParticipant) {
    return { ok: false, reason: 'Participant not found.' };
  }
  if (droppedParticipant.status === 'dropped') {
    return { ok: false, reason: 'Participant has already dropped out.' };
  }

  const remainingActive = safeParticipants.filter(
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
  const blocked = buildBlockedMap(remainingIds, safeExclusions);

  if (!hasCompleteMatching(remainingIds, blocked)) {
    return {
      ok: false,
      reason:
        'Remaining off-limits rules make a valid assignment impossible without relaxing an exclusion or adding a participant.',
    };
  }

  const giverOfDropped = safeAssignments.find((a) => a.recipientId === droppedId)?.giverId;
  const recipientOfDropped = safeAssignments.find((a) => a.giverId === droppedId)?.recipientId;

  const remainingEdges = safeAssignments.filter(
    (a) =>
      a.giverId !== droppedId &&
      a.recipientId !== droppedId &&
      remainingIds.includes(a.giverId) &&
      remainingIds.includes(a.recipientId),
  );

  const revealedSet = new Set(
    remainingActive.filter((p) => Boolean(p.revealedAt)).map((p) => p.id),
  );

  if (
    giverOfDropped &&
    recipientOfDropped &&
    giverOfDropped !== droppedId &&
    recipientOfDropped !== droppedId &&
    isEdgeAllowed(giverOfDropped, recipientOfDropped, blocked) &&
    remainingEdges.length === remainingIds.length - 1
  ) {
    const nextAssignments = [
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
        const nextAssignments = remainingEdges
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

  const prevTargetByGiver = new Map();
  for (const edge of remainingEdges) {
    prevTargetByGiver.set(edge.giverId, edge.recipientId);
  }

  const candidatesByGiver = new Map();
  for (const gid of remainingIds) {
    const prevTarget = prevTargetByGiver.get(gid);
    const allowed = remainingIds.filter((tid) => isEdgeAllowed(gid, tid, blocked));
    allowed.sort((a, b) => (a === prevTarget ? -1 : b === prevTarget ? 1 : 0));
    candidatesByGiver.set(gid, allowed);
  }

  const orderedGivers = [...remainingIds].sort((a, b) => {
    const revDiff = (revealedSet.has(b) ? 1 : 0) - (revealedSet.has(a) ? 1 : 0);
    if (revDiff !== 0) return revDiff;
    return (candidatesByGiver.get(a)?.length ?? 0) - (candidatesByGiver.get(b)?.length ?? 0);
  });

  let bestCost = Number.POSITIVE_INFINITY;
  let bestMap = null;
  const currentMap = new Map();
  const usedRecipients = new Set();
  let iterations = 0;
  const maxIterations = 120_000;

  const search = (idx, costSoFar) => {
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

  let finalMap = bestMap;
  let strategy = 'minimal-swap';

  if (!finalMap) {
    const fallback = generateValidDraw(remainingActive, safeExclusions);
    if (!fallback.ok) {
      return fallback;
    }
    finalMap = new Map(fallback.assignments.map((a) => [a.giverId, a.recipientId]));
    strategy = 'unrevealed-redraw';
  }

  let affectedCount = 0;
  const nextAssignments = remainingIds.map((gid) => {
    const nextTarget = finalMap.get(gid);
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

export function sanitizeGroupForOrganizer(group) {
  const assignmentByGiver = new Map((group.assignments ?? []).map((a) => [a.giverId, a]));

  return {
    code: group.code,
    name: group.name,
    budgetMin: group.budgetMin,
    budgetMax: group.budgetMax,
    currency: group.currency,
    exchangeDate: group.exchangeDate,
    status: group.status,
    drawnAt: group.drawnAt,
    createdAt: group.createdAt,
    updatedAt: group.updatedAt,
    version: group.version ?? 1,
    allowSelfJoin: group.allowSelfJoin !== false,
    participants: (group.participants ?? []).map((p) => {
      const assignment = assignmentByGiver.get(p.id);
      return {
        id: p.id,
        name: p.name,
        city: p.city,
        status: p.status,
        revealedAt: p.revealedAt,
        giftStatus: p.giftStatus,
        wishlistCount: (p.wishlist ?? []).length,
        hasUpdatedMatch: Boolean(assignment?.repairedFromDropout),
      };
    }),
    exclusions: group.exclusions ?? [],
    repairLogs: group.repairLogs ?? [],
    assignmentCount: (group.assignments ?? []).length,
  };
}

export function sanitizeGroupPublic(group) {
  const activeCount = (group.participants ?? []).filter((p) => p.status === 'active').length;
  return {
    code: group.code,
    name: group.name,
    budgetMin: group.budgetMin,
    budgetMax: group.budgetMax,
    currency: group.currency,
    exchangeDate: group.exchangeDate,
    status: group.status,
    participantCount: activeCount,
    joinOpen: group.status === 'setup' && group.allowSelfJoin !== false,
  };
}
