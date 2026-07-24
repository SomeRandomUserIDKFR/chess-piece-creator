import type { CellMove, CustomPiece, MoveKind } from './types'

export const CPS_FORMAT = 'cps'
export const CPS_VERSION = 1
export const CPS_EXTENSION = '.cps'

/** Relative square offset from the piece's own position. */
export interface CpsOffset {
  x: number
  y: number
  kind: MoveKind
}

export interface CpsPiece {
  name: string
  symbol: string
  color: 'white' | 'black'
  offsets: CpsOffset[]
}

export interface CpsFile {
  format: typeof CPS_FORMAT
  version: number
  pieces: CpsPiece[]
}

function isMoveKind(v: unknown): v is MoveKind {
  return v === 'move' || v === 'capture' || v === 'both'
}

export function toCpsFile(pieces: CustomPiece[]): CpsFile {
  return {
    format: CPS_FORMAT,
    version: CPS_VERSION,
    pieces: pieces.map((p) => ({
      name: p.name,
      symbol: p.symbol,
      color: p.color,
      offsets: p.moves.map((m) => ({
        x: m.dx,
        y: m.dy,
        kind: m.kind,
      })),
    })),
  }
}

export function fromCpsFile(data: CpsFile): CustomPiece[] {
  return data.pieces.map((p) => ({
    id: crypto.randomUUID(),
    name: p.name || 'Imported Piece',
    symbol: p.symbol || '♞',
    color: p.color === 'black' ? 'black' : 'white',
    moves: (p.offsets ?? []).map(
      (o): CellMove => ({
        dx: Number(o.x) || 0,
        dy: Number(o.y) || 0,
        kind: isMoveKind(o.kind) ? o.kind : 'both',
      }),
    ).filter((m) => !(m.dx === 0 && m.dy === 0)),
  }))
}

export function parseCpsJson(text: string): CpsFile {
  const data = JSON.parse(text) as unknown
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid .cps file')
  }

  const obj = data as Record<string, unknown>

  // Accept our format, or a bare piece / piece array for convenience
  if (obj.format === CPS_FORMAT && Array.isArray(obj.pieces)) {
    return {
      format: CPS_FORMAT,
      version: typeof obj.version === 'number' ? obj.version : CPS_VERSION,
      pieces: obj.pieces as CpsPiece[],
    }
  }

  if (Array.isArray(data)) {
    return {
      format: CPS_FORMAT,
      version: CPS_VERSION,
      pieces: data as CpsPiece[],
    }
  }

  if ('offsets' in obj || 'moves' in obj) {
    const legacy = obj as CpsPiece & { moves?: CellMove[] }
    const offsets =
      legacy.offsets ??
      (legacy.moves ?? []).map((m) => ({
        x: m.dx,
        y: m.dy,
        kind: m.kind,
      }))
    return {
      format: CPS_FORMAT,
      version: CPS_VERSION,
      pieces: [
        {
          name: legacy.name || 'Imported Piece',
          symbol: legacy.symbol || '♞',
          color: legacy.color === 'black' ? 'black' : 'white',
          offsets,
        },
      ],
    }
  }

  throw new Error('Unrecognized .cps contents')
}

export function downloadCps(pieces: CustomPiece[], filename?: string) {
  const file = toCpsFile(pieces)
  const blob = new Blob([JSON.stringify(file, null, 2)], {
    type: 'application/x-chess-piece-set',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const base =
    pieces.length === 1
      ? pieces[0].name.replace(/[^\w\-]+/g, '-').toLowerCase() || 'piece'
      : 'pieces'
  a.download = filename ?? `${base}${CPS_EXTENSION}`
  a.click()
  URL.revokeObjectURL(url)
}
