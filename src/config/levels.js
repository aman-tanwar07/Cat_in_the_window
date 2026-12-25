/**
 * Every balancing value for the five levels lives here.
 *
 * rows, cols         Window grid of the building.
 * facade             Plaster per window column, left to right: ochre, terracotta or
 *                    pale. A shorter list repeats its last entry.
 * totalTargets       Cats that appear before the level can end.
 * targetDurationMs   How long each cat stays visible.
 * maxActiveTargets   Most cats visible at the same time.
 * spawnIntervalMs    [min, max] time from one cat appearing to the next.
 * lightIntervalMs    [min, max] time between light switches of a single window.
 * silhouettes        Which silhouette types may appear, with relative weights.
 */
export const LEVELS = Object.freeze([
  {
    name: 'First Night',
    rows: 3,
    cols: 3,
    facade: ['ochre'],
    totalTargets: 8,
    targetDurationMs: 3000,
    maxActiveTargets: 1,
    spawnIntervalMs: [1800, 2800],
    lightIntervalMs: [2500, 5000],
    silhouettes: [{ type: 'cat', weight: 1 }],
  },
  {
    name: 'After Dark',
    rows: 3,
    cols: 4,
    facade: ['pale'],
    totalTargets: 12,
    targetDurationMs: 2500,
    maxActiveTargets: 1,
    spawnIntervalMs: [1300, 2200],
    lightIntervalMs: [1800, 3800],
    silhouettes: [{ type: 'cat', weight: 1 }],
  },
  {
    name: 'Midnight Watch',
    rows: 4,
    cols: 4,
    facade: ['terracotta'],
    totalTargets: 16,
    targetDurationMs: 2000,
    maxActiveTargets: 2,
    spawnIntervalMs: [900, 1600],
    lightIntervalMs: [1300, 3000],
    silhouettes: [{ type: 'cat', weight: 1 }],
  },
  {
    name: 'Sleepless City',
    rows: 4,
    cols: 5,
    facade: ['ochre', 'ochre', 'terracotta'],
    totalTargets: 20,
    targetDurationMs: 1700,
    maxActiveTargets: 2,
    spawnIntervalMs: [650, 1200],
    lightIntervalMs: [900, 2200],
    silhouettes: [{ type: 'cat', weight: 1 }],
  },
  {
    name: 'Cat Chaos',
    rows: 5,
    cols: 5,
    facade: ['ochre', 'terracotta', 'terracotta', 'terracotta', 'pale'],
    totalTargets: 25,
    targetDurationMs: 1500,
    maxActiveTargets: 3,
    spawnIntervalMs: [550, 1000],
    lightIntervalMs: [700, 1800],
    silhouettes: [{ type: 'cat', weight: 1 }],
  },
]);
