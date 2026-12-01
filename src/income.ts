// Store generated income as units per second. Suffixes follow marketplace notation.
const scales = [
  ['Qi', 1e18],
  ['Qa', 1e15],
  ['T', 1e12],
  ['B', 1e9],
  ['M', 1e6],
  ['K', 1e3],
] as const
export function formatIncome(value: number) {
  const [suffix, scale] = scales.find(([, n]) => value >= n) ?? ['', 1]
  return (value / scale).toLocaleString('en-US', { maximumFractionDigits: 2 }) + suffix + '/s'
}
export function parseIncome(text: string) {
  const m = /^\s*\$?(\d+(?:\.\d+)?|\.\d+)\s*(qi|qa|t|b|m|k)?(?:\s*\/s)?\s*$/i.exec(text)
  if (!m) return NaN
  return Number(m[1]) * (scales.find(([s]) => s.toLowerCase() === m[2]?.toLowerCase())?.[1] ?? 1)
}
