export type MoveKind = 'move' | 'capture' | 'both'

export type PaintMode = 'toggle' | 'fill-ray' | 'line' | 'lattice' | 'erase'

export interface CellMove {
  /** Relative file offset from center (-8..8) */
  dx: number
  /** Relative rank offset from center (-8..8) */
  dy: number
  kind: MoveKind
}

export interface CustomPiece {
  id: string
  name: string
  symbol: string
  color: 'white' | 'black'
  moves: CellMove[]
}

export const BOARD_SIZE = 17
export const CENTER = 8

export function cellKey(dx: number, dy: number): string {
  return `${dx},${dy}`
}

export function parseKey(key: string): { dx: number; dy: number } {
  const [dx, dy] = key.split(',').map(Number)
  return { dx, dy }
}
