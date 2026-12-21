import React, { useEffect, useState, useRef } from 'react'
import {
  Pencil,
  Highlighter,
  Brush,
  PencilLine,
  Eraser,
  PaintBucket,
  Minus,
  Square,
  Circle,
  Undo2,
  Redo2,
  Trash2,
  Play,
  Hand,
  Pipette,
  ZoomIn,
  ZoomOut,
  Palette,
} from 'lucide-react'
import { Book, side } from './ink'
import { brushes } from './rules.mjs'
import { sound } from './audio'
const palette = [
  '#272a26',
  '#c23d35',
  '#f48d37',
  '#ffca42',
  '#488453',
  '#43aab5',
  '#3f64ac',
  '#8f5bb9',
  '#ed8b9a',
  '#ffce9d',
  '#8a5939',
  '#ffffff',
]
const tools = [
  Pencil,
  Highlighter,
  Brush,
  PencilLine,
  Eraser,
  PaintBucket,
  Minus,
  Square,
  Circle,
  Pipette,
  Hand,
]
const names = [...brushes, '吸管', '移动']
export function Board({
  book,
  edit,
  play,
  disabled = false,
}: {
  book: Book
  edit: boolean
  play?: () => void
  disabled?: boolean
}) {
  const el = useRef<HTMLDivElement>(null),
    [tool, T] = useState('铅笔'),
    [width, W] = useState(12),
    [color, C] = useState(palette[0]),
    [rev, R] = useState(0)
  const [zoom, Z] = useState(1),
    offset = useRef([0, 0]),
    pointer = useRef<number | null>(null),
    pan = useRef<number[]>([])
  const act = (cmd: 'undo' | 'redo' | 'clear') => {
    if (!disabled) book.act({ cmd }, true)
  }
  function transform(z = zoom) {
    const max = ((z - 1) * el.current!.clientWidth) / 2
    offset.current = offset.current.map((n) => Math.min(max, Math.max(-max, n)))
    book.ctx.canvas.style.transform = `translate(${offset.current[0]}px,${offset.current[1]}px) scale(${z})`
  }
  useEffect(() => {
    const canvas = book.ctx.canvas
    el.current!.replaceChildren(canvas)
    canvas.setAttribute('aria-label', '画像画板')
    transform()
    let length = 0
    const update = () => {
      if (length !== book.lines.length) {
        length = book.lines.length
        R((n) => n + 1)
      }
    }
    book.listeners.add(update)
    return () => {
      book.listeners.delete(update)
      canvas.remove()
    }
  }, [book])
  useEffect(() => {
    transform()
  }, [zoom])
  useEffect(() => {
    if (!edit || disabled) return
    function key(e: KeyboardEvent) {
      if (
        (e.target as HTMLElement).matches('input,select,textarea') ||
        document.querySelector('dialog[open]')
      )
        return
      const k = e.key.toLowerCase()
      if (e.ctrlKey || e.metaKey) {
        if (k === 'z' || k === 'y') {
          e.preventDefault()
          act(e.shiftKey || k === 'y' ? 'redo' : 'undo')
        }
      } else if (['b', 'e', 'f'].includes(k)) T(k === 'b' ? '铅笔' : k === 'e' ? '橡皮' : '填充')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [edit, disabled, book])
  function point(e: { clientX: number; clientY: number }) {
    const r = book.ctx.canvas.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top].map((a) =>
      Math.max(0, Math.min(side, Math.round((a * side) / r.width))),
    )
  }
  function begin(e: React.PointerEvent) {
    if (!edit || disabled || pointer.current !== null || e.button !== 0) return
    e.preventDefault()
    const p = point(e)
    if (tool === '吸管') {
      const col = book.ctx.getImageData(Math.min(p[0], 1199), Math.min(p[1], 1199), 1, 1).data
      C(
        '#' +
          Array.from(col.slice(0, 3))
            .map((a) => a.toString(16).padStart(2, '0'))
            .join(''),
      )
      T('铅笔')
      return
    }
    if (tool === '移动') pan.current = [e.clientX - offset.current[0], e.clientY - offset.current[1]]
    else {
      if (book.lines.length >= 1000) {
        window.alert('本案已达到 1000 笔，可以先撤销一笔，或直接交卷。')
        return
      }
      book.act({ cmd: 'new', tool, p, c: color, w: width }, true)
      if (tool === '填充') return
    }
    pointer.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: React.PointerEvent) {
    if (!edit || disabled || pointer.current !== e.pointerId) return
    if (tool === '移动') {
      offset.current = [e.clientX - pan.current[0], e.clientY - pan.current[1]]
      transform()
      return
    }
    const all = e.nativeEvent.getCoalescedEvents?.() || []
    const p = (all.length ? all.slice(-60) : [e]).flatMap(point)
    book.act({ cmd: 'pts', p }, true)
    sound(tool === '橡皮' ? 'rub' : 'pen')
  }
  const changeColor = (c: string) => {
    C(c)
    if (['吸管', '移动', '橡皮'].includes(tool)) T('铅笔')
  }
  return (
    <div className="ink-work">
      <div className="ink-zone">
        <div
          ref={el}
          className="ink-paper"
          style={{ cursor: edit ? (tool === '移动' ? 'grab' : 'crosshair') : 'default' }}
          onPointerDown={begin}
          onPointerMove={move}
          onPointerUp={() => (pointer.current = null)}
          onLostPointerCapture={() => (pointer.current = null)}
          onPointerCancel={() => (pointer.current = null)}
        />
      </div>
      {edit && (
        <fieldset disabled={disabled} className="ink-rack">
          <div className="ink-group">
            {tools.map((Icon, i) => (
              <button
                key={i}
                title={names[i]}
                aria-label={names[i]}
                aria-pressed={tool === names[i]}
                onClick={() => {
                  T(names[i])
                  if (i === 10 && zoom === 1) Z(1.5)
                }}
              >
                <Icon />
              </button>
            ))}
          </div>
          <div className="ink-group ink-swatches">
            {palette.map((c) => (
              <button
                key={c}
                aria-label={'颜色 ' + c}
                aria-pressed={c === color}
                style={{ background: c }}
                onClick={() => changeColor(c)}
              />
            ))}
            <label title="自定义颜色">
              <Palette />
              <input
                type="color"
                aria-label="自定义颜色"
                value={color}
                onChange={(e) => changeColor(e.target.value)}
              />
            </label>
          </div>
          <div className="ink-group ink-actions">
            <span style={{ color }}>{tool}</span>
            <input
              aria-label="笔宽"
              type="range"
              min="2"
              max="60"
              value={width}
              onChange={(e) => W(+e.target.value)}
            />
            <small>{width}</small>
            <button title="撤销" disabled={!book.lines.length} onClick={() => act('undo')}>
              <Undo2 />
            </button>
            <button title="重做" disabled={!book.redo.length} onClick={() => act('redo')}>
              <Redo2 />
            </button>
            <button title="清空" disabled={!book.lines.length} onClick={() => act('clear')}>
              <Trash2 />
            </button>
            <button title="回放" disabled={!book.lines.length} onClick={play}>
              <Play />
            </button>
            <button title="缩小" disabled={zoom === 1} onClick={() => Z(zoom - 0.5)}>
              <ZoomOut />
            </button>
            <button title="放大" disabled={zoom >= 4} onClick={() => Z(zoom + 0.5)}>
              <ZoomIn />
            </button>
          </div>
        </fieldset>
      )}
    </div>
  )
}
