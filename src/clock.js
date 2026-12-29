// One clock for the whole page. The reel export swaps it for a hand-cranked one,
// so every frame of the video is exact even on a slow laptop.
export const clock = {
  manual: false, t: 0, queue: [],
  now() { return this.manual ? this.t : performance.now() / 1000; },
  later(fn, s) { this.queue.push({ fn, at: this.now() + s }); },
  clear() { this.queue = []; },
  tick() {
    const now = this.now() + 1e-6, due = this.queue.filter((q) => q.at <= now).sort((a, b) => a.at - b.at);
    this.queue = this.queue.filter((q) => q.at > now);
    due.forEach((q) => q.fn());
  },
};
