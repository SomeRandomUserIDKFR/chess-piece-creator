import { useMemo, useRef, useState } from 'react'
import { ActionBoard } from './ActionBoard'
import { ChessBoard } from './ChessBoard'
import { MovementBoard } from './MovementBoard'
import { downloadCps, fromCpsFile, parseCpsJson } from './cps'
import { PRESETS, SYMBOLS } from './presets'
import type { CellMove, CustomPiece, MoveKind, PaintMode } from './types'
import { cellKey } from './types'
import './App.css'

type View = 'designer' | 'board'

function uid() {
  return crypto.randomUUID()
}

function movesToMap(moves: CellMove[]): Map<string, MoveKind> {
  const map = new Map<string, MoveKind>()
  for (const m of moves) {
    map.set(cellKey(m.dx, m.dy), m.kind)
  }
  return map
}

function mapToMoves(map: Map<string, MoveKind>): CellMove[] {
  return [...map.entries()].map(([key, kind]) => {
    const [dx, dy] = key.split(',').map(Number)
    return { dx, dy, kind }
  })
}

function blankPiece(): CustomPiece {
  return {
    id: uid(),
    name: 'New Piece',
    symbol: '♞',
    color: 'white',
    moves: [],
  }
}

export default function App() {
  const [view, setView] = useState<View>('designer')
  const [pieces, setPieces] = useState<CustomPiece[]>(() => [
    { ...blankPiece(), name: 'Custom Piece' },
  ])
  const [activeId, setActiveId] = useState(pieces[0].id)
  const [paintMode, setPaintMode] = useState<PaintMode>('toggle')
  const [paintKind, setPaintKind] = useState<MoveKind>('both')
  const [importError, setImportError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const active = pieces.find((p) => p.id === activeId) ?? pieces[0]
  const moveMap = useMemo(() => movesToMap(active.moves), [active.moves])

  const updateActive = (patch: Partial<CustomPiece>) => {
    setPieces((prev) =>
      prev.map((p) => (p.id === active.id ? { ...p, ...patch } : p)),
    )
  }

  const handlePaint = (cells: CellMove[]) => {
    if (cells.length === 0) return
    const next = new Map(moveMap)

    if (paintMode === 'erase') {
      for (const c of cells) next.delete(cellKey(c.dx, c.dy))
    } else {
      for (const c of cells) {
        const key = cellKey(c.dx, c.dy)
        const existing = next.get(key)
        if (
          paintMode === 'toggle' &&
          cells.length === 1 &&
          existing === paintKind
        ) {
          next.delete(key)
        } else {
          next.set(key, c.kind)
        }
      }
    }

    updateActive({ moves: mapToMoves(next) })
  }

  const loadPreset = (name: string) => {
    const preset = PRESETS.find((p) => p.name === name)
    if (!preset) return
    updateActive({
      name: preset.name,
      symbol: preset.symbol,
      color: preset.color,
      moves: preset.moves.map((m) => ({ ...m })),
    })
  }

  const addPiece = () => {
    const piece = blankPiece()
    setPieces((prev) => [...prev, piece])
    setActiveId(piece.id)
  }

  const deletePiece = () => {
    if (pieces.length <= 1) {
      updateActive({ ...blankPiece(), id: active.id })
      return
    }
    const remaining = pieces.filter((p) => p.id !== active.id)
    setPieces(remaining)
    setActiveId(remaining[0].id)
  }

  const exportCps = () => {
    downloadCps(pieces)
  }

  const onImportFile = async (file: File) => {
    setImportError(null)
    try {
      const text = await file.text()
      const cps = parseCpsJson(text)
      const imported = fromCpsFile(cps)
      if (imported.length === 0) {
        throw new Error('No pieces found in file')
      }
      setPieces(imported)
      setActiveId(imported[0].id)
      setView('designer')
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import')
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">♟</span>
          <div>
            <h1>Piece Creator</h1>
            <p>Design custom pieces · chess.com style</p>
          </div>
        </div>

        <nav className="view-tabs" aria-label="Views">
          <button
            type="button"
            className={view === 'designer' ? 'on' : ''}
            onClick={() => setView('designer')}
          >
            Piece Designer
          </button>
          <button
            type="button"
            className={view === 'board' ? 'on' : ''}
            onClick={() => setView('board')}
          >
            Chess Board
          </button>
        </nav>

        <div className="top-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".cps,application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void onImportFile(file)
              e.target.value = ''
            }}
          />
          <button
            type="button"
            className="btn ghost"
            onClick={() => fileInputRef.current?.click()}
          >
            Import .cps
          </button>
          <button type="button" className="btn ghost" onClick={exportCps}>
            Export .cps
          </button>
          <button type="button" className="btn primary" onClick={addPiece}>
            + New Piece
          </button>
        </div>
      </header>

      {importError && (
        <div className="banner error" role="alert">
          {importError}
          <button type="button" onClick={() => setImportError(null)}>
            Dismiss
          </button>
        </div>
      )}

      {view === 'board' ? (
        <ChessBoard />
      ) : (
        <>
        <main className="layout">
          <aside className="panel library">
            <h2>Your Pieces</h2>
            <ul className="piece-list">
              {pieces.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    className={p.id === active.id ? 'active' : ''}
                    onClick={() => setActiveId(p.id)}
                  >
                    <span className={`mini ${p.color}`}>{p.symbol}</span>
                    <span>{p.name}</span>
                    <span className="count">{p.moves.length}</span>
                  </button>
                </li>
              ))}
            </ul>

            <h2>Presets</h2>
            <div className="preset-grid">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  className="preset"
                  onClick={() => loadPreset(p.name)}
                  title={`Load ${p.name}`}
                >
                  <span>{p.symbol}</span>
                  {p.name}
                </button>
              ))}
            </div>
          </aside>

          <section className="panel board-panel">
            <div className="board-header">
              <div>
                <h2>Movement Board</h2>
                <p>
                  Piece sits at the center of a 17×17 grid. Click squares to
                  mark legal offsets — enough range for a full chessboard bishop
                  or rook. Export saves relative (x, y) offsets as a .cps file.
                </p>
              </div>
              <div className="legend">
                <span>
                  <i className="dot both" /> Move + capture
                </span>
                <span>
                  <i className="dot move" /> Move only
                </span>
                <span>
                  <i className="dot capture" /> Capture only
                </span>
              </div>
            </div>

            <MovementBoard
              moves={moveMap}
              symbol={active.symbol}
              color={active.color}
              paintMode={paintMode}
              paintKind={paintKind}
              onPaint={handlePaint}
            />

            <div className="toolbar">
              <div className="tool-group">
                <span className="label">Paint</span>
                {(
                  [
                    ['toggle', 'Click'],
                    ['fill-ray', 'Fill ray'],
                    ['line', 'Line'],
                    ['lattice', 'Lattice'],
                    ['erase', 'Erase'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    className={paintMode === mode ? 'chip on' : 'chip'}
                    onClick={() => setPaintMode(mode)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="tool-group">
                <span className="label">Kind</span>
                {(
                  [
                    ['both', 'Both'],
                    ['move', 'Move'],
                    ['capture', 'Capture'],
                  ] as const
                ).map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    className={paintKind === kind ? `chip on ${kind}` : 'chip'}
                    onClick={() => setPaintKind(kind)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn ghost danger"
                onClick={() => updateActive({ moves: [] })}
              >
                Clear moves
              </button>
            </div>
          </section>

          <aside className="panel editor">
            <h2>Piece Details</h2>

            <label className="field">
              <span>Name</span>
              <input
                value={active.name}
                onChange={(e) => updateActive({ name: e.target.value })}
                maxLength={32}
              />
            </label>

            <label className="field">
              <span>Color</span>
              <div className="segment">
                <button
                  type="button"
                  className={active.color === 'white' ? 'on' : ''}
                  onClick={() => updateActive({ color: 'white' })}
                >
                  White
                </button>
                <button
                  type="button"
                  className={active.color === 'black' ? 'on' : ''}
                  onClick={() => updateActive({ color: 'black' })}
                >
                  Black
                </button>
              </div>
            </label>

            <div className="field">
              <span>Symbol</span>
              <div className="symbol-grid">
                {SYMBOLS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={active.symbol === s ? 'on' : ''}
                    onClick={() => updateActive({ symbol: s })}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="stats">
              <div>
                <strong>{active.moves.length}</strong>
                <span>squares</span>
              </div>
              <div>
                <strong>
                  {active.moves.filter((m) => m.kind !== 'capture').length}
                </strong>
                <span>quiet moves</span>
              </div>
              <div>
                <strong>
                  {active.moves.filter((m) => m.kind !== 'move').length}
                </strong>
                <span>captures</span>
              </div>
            </div>

            <div className="offset-list">
              <h3>Offsets (x, y)</h3>
              {active.moves.length === 0 ? (
                <p className="empty">No moves yet — click the board.</p>
              ) : (
                <ul>
                  {[...active.moves]
                    .sort((a, b) => a.dy - b.dy || a.dx - b.dx)
                    .map((m) => (
                      <li key={cellKey(m.dx, m.dy)}>
                        <code>
                          ({m.dx > 0 ? '+' : ''}
                          {m.dx}, {m.dy > 0 ? '+' : ''}
                          {m.dy})
                        </code>
                        <span className={`tag ${m.kind}`}>{m.kind}</span>
                      </li>
                    ))}
                </ul>
              )}
            </div>

            <button
              type="button"
              className="btn ghost danger full"
              onClick={deletePiece}
            >
              Delete piece
            </button>
          </aside>
        </main>
        <ActionBoard piece={active} />
        </>
      )}
    </div>
  )
}
