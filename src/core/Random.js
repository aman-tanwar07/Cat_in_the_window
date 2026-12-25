/** Random helpers around any () => [0, 1) source, so tests can inject a seeded one. */
export class Random {
  constructor(source = Math.random) {
    this.next = source;
  }

  range([min, max]) {
    return min + (max - min) * this.next();
  }

  /** Picks one item. Falls back to the last item if rounding leaves a remainder. */
  weighted(items, weightOf) {
    const total = items.reduce((sum, item) => sum + weightOf(item), 0);
    let remaining = this.next() * total;
    for (const item of items) {
      remaining -= weightOf(item);
      if (remaining < 0) return item;
    }
    return items[items.length - 1];
  }

  shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.next() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}

/** Mulberry32: small deterministic generator for tests and stable scenery. */
export function seededSource(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
