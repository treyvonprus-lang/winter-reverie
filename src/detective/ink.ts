export type Stroke = { cmd: 'new' | 'clear'; tool?: string; c?: string; w?: number; p?: number[] }
export type Command = Stroke | { cmd: 'pts'; p: number[] } | { cmd: 'undo' | 'redo' }
export const side = 1200
export function surface(n = side) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d', { willReadFrequently: true, alpha: false })!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, n, n)
  return ctx
}
// 每个像素入队时立即改色，避免大块空白区域重复入队。
function fill(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  const image = ctx.getImageData(0, 0, side, side),
    pixels = new Uint32Array(image.data.buffer)
  const i = Math.min(side - 1, Math.floor(y)) * side + Math.min(side - 1, Math.floor(x)),
    old = pixels[i]
  const rgb = parseInt(color.slice(1), 16)
  const dest = (0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >> 16)) >>> 0
  if (dest === old) return
  const todo = new Uint32Array(pixels.length)
  let size = 0
  function add(k: number) {
    if (pixels[k] === old) {
      pixels[k] = dest
      todo[size++] = k
    }
  }
  add(i)
  while (size) {
    const k = todo[--size]
    if (k % side) add(k - 1)
    if (k % side !== side - 1) add(k + 1)
    add(k - side)
    add(k + side)
  }
  ctx.putImageData(image, 0, 0)
}
function paint(ctx: CanvasRenderingContext2D, s: Stroke, from = 0) {
  if (s.cmd === 'clear') {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, side, side)
    return
  }
  const { tool: t, w = 10, p = [], c = '#222222' } = s
  const [x, y] = p,
    X = p.at(-2)!,
    Y = p.at(-1)!
  if (t === '填充') {
    fill(ctx, x, y, c)
    return
  }
  ctx.save()
  ctx.strokeStyle = ctx.fillStyle = t === '橡皮' ? '#ffffff' : c
  ctx.lineWidth = w
  ctx.lineCap = ctx.lineJoin = 'round'
  if (t === '马克笔') {
    ctx.globalAlpha = 0.47
    ctx.lineWidth = w * 1.7
  }
  ctx.beginPath()
  if (t === '直线') {
    ctx.moveTo(x, y)
    ctx.lineTo(X, Y)
  } else if (t === '矩形') ctx.rect(x, y, X - x, Y - y)
  else if (t === '椭圆')
    ctx.ellipse((x + X) / 2, (y + Y) / 2, Math.abs(X - x) / 2, Math.abs(Y - y) / 2, 0, 0, Math.PI * 2)
  else if (p.length === 2) {
    ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    return
  } else {
    for (let i = Math.max(2, from); i < p.length; i += 2) {
      const a = p[i - 2],
        b = p[i - 1],
        u = p[i],
        v = p[i + 1],
        speed = Math.hypot(u - a, v - b)
      if (t === '毛笔') {
        ctx.beginPath()
        ctx.lineWidth = w * (0.34 + 1.4 / (1 + speed / 14))
        ctx.moveTo(a, b)
        ctx.lineTo(u, v)
        ctx.stroke()
      } else if (t === '蜡笔') {
        ctx.globalAlpha = 0.6
        ctx.lineWidth = w * 0.72
        ctx.beginPath()
        ctx.moveTo(a, b)
        ctx.lineTo(u, v)
        ctx.stroke()
        ctx.globalAlpha = 0.45
        for (let j = 0; j < Math.max(12, speed * 1.7); j++) {
          const h = (i * 13 + j) * 17,
            ratio = ((j * 17) % 53) / 53
          ctx.fillRect(
            a + ratio * (u - a) + Math.sin(h) * w * 0.51,
            b + ratio * (v - b) + Math.cos(h * 1.7) * w * 0.51,
            2,
            2,
          )
        }
      } else {
        if (i === 2) ctx.moveTo(a, b)
        else if (i === from) ctx.moveTo((p[i - 4] + a) / 2, (p[i - 3] + b) / 2)
        ctx.quadraticCurveTo(a, b, (a + u) / 2, (b + v) / 2)
      }
    }
    if (t === '毛笔' || t === '蜡笔') {
      ctx.restore()
      return
    }
    ctx.lineTo(X, Y)
  }
  ctx.stroke()
  ctx.restore()
}
export const count = (lines: Stroke[]) =>
  lines.slice(lines.findLastIndex((s) => s.cmd === 'clear') + 1).length
