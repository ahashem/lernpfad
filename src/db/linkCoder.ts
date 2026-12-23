/**
 * Compression for pack links: an arithmetic coder whose model mixes several guesses for the next
 * bit, and which reads a word list both sides have before the first byte. A link only opens with
 * the model that wrote it, so any change to a number here needs a new link version. The sums are
 * plain IEEE arithmetic, which every browser rounds alike.
 */

/** Points of the logistic curve, 4096 / (1 + e^-x), from x = -8 to 8. */
const CURVE = [
  1, 2, 3, 6, 10, 16, 27, 45, 73, 120, 194, 310, 488, 747, 1101, 1546, 2047, 2549, 2994, 3348, 3607,
  3785, 3901, 3975, 4022, 4050, 4068, 4079, 4085, 4089, 4092, 4093, 4094,
];
/** The curve at a whole number of -2047 to 2047, which stands for -8 to 8. */
function squash(x: number): number {
  const part = x & 127,
    at = (x >> 7) + 16;
  const y = (CURVE[at]! * (128 - part) + CURVE[at + 1]! * part + 64) >> 7;
  return Math.max(1, Math.min(4095, y));
}
/** The way back: from a probability of 0 to 4095. */
const STRETCH = new Int16Array(4096).fill(2047);
for (let x = -2047, from = 0; x <= 2047; x++) {
  const to = squash(x);
  STRETCH.fill(x, from, to + 1);
  from = to + 1;
}
const stretch = (p: number): number => STRETCH[p]! / 256;

/** The guesses look at the last 0, 1, 2, 3, 4 and 6 bytes, and at the word so far. */
const ORDERS = [0, 1, 2, 3, 4, 6];
const CONTEXTS = ORDERS.length + 1;
/** Each context has two inputs to the mix, and the longest earlier match has two more. */
const INPUTS = (CONTEXTS + 1) * 2;
const SLOTS = 1 << 18;

const hash = (a: number, b: number) => Math.imul(a + b + 1, 0x2f0b4c47) ^ (a >>> 15);

class Model {
  /** The probability that the next bit is 1, in 65536ths. */
  p = 32768;
  private odds = new Uint16Array(CONTEXTS * SLOTS).fill(32768);
  private seen = new Uint8Array(CONTEXTS * SLOTS);
  private weights = new Float64Array(3 * 256 * INPUTS).fill(0.3);
  private inputs = new Float64Array(INPUTS);
  private slots = new Int32Array(CONTEXTS);
  private contexts = new Int32Array(CONTEXTS);
  private bytes: number[] = [];
  /** The bits of the current byte so far, behind a leading 1. */
  private partial = 1;
  private word = 0;
  /** Where each four bytes stood last, and how long the match that began there has held. */
  private places = new Map<number, number>();
  private pointer = 0;
  private length = 0;
  private matchOdds = new Uint16Array(64).fill(49152);
  private expected = -1;
  private weightsAt = 0;

  constructor(primer: Uint8Array) {
    this.nextByte();
    this.guess();
    for (const byte of primer) for (let i = 7; i >= 0; i--) this.update((byte >> i) & 1);
  }

  update(bit: number): void {
    this.learn(bit);
    this.partial = this.partial * 2 + bit;
    if (this.partial > 255) {
      this.add(this.partial & 255);
      this.nextByte();
    }
    this.guess();
  }

  private learn(bit: number): void {
    const error = 0.02 * (bit - this.p / 65536);
    for (let i = 0; i < INPUTS; i++) this.weights[this.weightsAt + i]! += error * this.inputs[i]!;
    for (const slot of this.slots) {
      const count = this.seen[slot]!;
      this.odds[slot]! += (bit * 65535 - this.odds[slot]!) / (count + 1.6);
      if (count < 30) this.seen[slot] = count + 1;
    }
    if (this.expected >= 0) {
      const at = Math.min(this.length, 63);
      const hit = this.expected === bit ? 65535 : 0;
      this.matchOdds[at]! += (hit - this.matchOdds[at]!) / 32;
    }
  }

  private add(byte: number): void {
    const { bytes } = this;
    bytes.push(byte);
    this.partial = 1;
    const lower = byte >= 65 && byte <= 90 ? byte + 32 : byte;
    const letter = (lower >= 97 && lower <= 122) || lower >= 128;
    this.word = letter ? Math.imul(this.word + lower, 0x2f0b4c47) : 0;
    if (this.length > 0) {
      this.pointer++;
      this.length++;
    }
    if (bytes.length >= 4) this.findMatch();
  }

  private findMatch(): void {
    const { bytes } = this;
    const end = bytes.length;
    const key = bytes.slice(-4).reduce((all, byte) => (all << 8) | byte, 0);
    const before = this.places.get(key);
    this.places.set(key, end);
    if (this.length > 0 || before === undefined) return;
    this.pointer = before;
    let length = 0;
    while (length < 60 && length < before && bytes[before - 1 - length] === bytes[end - 1 - length])
      length++;
    this.length = length;
  }

