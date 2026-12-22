/** Short form with a true minus sign, for example −12.3 or 0.05. */
export function formatNumber(value: number): string {
  const size = Math.abs(value)
  const digits = size >= 100 ? 0 : size >= 10 ? 1 : 2
  const text = value.toFixed(digits)
  return Number(text) === 0 ? '0' : text.replace('-', '−')
}
