// Seedable PRNG (mulberry32). Uses 32-bit integer math so results are exact and
// reproducible across browsers/Node, and its whole state is one integer that
// can be written into a save file.
export function makeSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
}

export default class RNG {
  constructor(seed = makeSeed()) {
    this.seed = seed >>> 0;
    this.state = this.seed;
  }

  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(min, max) {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  float(min, max) {
    return this.next() * (max - min) + min;
  }

  pick(items) {
    if (!items.length) {
      return undefined;
    }
    return items[this.int(0, items.length - 1)];
  }

  getState() {
    return { seed: this.seed, state: this.state };
  }

  setState({ seed, state }) {
    this.seed = seed >>> 0;
    this.state = state >>> 0;
  }
}
