import { memo, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { formatNumber } from '../lib/format.ts'
import { heatColor, inkOnHeat } from '../lib/heat.ts'
import { greedyActions, isLearned, stateValue } from '../rl/policy.ts'
import { ACTIONS } from '../rl/envs/grid.ts'
import { CELL, type Cell, type GridMap } from '../rl/types.ts'

const SIZE = 40
const WIND_ROW = 18

const CELL_NAMES: Record<Cell, string> = {
  [CELL.floor]: 'floor',
  [CELL.wall]: 'wall',
  [CELL.start]: 'start',
  [CELL.goal]: 'goal',
  [CELL.hazard]: 'hazard',
}

interface CellProps {
  index: number
  row: number
  col: number
  cell: Cell
  fill: string
  ink: string
  /** Bitmask of actions tied for best. */
  arrows: number
  raiseArrows: boolean
  reward: number | undefined
  description: string
  selected: boolean
}

const GridCell = memo(function GridCell(props: CellProps) {
  const { index, row, col, cell, fill, ink, arrows, raiseArrows, reward, description, selected } = props
  const arrowY = raiseArrows ? SIZE / 2 - 5 : SIZE / 2
  return (
    <g
      className="grid-cell"
      data-cell={index}
      role="button"
      tabIndex={selected ? 0 : -1}
      aria-label={description}
      aria-pressed={selected}
      transform={`translate(${col * SIZE} ${row * SIZE})`}
    >
      <rect x="1" y="1" width={SIZE - 2} height={SIZE - 2} rx="3" fill={fill} />
      {cell === CELL.goal && (
        <path d="M15 30V10M15 11h12l-3.5 4.5L27 20H15" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
      )}
      {cell === CELL.hazard && <path d="M14 14l12 12M26 14L14 26" stroke="#fff" strokeWidth="2.5" />}
      {cell === CELL.start && (
        <text x="6" y="12" fontSize="9" fontWeight="600" fill={ink}>
          S
        </text>
      )}
      {ACTIONS.map(({ name, dr, dc }, action) =>
        arrows & (1 << action) ? (
          <path
            key={name}
            d="M0 0V-9M-3.5 -6L0 -10L3.5 -6"
            transform={`translate(${SIZE / 2 + dc * 2} ${arrowY + dr * 2}) rotate(${action * 90})`}
            fill="none"
            stroke={ink}
            strokeWidth="1.75"
          />
        ) : null,
      )}
      {reward !== undefined && (
        <text x={SIZE - 5} y="12" fontSize="9" fontWeight="600" textAnchor="end" fill={ink}>
          {reward > 0 ? '+' : ''}
          {formatNumber(reward)}
        </text>
      )}
      {selected && <rect x="1" y="1" width={SIZE - 2} height={SIZE - 2} rx="3" fill="none" stroke="var(--ink)" strokeWidth="2" />}
      <rect
        className="focus-ring"
        x="2"
        y="2"
        width={SIZE - 4}
        height={SIZE - 4}
        rx="2"
        fill="none"
        stroke="var(--agent-a)"
        strokeWidth="4"
      />
    </g>
  )
})

export interface ValueRange {
  min: number
  max: number
}

interface GridViewProps {
  map: GridMap
  label: string
  selected: number
  onSelect: (index: number) => void
  /** Omit to draw the bare map. */
  q?: Float64Array
  range?: ValueRange
  showArrows?: boolean
  showValues?: boolean
  /** Called for each cell pressed or dragged over. Turns the grid into a drawing surface. */
  onPaint?: (index: number, continuesStroke: boolean) => void
  className?: string
  /** Drawn as a line through these cells. Their arrows are left out, since the line shows the direction. */
  route?: { cells: number[]; color: string }
  /** Drawn above everything else, in the grid's drawing units. */
  children?: ReactNode
}

function cellIndexAt(target: EventTarget | null): number | null {
  const cell = target instanceof Element ? target.closest('[data-cell]') : null
  return cell ? Number(cell.getAttribute('data-cell')) : null
}

export function GridView(props: GridViewProps) {
  const { map, label, selected, onSelect, q, range, showArrows, showValues, onPaint, className, route, children } = props
  const svgRef = useRef<SVGSVGElement>(null)
  const lastPainted = useRef<number | null>(null)
  const rowCount = map.rows.length
  const colCount = map.rows[0]?.length ?? 0
  const onRoute = new Set(route?.cells)
  const routePoints = route?.cells.map((index) => cellCenter(map, index).join()).join(' ')
  const hasWind = map.wind.some((strength) => strength > 0)

  const paintAt = (event: PointerEvent, continuesStroke: boolean) => {
    // Touch pointers stay captured by the first cell, so look up what is really under the finger.
    const index = cellIndexAt(document.elementFromPoint(event.clientX, event.clientY))
    if (index === null || index === lastPainted.current || !svgRef.current?.contains(event.target as Node)) return
    lastPainted.current = index
    onSelect(index)
    onPaint?.(index, continuesStroke)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const direction = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key)
    const move = ACTIONS[direction]
    if (move) {
      event.preventDefault()
      const row = Math.min(rowCount - 1, Math.max(0, Math.floor(selected / colCount) + move.dr))
      const col = Math.min(colCount - 1, Math.max(0, (selected % colCount) + move.dc))
      const next = row * colCount + col
      onSelect(next)
      svgRef.current?.querySelector<SVGGElement>(`[data-cell="${next}"]`)?.focus()
    } else if (onPaint && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault()
      onPaint(selected, false)
    }
  }

  const describe = (index: number, row: number, col: number, cell: Cell, value: number | null) => {
    const reward = map.cellRewards[index]
    return [
      `Row ${row + 1}, column ${col + 1}`,
      CELL_NAMES[cell],
      reward === undefined ? null : `reward ${formatNumber(reward)}`,
      value === null ? null : `value ${formatNumber(value)}`,
    ]
      .filter(Boolean)
      .join(', ')
  }

  const looks = Array.from(map.rows.join(''), (char, index) => {
    const cell = char as Cell
    const canLearn = cell === CELL.floor || cell === CELL.start
    const value = q && canLearn && isLearned(q, index) ? stateValue(q, index) : null
    const level = value === null || !range ? null : (value - range.min) / (range.max - range.min || 1)
    const special = { [CELL.wall]: 'wall', [CELL.goal]: 'goal', [CELL.hazard]: 'hazard' }[cell as string]
    return {
      cell,
      value,
      fill: special ? `var(--cell-${special})` : level === null ? 'var(--cell-empty)' : heatColor(level),
      ink: special ? '#fff' : level === null ? 'var(--ink)' : inkOnHeat(level),
    }
  })

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${colCount * SIZE} ${rowCount * SIZE + (hasWind ? WIND_ROW : 0)}`}
      role="group"
      aria-label={label}
      className={`${className ?? ''} ${onPaint ? 'cursor-crosshair touch-none select-none' : ''}`}
      onKeyDown={onKeyDown}
      onClick={(event) => {
        const index = cellIndexAt(event.target)
        if (index !== null) onSelect(index)
      }}
      onPointerDown={
        onPaint &&
        ((event) => {
          if (event.button !== 0) return
          lastPainted.current = null
          paintAt(event, false)
        })
      }
      onPointerMove={
        onPaint &&
        ((event) => {
          if (event.buttons & 1) paintAt(event, lastPainted.current !== null)
        })
      }
    >
      {looks.map(({ cell, value, fill, ink }, index) => {
        const row = Math.floor(index / colCount)
        const col = index % colCount
        return (
          <GridCell
            key={index}
            index={index}
            row={row}
            col={col}
            cell={cell}
            fill={fill}
            ink={ink}
            arrows={
              q && value !== null && showArrows && !onRoute.has(index)
                ? greedyActions(q, index).reduce((mask, action) => mask | (1 << action), 0)
                : 0
            }
            raiseArrows={showValues ?? false}
            reward={map.cellRewards[index]}
            description={describe(index, row, col, cell, value)}
            selected={index === selected}
          />
        )
      })}
      {route && (
        <g fill="none" strokeLinejoin="round" strokeLinecap="round" pointerEvents="none">
          <polyline points={routePoints} stroke="#fff" strokeWidth="6" />
          <polyline points={routePoints} stroke={route.color} strokeWidth="3" />
        </g>
      )}
      {showValues &&
        looks.map(({ value, fill, ink }, index) => {
          if (value === null) return null
          const [x, y] = cellCenter(map, index)
          return (
            <text
              key={index}
              x={x}
              y={y + SIZE / 2 - 5}
              fontSize="9"
              textAnchor="middle"
              fill={ink}
              stroke={fill}
              strokeWidth="3"
              paintOrder="stroke"
              pointerEvents="none"
            >
              {formatNumber(value)}
            </text>
          )
        })}
      {hasWind &&
        map.wind.map((strength, col) =>
          strength > 0 ? (
            <text
              key={col}
              x={(col + 0.5) * SIZE}
              y={rowCount * SIZE + 13}
              fontSize="11"
              textAnchor="middle"
              fill="var(--muted)"
            >
              ↑{strength}
            </text>
          ) : null,
        )}
      {children}
    </svg>
  )
}

/** Middle of a cell in the grid's drawing units. */
export function cellCenter(map: GridMap, index: number): [x: number, y: number] {
  const cols = map.rows[0]?.length ?? 1
  return [((index % cols) + 0.5) * SIZE, (Math.floor(index / cols) + 0.5) * SIZE]
}