  private nextByte(): void {
    let h = 0;
    const byOrder = [0];
    for (let i = 1; i <= 6; i++) {
      h = hash(h, this.bytes[this.bytes.length - i] ?? 0);
      byOrder.push(h);
    }
    const values = [
      ...ORDERS.map((order) => byOrder[order]!),
      Math.imul(this.word + 7, 0x3d4d51cb),
    ];
    values.forEach((v, i) => {
      this.contexts[i] = Math.imul((v + Math.imul(i, 0x9e3779b1)) | 0, 0x5bd1e995);
    });
  }

  /** The bit that followed the same bytes before, or -1. */
  private matched(): number {
    if (this.length === 0) return -1;
    const byte = this.bytes[this.pointer]! | 256;
    const done = 31 - Math.clz32(this.partial);
    if (byte >> (8 - done) === this.partial) return (byte >> (7 - done)) & 1;
    this.length = 0;
    return -1;
  }

  private guess(): void {
    const { inputs } = this;
    for (let i = 0; i < CONTEXTS; i++) {
      let x = Math.imul((this.contexts[i]! + Math.imul(this.partial, 0x9e3779b1)) | 0, 0x2545f491);
      x = (x ^ (x >>> 13)) & (SLOTS - 1);
      const slot = (this.slots[i] = i * SLOTS + x);
      const count = this.seen[slot]!,
        odds = this.odds[slot]!;
      inputs[2 * i] = count ? stretch(odds >> 4) : 0;
      inputs[2 * i + 1] = count ? (((odds - 32768) / 16384) * Math.min(count, 8) * 0.3) / 4 : 0;
    }
    this.expected = this.matched();
    const sign = this.expected < 0 ? 0 : this.expected * 2 - 1;
    inputs[INPUTS - 2] = sign * stretch(this.matchOdds[Math.min(this.length, 63)]! >> 4);
    inputs[INPUTS - 1] = sign * 0.3;
    const strength = this.length === 0 ? 0 : this.length < 8 ? 1 : 2;
    this.weightsAt = (strength * 256 + this.partial) * INPUTS;
    let dot = 0;
    for (let i = 0; i < INPUTS; i++) dot += this.weights[this.weightsAt + i]! * inputs[i]!;
    this.p = probability(dot);
  }
}

/** The curve between its points, in 65536ths and never quite certain. */
function probability(dot: number): number {
  const x = Math.max(-2047, Math.min(2046, dot * 256)),
    below = Math.floor(x);
  const a = squash(below);
  const p = Math.round((a + (squash(below + 1) - a) * (x - below)) * 16);
  return Math.max(36, Math.min(65500, p));
}

/** The range of numbers that stand for everything coded so far. */
class Range {
  low = 0;
  high = 0xffffffff;

  constructor(private model: Model) {}

  /** Where the range splits: up to here stands for a 1. */
  middle(): number {
    return this.low + Math.floor((this.high - this.low) / 65536) * this.model.p;
  }

  /** Takes a bit, and hands each leading byte that is now settled to `settled`. */
  take(bit: number, middle: number, settled: () => void): void {
    if (bit) this.high = middle;
    else this.low = middle + 1;
    this.model.update(bit);
    while ((this.low ^ this.high) >>> 24 === 0) {
      settled();
      this.low = (this.low << 8) >>> 0;
      this.high = ((this.high << 8) | 255) >>> 0;
    }
  }
}

/** The bytes must hold no 0: it marks the end. */
export function compress(bytes: Uint8Array, primer: Uint8Array): Uint8Array {
  const range = new Range(new Model(primer));
  const out: number[] = [];
  const emit = () => out.push(range.high >>> 24);
  for (const byte of [...bytes, 0])
    for (let i = 7; i >= 0; i--) range.take((byte >> i) & 1, range.middle(), emit);
  // The shortest end that stays in the range when it is read back with zeros.
  for (let size = 1; size <= 4; size++) {
    const step = 2 ** (32 - 8 * size),
      value = Math.ceil(range.low / step) * step;
    if (value > range.high) continue;
    for (let i = 0; i < size; i++) out.push((value >>> (24 - 8 * i)) & 255);
    break;
  }
  while (out.at(-1) === 0) out.pop();
  return Uint8Array.from(out);
}

/** Null if it would be longer than `max`: a few bytes can stand for very many. */
export function expand(data: Uint8Array, primer: Uint8Array, max: number): Uint8Array | null {
  const range = new Range(new Model(primer));
  let read = 0,
    value = 0;
  const shift = () => {
    value = ((value << 8) | (data[read++] ?? 0)) >>> 0;
  };
  for (let i = 0; i < 4; i++) shift();
  const out: number[] = [];
  while (out.length <= max) {
    let byte = 1;
    while (byte < 256) {
      const middle = range.middle(),
        bit = value <= middle ? 1 : 0;
      range.take(bit, middle, shift);
      byte = byte * 2 + bit;
    }
    if (byte === 256) return Uint8Array.from(out);
    out.push(byte & 255);
  }
  return null;
}
