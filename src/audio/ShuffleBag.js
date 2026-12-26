/** Deals every item once in random order, then reshuffles without a direct repeat. */
export class ShuffleBag {
  constructor(items, random) {
    this.items = items;
    this.random = random;
    this.bag = [];
    this.last = undefined;
  }

  next() {
    if (this.bag.length === 0) {
      this.bag = this.random.shuffled(this.items);
      // Items are dealt from the end.
      if (this.bag.length > 1 && this.bag.at(-1) === this.last) this.bag.unshift(this.bag.pop());
    }
    this.last = this.bag.pop();
    return this.last;
  }
}
