/** Dark blue to yellow, after Cividis: ordered by lightness and readable with any colour vision. */
const STOPS = [
  [13, 46, 92],
  [67, 82, 112],
  [125, 124, 120],
  [188, 174, 108],
  [250, 229, 72],
] as const

export const HEAT_GRADIENT = `linear-gradient(90deg, ${STOPS.map((stop) => `rgb(${stop.join(' ')})`).join(', ')})`

/** Rounded to 64 levels, so cells whose colour has barely changed do not need to redraw. */
export function heatColor(level: number): string {
  const position = (Math.round(Math.min(1, Math.max(0, level)) * 64) / 64) * (STOPS.length - 1)
  const index = Math.min(Math.floor(position), STOPS.length - 2)
  const from = STOPS[index] ?? STOPS[0]
  const to = STOPS[index + 1] ?? from
  const channels = from.map((channel, i) => Math.round(channel + ((to[i] ?? channel) - channel) * (position - index)))
  return `rgb(${channels.join(' ')})`
}

export function inkOnHeat(level: number): string {
  return level < 0.5 ? '#ffffff' : '#0b1722'
}
