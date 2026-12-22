import { CELL, type Cell, type GridMap } from '../rl/types.ts'

export type Brush = 'floor' | 'wall' | 'start' | 'goal' | 'hazard' | 'reward'

function omit(rewards: GridMap['cellRewards'], index: number): GridMap['cellRewards'] {
  return Object.fromEntries(Object.entries(rewards).filter(([key]) => Number(key) !== index))
}

/** Returns the same map when the brush changes nothing, so callers can skip the update. */
export function paintCell(map: GridMap, index: number, brush: Brush, reward: number): GridMap {
  const cols = map.rows[0]?.length ?? 0
  const cells = map.rows.join('').split('') as Cell[]
  const current = cells[index]
  if (current === undefined) return map

  if (brush === 'reward') {
    if (current === CELL.wall || map.cellRewards[index] === reward) return map
    return { ...map, cellRewards: { ...map.cellRewards, [index]: reward } }
  }

  const hasReward = index in map.cellRewards
  const clearsReward = hasReward && (brush === 'floor' || brush === 'wall')
  // The start can only be moved, never painted over, so a map always has exactly one.
  const canPaint = current !== CELL.start && current !== CELL[brush]
  if (!canPaint) {
    return clearsReward && brush === 'floor' ? { ...map, cellRewards: omit(map.cellRewards, index) } : map
  }

  if (brush === 'start') cells[cells.indexOf(CELL.start)] = CELL.floor
  cells[index] = CELL[brush]
  return {
    ...map,
    rows: map.rows.map((_, row) => cells.slice(row * cols, (row + 1) * cols).join('')),
    cellRewards: clearsReward ? omit(map.cellRewards, index) : map.cellRewards,
  }
}

/** Grows or crops from the bottom right. A cropped start moves to the nearest cell that remains. */
export function resizeMap(map: GridMap, rowCount: number, colCount: number): GridMap {
  const oldCols = map.rows[0]?.length ?? 0
  const oldStart = map.rows.join('').indexOf(CELL.start)
  const startRow = Math.min(Math.floor(oldStart / oldCols), rowCount - 1)
  const startCol = Math.min(oldStart % oldCols, colCount - 1)

  const rows = Array.from({ length: rowCount }, (_, r) =>
    Array.from({ length: colCount }, (_, c) => {
      if (r === startRow && c === startCol) return CELL.start
      return map.rows[r]?.[c] ?? CELL.floor
    }).join(''),
  )
  const cellRewards = Object.fromEntries(
    Object.entries(map.cellRewards).flatMap(([key, value]) => {
      const row = Math.floor(Number(key) / oldCols)
      const col = Number(key) % oldCols
      const kept = row < rowCount && col < colCount && rows[row]?.[col] !== CELL.wall
      return kept ? [[row * colCount + col, value] as const] : []
    }),
  )
  return { ...map, rows, cellRewards, wind: Array.from({ length: colCount }, (_, c) => map.wind[c] ?? 0) }
}
