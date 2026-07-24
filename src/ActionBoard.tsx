import { useEffect, useMemo, useState } from 'react'
import type { CustomPiece, MoveKind } from './types'
import './ChessBoard.css'
import './ActionBoard.css'

type Side = 'white' | 'black'
type VanillaType = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P'

type Occupant =
  | { kind: 'vanilla'; type: VanillaType; color: Side }
  | { kind: 'custom'; pieceId: string; color: Side; symbol: string }

interface Highlight {
  kind: MoveKind
}

const FILES = 'abcdefgh'
const RANKS = '87654321'

const WHITE_GLYPH: Record<VanillaType, string> = {
  K: '♔',
  Q: '♕',
  R: '♖',
  B: '♗',
  N: '♘',
  P: '♙',
}

const BLACK_GLYPH: Record<VanillaType, string> = {
  K: '♚',
  Q: '♛',
  R: '♜',
  B: '♝',
  N: '♞',
  P: '♟',
}

const VANILLA: VanillaType[] = ['K', 'Q', 'R', 'B', 'N', 'P']

function sq(file: number, rank: number): string {
  return `${file},${rank}`
}

function parseSq(key: string): { file: number; rank: number } {
  const [file, rank] = key.split(',').map(Number)
  return { file, rank }
}

function onBoard(file: number, rank: number): boolean {
  return file >= 0 && file < 8 && rank >= 0 && rank < 8
}

function isRayOffset(dx: number, dy: number): boolean {
  if (dx === 0 && dy === 0) return false
  const ax = Math.abs(dx)
  const ay = Math.abs(dy)
  return dx === 0 || dy === 0 || ax === ay
}

function pathClear(
  fromFile: number,
  fromRank: number,
  toFile: number,
  toRank: number,
  board: Map<string, Occupant>,
): boolean {
  const dx = toFile - fromFile
  const dy = toRank - fromRank
  if (!isRayOffset(dx, dy)) return true

  const steps = Math.max(Math.abs(dx), Math.abs(dy))
  if (steps <= 1) return true

  const sx = Math.sign(dx)
  const sy = Math.sign(dy)
  for (let i = 1; i < steps; i++) {
    if (board.has(sq(fromFile + sx * i, fromRank + sy * i))) return false
  }
  return true
}

function glyph(occ: Occupant): string {
  if (occ.kind === 'custom') return occ.symbol
  return occ.color === 'white'
    ? WHITE_GLYPH[occ.type]
    : BLACK_GLYPH[occ.type]
}

type PlaceMode =
  | { mode: 'custom' }
  | { mode: 'vanilla'; type: VanillaType; color: Side }
  | { mode: 'erase' }
  | { mode: 'play' }

interface Props {
  piece: CustomPiece
}

