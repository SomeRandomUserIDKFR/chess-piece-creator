import type { CellMove, CustomPiece, MoveKind } from './types'
import { CENTER } from './types'

function ray(
  dx: number,
  dy: number,
  kind: MoveKind = 'both',
): CellMove[] {
  const moves: CellMove[] = []
  for (let i = 1; i <= CENTER; i++) {
    moves.push({ dx: dx * i, dy: dy * i, kind })
  }
  return moves
}

function leaps(
  offsets: [number, number][],
  kind: MoveKind = 'both',
): CellMove[] {
  return offsets.map(([dx, dy]) => ({ dx, dy, kind }))
}

export const PRESETS: Omit<CustomPiece, 'id'>[] = [
  {
    name: 'Knight',
    symbol: '♞',
    color: 'white',
    moves: leaps([
      [1, 2],
      [1, -2],
      [-1, 2],
      [-1, -2],
      [2, 1],
      [2, -1],
      [-2, 1],
      [-2, -1],
    ]),
  },
  {
    name: 'Bishop',
    symbol: '♝',
    color: 'white',
    moves: [
      ...ray(1, 1),
      ...ray(1, -1),
      ...ray(-1, 1),
      ...ray(-1, -1),
    ],
  },
  {
    name: 'Rook',
    symbol: '♜',
    color: 'white',
    moves: [...ray(1, 0), ...ray(-1, 0), ...ray(0, 1), ...ray(0, -1)],
  },
  {
    name: 'Queen',
    symbol: '♛',
    color: 'white',
    moves: [
      ...ray(1, 0),
      ...ray(-1, 0),
      ...ray(0, 1),
      ...ray(0, -1),
      ...ray(1, 1),
      ...ray(1, -1),
      ...ray(-1, 1),
      ...ray(-1, -1),
    ],
  },
  {
    name: 'King',
    symbol: '♚',
    color: 'white',
    moves: leaps([
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]),
  },
  {
    name: 'Pawn',
    symbol: '♟',
    color: 'white',
    moves: [
      { dx: 0, dy: 1, kind: 'move' },
      { dx: -1, dy: 1, kind: 'capture' },
      { dx: 1, dy: 1, kind: 'capture' },
    ],
  },
]

export const SYMBOLS = [
  '♟',
  '♞',
  '♝',
  '♜',
  '♛',
  '♚',
  '♙',
  '♘',
  '♗',
  '♖',
  '♕',
  '♔',
  '🦄',
  '🐉',
  '⭐',
  '◆',
]
