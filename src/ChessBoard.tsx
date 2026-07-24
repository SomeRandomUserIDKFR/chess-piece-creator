import { useState } from 'react'
import './ChessBoard.css'

export type VanillaType = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P'
export type Side = 'white' | 'black'

export interface BoardPiece {
  type: VanillaType
  color: Side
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

const PALETTE: { type: VanillaType; label: string }[] = [
  { type: 'K', label: 'King' },
  { type: 'Q', label: 'Queen' },
  { type: 'R', label: 'Rook' },
  { type: 'B', label: 'Bishop' },
  { type: 'N', label: 'Knight' },
  { type: 'P', label: 'Pawn' },
]

function squareKey(file: number, rank: number): string {
  return `${file},${rank}`
}

function emptyBoard(): Map<string, BoardPiece> {
  return new Map()
}

function startingPosition(): Map<string, BoardPiece> {
  const board = emptyBoard()
  const back: VanillaType[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']

  for (let f = 0; f < 8; f++) {
    board.set(squareKey(f, 0), { type: back[f], color: 'white' })
    board.set(squareKey(f, 1), { type: 'P', color: 'white' })
    board.set(squareKey(f, 6), { type: 'P', color: 'black' })
    board.set(squareKey(f, 7), { type: back[f], color: 'black' })
  }

  return board
}

function glyph(piece: BoardPiece): string {
  return piece.color === 'white'
    ? WHITE_GLYPH[piece.type]
    : BLACK_GLYPH[piece.type]
}

export function ChessBoard() {
  const [squares, setSquares] = useState<Map<string, BoardPiece>>(emptyBoard)
  const [placeColor, setPlaceColor] = useState<Side>('white')
  const [placeType, setPlaceType] = useState<VanillaType | 'erase'>('P')

  const handleSquare = (file: number, rank: number) => {
    const key = squareKey(file, rank)
    setSquares((prev) => {
      const next = new Map(prev)
      if (placeType === 'erase') {
        next.delete(key)
        return next
      }
      const existing = next.get(key)
      if (
        existing &&
        existing.type === placeType &&
        existing.color === placeColor
      ) {
        next.delete(key)
      } else {
        next.set(key, { type: placeType, color: placeColor })
      }
      return next
    })
  }

  return (
    <div className="chess-board-view">
      <div className="chess-board-header">
        <div>
          <h2>Chess Board</h2>
          <p>
            Place vanilla pieces on a standard 8×8 board. Select a piece, then
            click a square. Click the same piece again to remove it.
          </p>
        </div>
        <div className="board-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() => setSquares(startingPosition())}
          >
            Start position
          </button>
          <button
            type="button"
            className="btn ghost danger"
            onClick={() => setSquares(emptyBoard())}
          >
            Clear board
          </button>
        </div>
      </div>

      <div className="chess-board-layout">
        <aside className="piece-tray panel">
          <h2>Place</h2>
          <div className="segment">
            <button
              type="button"
              className={placeColor === 'white' ? 'on' : ''}
              onClick={() => setPlaceColor('white')}
            >
              White
            </button>
            <button
              type="button"
              className={placeColor === 'black' ? 'on' : ''}
              onClick={() => setPlaceColor('black')}
            >
              Black
            </button>
          </div>

          <div className="vanilla-palette">
            {PALETTE.map(({ type, label }) => (
              <button
                key={type}
                type="button"
                className={placeType === type ? 'on' : ''}
                onClick={() => setPlaceType(type)}
                title={label}
              >
                <span className={placeColor}>
                  {placeColor === 'white'
                    ? WHITE_GLYPH[type]
                    : BLACK_GLYPH[type]}
                </span>
                <small>{label}</small>
              </button>
            ))}
            <button
              type="button"
              className={placeType === 'erase' ? 'on erase' : 'erase'}
              onClick={() => setPlaceType('erase')}
              title="Remove piece"
            >
              <span>×</span>
              <small>Erase</small>
            </button>
          </div>

          <p className="tray-note">
            {squares.size} piece{squares.size === 1 ? '' : 's'} on board
          </p>
        </aside>

        <div className="play-board-wrap">
          <div className="play-board-row">
            <div className="rank-labels" aria-hidden>
              {RANKS.split('').map((r) => (
                <span key={r}>{r}</span>
              ))}
            </div>
            <div className="play-board" role="grid" aria-label="8 by 8 chess board">
              {Array.from({ length: 64 }, (_, i) => {
                const file = i % 8
                const rankFromTop = Math.floor(i / 8)
                const rank = 7 - rankFromTop
                const isLight = (file + rank) % 2 === 1
                const key = squareKey(file, rank)
                const piece = squares.get(key)

                return (
                  <button
                    key={key}
                    type="button"
                    className={['play-sq', isLight ? 'light' : 'dark'].join(' ')}
                    onClick={() => handleSquare(file, rank)}
                    aria-label={`${FILES[file]}${rank + 1}${
                      piece ? `, ${piece.color} ${piece.type}` : ''
                    }`}
                  >
                    {piece && (
                      <span className={`play-piece ${piece.color}`}>
                        {glyph(piece)}
                      </span>
                    )}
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
    </div>
  )
}
