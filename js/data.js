// Helpers for working with the inventories (window.COUNTRIES, window.REGIONS).
const Data = {
  // Items up to and including the given difficulty level (1, 2 or 3).
  byLevel(list, level) { return list.filter(item => item.difficulty <= level); },

  shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  // `count` random items from `pool`, never including `exclude`.
  pick(pool, count, exclude) {
    return this.shuffle(pool.filter(item => item !== exclude)).slice(0, count);
  },
};
