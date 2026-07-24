import { useEffect, useState } from 'react'
import type { CellMove, MoveKind, PaintMode } from './types'
import { BOARD_SIZE, CENTER, cellKey } from './types'
import './MovementBoard.css'

interface Props {
  moves: Map<string, MoveKind>
  symbol: string
  color: 'white' | 'black'
  paintMode: PaintMode
  paintKind: MoveKind
  onPaint: (cells: CellMove[]) => void
}

interface Point {
  dx: number
  dy: number
}

function rayFromCenter(dx: number, dy: number): Point[] {
  if (dx === 0 && dy === 0) return []
  const stepX = Math.sign(dx)
  const stepY = Math.sign(dy)
  const absX = Math.abs(dx)
  const absY = Math.abs(dy)
  if (absX !== 0 && absY !== 0 && absX !== absY) {
    return [{ dx, dy }]
  }
  const cells: Point[] = []
  const dist = Math.max(absX, absY)
  for (let i = 1; i <= dist; i++) {
    cells.push({ dx: stepX * i, dy: stepY * i })
  }
  return cells
}

/** Bresenham line through all grid cells between two relative offsets. */
function lineBetween(a: Point, b: Point): Point[] {
  let x0 = a.dx
  let y0 = a.dy
  const x1 = b.dx
  const y1 = b.dy
  const cells: Point[] = []

  const dx = Math.abs(x1 - x0)
  const dy = Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx - dy

  for (;;) {
    cells.push({ dx: x0, dy: y0 })
    if (x0 === x1 && y0 === y1) break
    const e2 = 2 * err
    if (e2 > -dy) {
      err -= dy
      x0 += sx
    }
    if (e2 < dx) {
      err += dx
      y0 += sy
    }
  }

  return cells
}

/** Checkerboard lattice inside the rectangle defined by two corners. */
function latticeRect(a: Point, b: Point): Point[] {
  const minX = Math.min(a.dx, b.dx)
  const maxX = Math.max(a.dx, b.dx)
  const minY = Math.min(a.dy, b.dy)
  const maxY = Math.max(a.dy, b.dy)
  const parity = (a.dx + a.dy) & 1
  const cells: Point[] = []

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (((x + y) & 1) === parity) {
        cells.push({ dx: x, dy: y })
      }
    }
  }

  return cells
}

function formatOffset(p: Point): string {
  return `(${p.dx > 0 ? '+' : ''}${p.dx}, ${p.dy > 0 ? '+' : ''}${p.dy})`
}

const TWO_POINT_MODES: PaintMode[] = ['line', 'lattice']

export function MovementBoard({
  moves,
  symbol,
  color,
  paintMode,
  paintKind,
  onPaint,
}: Props) {
  const [anchor, setAnchor] = useState<Point | null>(null)

  useEffect(() => {
    setAnchor(null)
  }, [paintMode])

  const handleClick = (col: number, row: number) => {
    const dx = col - CENTER
    const dy = CENTER - row // up is positive (chess forward for white)

    if (TWO_POINT_MODES.includes(paintMode)) {
      if (!anchor) {
        setAnchor({ dx, dy })
        return
      }

      const end = { dx, dy }
      const raw =
        paintMode === 'line' ? lineBetween(anchor, end) : latticeRect(anchor, end)
      const cells = raw
        .filter((c) => !(c.dx === 0 && c.dy === 0))
        .map((c) => ({ ...c, kind: paintKind }))
      onPaint(cells)
      setAnchor(null)
      return
    }

    if (dx === 0 && dy === 0) return

    if (paintMode === 'erase') {
      onPaint([{ dx, dy, kind: paintKind }])
      return
    }

    if (paintMode === 'fill-ray') {
      const cells = rayFromCenter(dx, dy).map((c) => ({
        ...c,
        kind: paintKind,
      }))
      onPaint(cells)
      return
    }

    onPaint([{ dx, dy, kind: paintKind }])
  }

  const files = 'abcdefghijklmnopq'.slice(0, BOARD_SIZE)
  const startKey = anchor ? cellKey(anchor.dx, anchor.dy) : null
  const allowCenterClick = TWO_POINT_MODES.includes(paintMode)

  return (
    <div className="movement-board-wrap">
      {paintMode === 'line' && (
        <p className="tool-hint">
          {anchor
            ? `Start set at ${formatOffset(anchor)} — click end point`
            : 'Click first point, then second point to draw a line'}
        </p>
      )}
      {paintMode === 'lattice' && (
        <p className="tool-hint">
          {anchor
            ? `Corner set at ${formatOffset(anchor)} — click opposite corner`
            : 'Click two corners to fill a checkerboard lattice in the rectangle'}
        </p>
      )}
      <div
        className="movement-board"
        style={{ gridTemplateColumns: `repeat(${BOARD_SIZE}, 1fr)` }}
        role="grid"
        aria-label="Movement pattern board"
      >
        {Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, i) => {
          const col = i % BOARD_SIZE
          const row = Math.floor(i / BOARD_SIZE)
          const dx = col - CENTER
          const dy = CENTER - row
          const isCenter = dx === 0 && dy === 0
          const isLight = (col + row) % 2 === 0
          const key = cellKey(dx, dy)
          const kind = moves.get(key)
          const isAnchor = startKey === key

          return (
            <button
              key={key}
              type="button"
              className={[
                'sq',
                isLight ? 'light' : 'dark',
                isCenter ? 'center' : '',
                kind ? `has-${kind}` : '',
                isAnchor ? 'anchor' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => handleClick(col, row)}
              disabled={isCenter && !allowCenterClick}
              aria-label={
                isCenter
                  ? 'Piece origin'
                  : `Offset file ${dx}, rank ${dy}${kind ? `, ${kind}` : ''}`
              }
            >
              {isCenter ? (
                <span className={`piece ${color}`}>{symbol}</span>
              ) : kind ? (
                <span className={`marker ${kind}`} />
              ) : null}
              {isAnchor && !isCenter && <span className="anchor-pin" />}
            </button>
          )
        })}
      </div>
      <div className="file-labels" aria-hidden>
        {files.split('').map((f) => (
          <span key={f}>{f}</span>
        ))}
      </div>
    </div>
  )
}
