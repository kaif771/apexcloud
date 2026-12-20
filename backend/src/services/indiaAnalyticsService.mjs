export const INDIAN_CITY_CATALOG = [
  { city: 'Mumbai', state: 'Maharashtra', aliases: ['mumbai', 'bombay', 'navi mumbai', 'thane'] },
  { city: 'Pune', state: 'Maharashtra', aliases: ['pune', 'poona', 'pimpri'] },
  { city: 'Delhi', state: 'Delhi', aliases: ['delhi', 'new delhi', 'ncr', 'noida', 'gurugram', 'gurgaon'] },
  { city: 'Bengaluru', state: 'Karnataka', aliases: ['bengaluru', 'bangalore'] },
  { city: 'Hyderabad', state: 'Telangana', aliases: ['hyderabad', 'secunderabad'] },
  { city: 'Chennai', state: 'Tamil Nadu', aliases: ['chennai', 'madras'] },
  { city: 'Kolkata', state: 'West Bengal', aliases: ['kolkata', 'calcutta'] },
  { city: 'Ahmedabad', state: 'Gujarat', aliases: ['ahmedabad'] },
  { city: 'Jaipur', state: 'Rajasthan', aliases: ['jaipur'] },
  { city: 'Lucknow', state: 'Uttar Pradesh', aliases: ['lucknow'] },
  { city: 'Bhopal', state: 'Madhya Pradesh', aliases: ['bhopal'] },
  { city: 'Kochi', state: 'Kerala', aliases: ['kochi', 'cochin', 'ernakulam'] },
  { city: 'Chandigarh', state: 'Chandigarh', aliases: ['chandigarh'] },
  { city: 'Surat', state: 'Gujarat', aliases: ['surat'] },
  { city: 'Nagpur', state: 'Maharashtra', aliases: ['nagpur'] },
  { city: 'Indore', state: 'Madhya Pradesh', aliases: ['indore'] },
  { city: 'Patna', state: 'Bihar', aliases: ['patna'] },
  { city: 'Guwahati', state: 'Assam', aliases: ['guwahati'] },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', aliases: ['visakhapatnam', 'vizag'] },
  { city: 'Bhubaneswar', state: 'Odisha', aliases: ['bhubaneswar'] },
  { city: 'Thiruvananthapuram', state: 'Kerala', aliases: ['thiruvananthapuram', 'trivandrum'] },
  { city: 'Vadodara', state: 'Gujarat', aliases: ['vadodara', 'baroda'] },
  { city: 'Coimbatore', state: 'Tamil Nadu', aliases: ['coimbatore'] },
  { city: 'Varanasi', state: 'Uttar Pradesh', aliases: ['varanasi', 'banaras'] },
  { city: 'Dehradun', state: 'Uttarakhand', aliases: ['dehradun'] },
  { city: 'Panaji', state: 'Goa', aliases: ['panaji', 'goa'] },
  { city: 'Shimla', state: 'Himachal Pradesh', aliases: ['shimla'] },
  { city: 'Srinagar', state: 'Jammu and Kashmir', aliases: ['srinagar'] },
  { city: 'Gangtok', state: 'Sikkim', aliases: ['gangtok'] },
  { city: 'Imphal', state: 'Manipur', aliases: ['imphal'] },
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeEventLabel(raw) {
  const cleaned = String(raw || 'Holiday Exchange')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[redacted]')
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
  return cleaned.slice(0, 80) || 'Holiday Exchange';
}

export function matchIndianCity(rawCity) {
  const normalized = String(rawCity || '').trim().toLowerCase();
  if (!normalized) return null;
  for (const entry of INDIAN_CITY_CATALOG) {
    if (
      entry.aliases.some((alias) => {
        const pattern = new RegExp(`\\b${escapeRegex(alias)}\\b`, 'i');
        return pattern.test(normalized);
      })
    ) {
      return { city: entry.city, state: entry.state };
    }
  }
  return null;
}

/**
 * Server-side privacy-preserving aggregation over ExchangeGroup records.
 * Never exposes participant names, emails, tokens, addresses, or secret assignments.
 */
export function aggregateIndiaCityStats(groups = []) {
  const cityBuckets = new Map();
  let totalParticipants = 0;
  let mappedParticipantsCount = 0;
  let unmappedParticipantsCount = 0;

  for (const group of Array.isArray(groups) ? groups : []) {
    const groupName = sanitizeEventLabel(group?.name);
    const groupStatus = String(group?.status || 'open');
    const participants = Array.isArray(group?.participants) ? group.participants : [];

    for (const p of participants) {
      if (p?.status === 'dropped') continue;
      totalParticipants += 1;

      const matched = matchIndianCity(p?.city);
      if (!matched) {
        unmappedParticipantsCount += 1;
        continue;
      }

      mappedParticipantsCount += 1;
      const existing = cityBuckets.get(matched.city) || {
        city: matched.city,
        state: matched.state,
        participantCount: 0,
        wishlistCompletedCount: 0,
        revealedCount: 0,
        eventNames: new Set(),
        drawnEvents: new Set(),
      };

      existing.participantCount += 1;
      if (Array.isArray(p?.wishlist) && p.wishlist.length > 0) {
        existing.wishlistCompletedCount += 1;
      }
      if (p?.revealedAt) {
        existing.revealedCount += 1;
      }
      existing.eventNames.add(groupName);
      if (groupStatus === 'drawn') {
        existing.drawnEvents.add(groupName);
      }

      cityBuckets.set(matched.city, existing);
    }
  }

  const cities = Array.from(cityBuckets.values()).map((bucket) => {
    const wishlistCompletionRate =
      bucket.participantCount > 0
        ? Math.round((bucket.wishlistCompletedCount / bucket.participantCount) * 100)
        : 0;

    const eventNames = Array.from(bucket.eventNames);
    const recentActivity = [];
    if (bucket.drawnEvents.size > 0) {
      recentActivity.push(
        `Matching draw completed for ${Array.from(bucket.drawnEvents).slice(0, 2).join(', ')}`,
      );
    }
    if (bucket.wishlistCompletedCount > 0) {
      recentActivity.push(
        `${bucket.wishlistCompletedCount} of ${bucket.participantCount} participant(s) have wishlist items`,
      );
    }
    if (bucket.revealedCount > 0) {
      recentActivity.push(`${bucket.revealedCount} match reveal(s) opened`);
    }

    return {
      city: bucket.city,
      state: bucket.state,
      participantCount: bucket.participantCount,
      wishlistCompletedCount: bucket.wishlistCompletedCount,
      wishlistCompletionRate,
      revealedCount: bucket.revealedCount,
      activeEventCount: eventNames.length,
      eventNames,
      recentActivity,
    };
  });

  // Sort Mumbai & Pune first when active, then by participant count desc
  cities.sort((a, b) => {
    const priority = (name) => (name === 'Mumbai' ? 0 : name === 'Pune' ? 1 : 2);
    const pa = priority(a.city);
    const pb = priority(b.city);
    if (pa !== pb) return pa - pb;
    if (b.participantCount !== a.participantCount) {
      return b.participantCount - a.participantCount;
    }
    return a.city.localeCompare(b.city);
  });

  return {
    totalGroups: groups.length,
    totalParticipants,
    mappedParticipantsCount,
    unmappedParticipantsCount,
    cities,
  };
}