export function ActionBoard({ piece }: Props) {
  const [board, setBoard] = useState<Map<string, Occupant>>(() => new Map())
  const [selected, setSelected] = useState<string | null>(null)
  const [place, setPlace] = useState<PlaceMode>({ mode: 'custom' })
  const [vanillaColor, setVanillaColor] = useState<Side>('black')

  // Keep the on-board custom piece in sync with editor changes
  useEffect(() => {
    setBoard((prev) => {
      let changed = false
      const next = new Map(prev)
      for (const [key, occ] of next) {
        if (occ.kind === 'custom' && occ.pieceId === piece.id) {
          const updated = {
            ...occ,
            color: piece.color,
            symbol: piece.symbol,
          }
          if (occ.color !== updated.color || occ.symbol !== updated.symbol) {
            next.set(key, updated)
            changed = true
          }
        }
      }
      return changed ? next : prev
    })
  }, [piece.id, piece.color, piece.symbol])

  const highlights = useMemo(() => {
    const map = new Map<string, Highlight>()
    if (!selected) return map

    const occ = board.get(selected)
    if (!occ || occ.kind !== 'custom' || occ.pieceId !== piece.id) return map

    const { file, rank } = parseSq(selected)
    const ySign = occ.color === 'white' ? 1 : -1

    for (const move of piece.moves) {
      const tf = file + move.dx
      const tr = rank + move.dy * ySign
      if (!onBoard(tf, tr)) continue
      if (!pathClear(file, rank, tf, tr, board)) continue

      const targetKey = sq(tf, tr)
      const target = board.get(targetKey)

      if (!target) {
        if (move.kind === 'capture') continue
        map.set(targetKey, { kind: move.kind })
        continue
      }

      if (target.color === occ.color) continue
      if (move.kind === 'move') continue
      map.set(targetKey, { kind: move.kind === 'both' ? 'capture' : move.kind })
    }

    return map
  }, [selected, board, piece])

  const placeCustom = () => {
    setPlace({ mode: 'custom' })
    setSelected(null)
  }

  const handleSquare = (file: number, rank: number) => {
    const key = sq(file, rank)

    if (place.mode === 'erase') {
      setBoard((prev) => {
        const next = new Map(prev)
        next.delete(key)
        return next
      })
      if (selected === key) setSelected(null)
      return
    }

    if (place.mode === 'custom') {
      setBoard((prev) => {
        const next = new Map(prev)
        // Only one instance of the active custom piece on the demo board
        for (const [k, v] of next) {
          if (v.kind === 'custom' && v.pieceId === piece.id) next.delete(k)
        }
        next.set(key, {
          kind: 'custom',
          pieceId: piece.id,
          color: piece.color,
          symbol: piece.symbol,
        })
        return next
      })
      setSelected(key)
      setPlace({ mode: 'play' })
      return
    }

    if (place.mode === 'vanilla') {
      setBoard((prev) => {
        const next = new Map(prev)
        next.set(key, {
          kind: 'vanilla',
          type: place.type,
          color: place.color,
        })
        return next
      })
      return
    }

    // Play mode: select custom piece or move to highlight
    const hl = highlights.get(key)
    if (selected && hl) {
      setBoard((prev) => {
        const next = new Map(prev)
        const moving = next.get(selected)
        if (!moving) return prev
        next.delete(selected)
        next.set(key, moving)
        return next
      })
      setSelected(key)
      return
    }

    const occ = board.get(key)
    if (occ?.kind === 'custom' && occ.pieceId === piece.id) {
      setSelected(key)
      return
    }

    setSelected(null)
  }

  return (
    <section className="action-board panel">
      <div className="action-header">
        <div>
          <h2>See it in action</h2>
          <p>
            Drop <strong>{piece.name}</strong> on the board to preview its
            moves. Green = quiet move, red = capture. Sliding paths are blocked
            by pieces in the way.
          </p>
        </div>
        <button
          type="button"
          className="btn ghost danger"
          onClick={() => {
            setBoard(new Map())
            setSelected(null)
          }}
        >
          Clear
        </button>
      </div>

      <div className="action-layout">
        <aside className="action-tray">
          <h3>Tools</h3>
          <button
            type="button"
            className={place.mode === 'custom' ? 'tool on' : 'tool'}
            onClick={placeCustom}
          >
            <span className={piece.color}>{piece.symbol}</span>
            Place {piece.name}
          </button>
          <button
            type="button"
            className={place.mode === 'play' ? 'tool on' : 'tool'}
            onClick={() => setPlace({ mode: 'play' })}
          >
            Move piece
          </button>
          <button
            type="button"
            className={place.mode === 'erase' ? 'tool on erase' : 'tool'}
            onClick={() => {
              setPlace({ mode: 'erase' })
              setSelected(null)
            }}
          >
            Erase
          </button>

          <h3>Add vanilla</h3>
          <div className="segment">
            <button
              type="button"
              className={vanillaColor === 'white' ? 'on' : ''}
              onClick={() => setVanillaColor('white')}
            >
              White
            </button>
            <button
              type="button"
              className={vanillaColor === 'black' ? 'on' : ''}
              onClick={() => setVanillaColor('black')}
            >
              Black
            </button>
          </div>
          <div className="action-vanilla">
            {VANILLA.map((type) => (
              <button
                key={type}
                type="button"
                className={
                  place.mode === 'vanilla' &&
                  place.type === type &&
                  place.color === vanillaColor
                    ? 'on'
                    : ''
                }
                onClick={() => {
                  setPlace({ mode: 'vanilla', type, color: vanillaColor })
                  setSelected(null)
                }}
                title={type}
              >
                <span className={vanillaColor}>
                  {vanillaColor === 'white'
                    ? WHITE_GLYPH[type]
                    : BLACK_GLYPH[type]}
                </span>
              </button>
            ))}
          </div>
        </aside>

        <div className="play-board-wrap action-grid">
          <div className="play-board-row">
            <div className="rank-labels" aria-hidden>
              {RANKS.split('').map((r) => (
                <span key={r}>{r}</span>
              ))}
            </div>
            <div
              className="play-board"
              role="grid"
              aria-label="Custom piece action board"
            >
              {Array.from({ length: 64 }, (_, i) => {
                const file = i % 8
                const rankFromTop = Math.floor(i / 8)
                const rank = 7 - rankFromTop
                const isLight = (file + rank) % 2 === 1
                const key = sq(file, rank)
                const occ = board.get(key)
                const hl = highlights.get(key)
                const isSel = selected === key

                return (
                  <button
                    key={key}
                    type="button"
                    className={[
                      'play-sq',
                      isLight ? 'light' : 'dark',
                      isSel ? 'selected' : '',
                      hl ? `hl-${hl.kind}` : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => handleSquare(file, rank)}
                    aria-label={`${FILES[file]}${rank + 1}`}
                  >
                    {occ ? (
                      <span className={`play-piece ${occ.color}`}>
                        {glyph(occ)}
                      </span>
                    ) : hl ? (
                      <span className={`hl-dot ${hl.kind}`} />
                    ) : null}
                    {occ && hl && <span className={`hl-ring ${hl.kind}`} />}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="file-labels-8" aria-hidden>
            <span className="file-spacer" />
            {FILES.split('').map((f) => (
              <span key={f}>{f}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