export class Book {
  lines: Stroke[] = []
  redo: Stroke[] = []
  ctx = surface()
  under = surface()
  listeners = new Set<() => void>()
  emit?: (cmd: Command) => void
  refresh() {
    this.listeners.forEach((fn) => fn())
  }
  render() {
    this.ctx.fillStyle = '#fff'
    this.ctx.fillRect(0, 0, side, side)
    for (
      let i = Math.max(
        0,
        this.lines.findLastIndex((s) => s.cmd === 'clear'),
      );
      i < this.lines.length;
      i++
    ) {
      if (i === this.lines.length - 1) this.under.drawImage(this.ctx.canvas, 0, 0)
      paint(this.ctx, this.lines[i])
    }
    this.refresh()
  }
  load({ lines, redo = [] }: { lines: Stroke[]; redo?: Stroke[] }) {
    this.lines = structuredClone(lines)
    this.redo = structuredClone(redo)
    this.render()
  }
  act(cmd: Command, send = false) {
    if (cmd.cmd === 'pts') {
      const s = this.lines.at(-1)
      if (!s?.p) return
      const from = s.p.length
      s.p.push(...cmd.p)
      if (['马克笔', '直线', '矩形', '椭圆'].includes(s.tool!)) {
        this.ctx.drawImage(this.under.canvas, 0, 0)
        paint(this.ctx, s)
      } else paint(this.ctx, s, from)
    } else if (cmd.cmd === 'undo' || cmd.cmd === 'redo') {
      const [source, dest] = cmd.cmd === 'undo' ? [this.lines, this.redo] : [this.redo, this.lines]
      if (!source.length) return
      dest.push(source.pop()!)
      this.render()
    } else if (cmd.cmd === 'clear' || cmd.cmd === 'new') {
      if (this.lines.length >= 1000) return
      this.under.drawImage(this.ctx.canvas, 0, 0)
      this.lines.push(structuredClone(cmd))
      this.redo = []
      paint(this.ctx, cmd)
    }
    if (send) this.emit?.(cmd)
    this.refresh()
  }
  image(size = 540) {
    const small = surface(size)
    small.drawImage(this.ctx.canvas, 0, 0, size, size)
    return small.canvas.toDataURL('image/png')
  }
}
// 以坐标数分配回放时长，单笔画也能看到绘制路径。
export function replay(ctx: CanvasRenderingContext2D, lines: Stroke[], end: () => void) {
  const movie = new Book()
  const total = lines.reduce((n, s) => n + Math.max(16, s.p?.length || 0), 0)
  let at = 0,
    index = 0,
    used = 0,
    token = 0
  const start = performance.now()
  function step(now: number) {
    const elapsed = (now - start) / Math.min(12500, 1900 + total * 1.4)
    while (index < lines.length && used + at <= elapsed * total) {
      const s = lines[index],
        p = s.p || []
      if (!at) {
        movie.act({ ...s, p: p.slice(0, 2) })
        at = 2
      }
      let next = Math.min(p.length, 2 * Math.ceil((elapsed * total - used) / 2))
      if (next > at) {
        movie.act({ cmd: 'pts', p: p.slice(at, next) })
        at = next
      }
      if (at < p.length) break
      used += Math.max(16, p.length)
      index++
      at = 0
    }
    ctx.drawImage(movie.ctx.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height)
    if (index < lines.length) token = requestAnimationFrame(step)
    else end()
  }
  token = requestAnimationFrame(step)
  return () => cancelAnimationFrame(token)
}
