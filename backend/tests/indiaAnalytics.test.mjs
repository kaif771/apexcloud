import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateIndiaCityStats,
  matchIndianCity,
} from '../src/services/indiaAnalyticsService.mjs';

test('matchIndianCity resolves verified Indian cities and aliases', () => {
  assert.deepEqual(matchIndianCity('Mumbai, MH'), { city: 'Mumbai', state: 'Maharashtra' });
  assert.deepEqual(matchIndianCity('Pune'), { city: 'Pune', state: 'Maharashtra' });
  assert.deepEqual(matchIndianCity('Bangalore'), { city: 'Bengaluru', state: 'Karnataka' });
  assert.deepEqual(matchIndianCity('New Delhi'), { city: 'Delhi', state: 'Delhi' });
  assert.equal(matchIndianCity('Seattle, WA'), null);
  assert.equal(matchIndianCity('Goalpara, Assam'), null);
  assert.equal(matchIndianCity(''), null);
});

test('aggregateIndiaCityStats aggregates counts without exposing names, tokens, or assignments', () => {
  const groups = [
    {
      code: 'WINTER-26',
      name: 'India Holiday Swap',
      status: 'drawn',
      organizerKey: 'secret-org-key',
      assignments: [{ giverId: 'p1', recipientId: 'p2' }],
      participants: [
        {
          id: 'p1',
          name: 'Private Name 1',
          token: 'SECRET-1',
          city: 'Mumbai',
          status: 'active',
          wishlist: [{ title: 'Mug' }],
          revealedAt: '2026-12-18T10:00:00Z',
        },
        {
          id: 'p2',
          name: 'Private Name 2',
          token: 'SECRET-2',
          city: 'Pune',
          status: 'active',
          wishlist: [],
        },
        {
          id: 'p3',
          name: 'Private Name 3',
          token: 'SECRET-3',
          city: 'Mumbai',
          status: 'active',
          wishlist: [{ title: 'Book' }],
        },
        {
          id: 'p4',
          name: 'Dropped Member',
          token: 'SECRET-4',
          city: 'Delhi',
          status: 'dropped',
          wishlist: [{ title: 'Tea' }],
        },
        {
          id: 'p5',
          name: 'Missing City',
          token: 'SECRET-5',
          city: '',
          status: 'active',
          wishlist: [],
        },
      ],
    },
  ];

  const stats = aggregateIndiaCityStats(groups);
  assert.equal(stats.totalGroups, 1);
  assert.equal(stats.totalParticipants, 4); // dropped excluded
  assert.equal(stats.mappedParticipantsCount, 3);
  assert.equal(stats.unmappedParticipantsCount, 1);

  // Mumbai and Pune prioritized first
  assert.equal(stats.cities[0].city, 'Mumbai');
  assert.equal(stats.cities[0].participantCount, 2);
  assert.equal(stats.cities[0].wishlistCompletionRate, 100);
  assert.equal(stats.cities[0].revealedCount, 1);

  assert.equal(stats.cities[1].city, 'Pune');
  assert.equal(stats.cities[1].participantCount, 1);
  assert.equal(stats.cities[1].wishlistCompletionRate, 0);

  const serialized = JSON.stringify(stats);
  assert.equal(serialized.includes('Private Name'), false);
  assert.equal(serialized.includes('SECRET-'), false);
  assert.equal(serialized.includes('secret-org-key'), false);
});

test('aggregateIndiaCityStats returns empty city list when database has no Indian cities', () => {
  const stats = aggregateIndiaCityStats([
    {
      code: 'EMPTY-1',
      name: 'Empty Group',
      status: 'open',
      participants: [{ id: 'p1', city: '', status: 'active', wishlist: [] }],
    },
  ]);

  assert.equal(stats.totalParticipants, 1);
  assert.equal(stats.mappedParticipantsCount, 0);
  assert.equal(stats.unmappedParticipantsCount, 1);
  assert.deepEqual(stats.cities, []);
});
