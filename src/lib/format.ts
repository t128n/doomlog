const MINUTE = 60_000;
const UNITS: [label: string, size: number][] = [
  ["y", 365 * 24 * 60 * MINUTE],
  ["mo", 30 * 24 * 60 * MINUTE],
  ["w", 7 * 24 * 60 * MINUTE],
  ["d", 24 * 60 * MINUTE],
  ["h", 60 * MINUTE],
  ["m", MINUTE],
];

/** `14h`, `3d`, `2y` */
export function ago(at: number, now = Date.now()): string {
  const age = now - at;
  const unit = UNITS.find(([, size]) => age >= size);
  return unit ? `${Math.floor(age / unit[1])}${unit[0]}` : "now";
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** `142`, `1K`, `82.3K` */
export function count(value: number): string {
  return compact.format(value);
}

export function plural(value: number, one: string, many = `${one}s`): string {
  return `${count(value)} ${value === 1 ? one : many}`;
}
