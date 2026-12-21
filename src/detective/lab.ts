import primary from './catalog.json'
import bank from './cards.mjs'
import { surface, type Stroke } from './ink'
export type Card = (typeof primary)[number] & { image?: string; illustration?:string;credit?:{author:string;source:string;link:string;license:string} }
export const offline = location.protocol === 'file:' || !!(window as any).winterStatic
export const entrance = '?scene=park'
export const art = (sheet: string) =>
  (window as any).inkAssets?.[sheet] || './detective/' + sheet + '.png'
export const portraitURL=(url?:string)=>url?.startsWith('/') ? (window as any).portraits?.[url] || '.'+url : url
let shared:Card[]=[]
export const setShared=(items:Card[])=>{shared=items}
export const find=(id:string):Card=>shared.find(c=>c.id===id)||bank.find(c=>c.id===id)!
export const loadImage = async (url: string) => {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}
export async function photo(c: Card, n = 420) {
  const img = await loadImage(c.image || portraitURL(c.illustration) || art(c.sheet)),
    ctx = surface(n)
  const w = img.width / 4,
    h = img.height / 3
  if(c.illustration){
    const k=n/Math.max(img.width,img.height)
    ctx.drawImage(img,(n-img.width*k)/2,(n-img.height*k)/2,img.width*k,img.height*k)
  }else if (c.image)ctx.drawImage(img,0,0,n,n)
  else ctx.drawImage(img, w * (c.cell % 4) + 2, h * Math.floor(c.cell / 4) + 2, w - 4, h - 4, 0, 0, n, n)
  return ctx.canvas
}
const N = 96
const groups = [
  '墨黑',
  '银灰',
  '浅灰',
  '深棕',
  '朱红',
  '橙',
  '黄',
  '黄绿',
  '草绿',
  '青绿',
  '青蓝',
  '蓝',
  '靛蓝',
  '紫',
  '玫红',
  '粉',
  '肤色',
]
function tone(r: number, g: number, b: number) {
  const max = Math.max(r, g, b),
    delta = max - Math.min(r, g, b)
  if (max < 65) return 0
  if (delta < 23) return max < 154 ? 1 : 2
  if (r > 215 && b > 152 && g < b - 10) return 15
  if (r > 214 && g > 150 && b > 110 && r > g && g >= b) return 16
  if (max === r && max < 156 && g > b) return 3
  const hue = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta
  return 4 + ((Math.round((hue * 11) / 6) + 11) % 11)
}
const zeros = (n: number) => Array(n).fill(0) as number[]
// 去掉纸底后在统一包围框内比较，保留长宽比。不会把空白判成相似。
export function descriptor(source: CanvasImageSource) {
  const ctx = surface(N)
  ctx.drawImage(source, 0, 0, N, N)
  const data = ctx.getImageData(0, 0, N, N).data
  const pixels = [] as number[][],
    hist = zeros(groups.length)
  let l = N,
    t = N,
    r = 0,
    b = 0
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4,
        R = data[i],
        G = data[i + 1],
        B = data[i + 2]
      if (R > 230 && G > 219 && B > 194 && Math.max(R, G, B) - Math.min(R, G, B) < 56) continue
      l = Math.min(l, x)
      t = Math.min(t, y)
      r = Math.max(r, x)
      b = Math.max(b, y)
      const color = tone(R, G, B)
      pixels.push([x, y, color])
      hist[color]++
    }
  const width = r - l + 1,
    height = b - t + 1,
    z = Math.max(width, height),
    outline = zeros(64),
    grid = zeros(8 * 8),
    zones = zeros(9 * groups.length),
    details = zeros(32 * 32),
    colors = [zeros(groups.length), zeros(groups.length), zeros(groups.length)]
  for (const [x, y, c] of pixels) {
    const X = (x - l + (z - width) / 2 + 0.5) / z,
      Y = (y - t + (z - height) / 2 + 0.5) / z
    const row = Math.floor(Y * 16) * 2,
      col = 32 + Math.floor(X * 16) * 2
    outline[row] = Math.max(outline[row], 1 - X)
    outline[row + 1] = Math.max(outline[row + 1], X)
    outline[col] = Math.max(outline[col], 1 - Y)
    outline[col + 1] = Math.max(outline[col + 1], Y)
    grid[Math.floor(Y * 8) * 8 + Math.floor(X * 8)] += 1
    zones[(Math.floor(Y * 3) * 3 + Math.floor(X * 3)) * groups.length + c]++
    if (c === 0 || c === 1 || c === 3) details[Math.floor(Y * 32) * 32 + Math.floor(X * 32)]++
    colors[Math.floor(Y * 3)][c]++
  }
  return { hist, width, height, outline, grid, zones, details, colors, count: pixels.length }
}
type Profile = ReturnType<typeof descriptor>
function cosine(a: number[], b: number[]) {
  let ab = 0,
    aa = 0,
    bb = 0
  a.forEach((v, i) => {
    aa += v * v
    bb += b[i] * b[i]
    ab += v * b[i]
  })
  return aa && bb ? ab / Math.sqrt(aa * bb) : aa === bb ? 1 : 0
}
export const weighted = (a: number[]) => Math.round((a[0] * 3 + a[1] * 3 + a[2] * 2 + a[3] * 2) / 10)
export function compare(a: Profile, b: Profile) {
  if (Math.min(a.count, b.count) < 6) return [0, 0, 0, 0]
  const ratio =
    Math.min(a.width * b.height, b.width * a.height) / Math.max(a.width * b.height, b.width * a.height)
  const coverage = Math.min(a.count, b.count) / Math.max(a.count, b.count)
  // 头像经常占满画幅。比较边界的平均偏移，避免同为方图就获得很高的余弦值。
  const drift = a.outline.reduce((sum, x, i) => sum + Math.abs(x - b.outline[i]), 0) / a.outline.length
  return [
    0.82 * Math.exp(-4.5 * drift) + 0.18 * ratio,
    0.6 * cosine(a.zones, b.zones) + 0.4 * cosine(a.grid, b.grid),
    cosine(a.hist, b.hist),
    0.85 * cosine(a.details, b.details) + 0.15 * coverage,
  ].map((n) => Math.round(100 * n))
}
export async function analyze(png: string, options: Card[]) {
  const a = descriptor(await loadImage(png))
  const scores = await Promise.all(
    options.map(async (c) => {
      const values = compare(a, descriptor(await photo(c)))
      return { name: c.name, id: c.id, values, similarity: weighted(values) }
    }),
  )
  return scores.sort((a, b) => b.similarity - a.similarity)
}
export type Report = {
  key: string
  title: string
  no: string
  elapsed: number
  target: Card
  options: Card[]
  choice: string
  lines: Stroke[]
  png: string
  results: Awaited<ReturnType<typeof analyze>>
  points: number
  role: string
  date: number
  daily?: boolean
}
export async function inspect(file: File) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 12 * 1024 * 1024)
    throw Error('请选择 12 MB 以内的 PNG、JPG 或 WebP 图片')
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url),
      ctx = surface(540),
      s = 540 / Math.max(img.width, img.height)
    ctx.drawImage(img, (540 - img.width * s) / 2, (540 - img.height * s) / 2, img.width * s, img.height * s)
    const d = descriptor(ctx.canvas)
    if (!d.count) throw Error('画面接近空白，换张主体更清楚的图吧')
    const dominant = (a: number[]) => groups[a.indexOf(Math.max(...a))]
    const [top, mid, bottom] = d.colors.map(dominant)
    return {
      image: ctx.canvas.toDataURL('image/webp', 0.92),
      name: file.name.replace(/\.[^.]+$/, '').slice(0, 28),
      outline:
        '外形' +
        (d.height > d.width * 1.2
          ? '竖长，上下拉得开'
          : d.width > d.height * 1.2
            ? '偏宽，左右铺开'
            : '长宽接近，轮廓比较方正') +
        '，上面有' +
        top +
        '色',
      face: '中间一带，最显眼的是' + mid + '色的部分',
      outfit: '往下看，能看到一片' + bottom + '色',
      colors: [top, mid, bottom],
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function db<T>(table: 'reports' | 'cards', command: 'read' | 'save' | 'remove', value?: any) {
  return new Promise<T>((resolve, reject) => {
    const req = indexedDB.open('childhood.detective', 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('reports', { keyPath: 'key' })
      req.result.createObjectStore('cards', { keyPath: 'id' })
    }
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const store = req.result
        .transaction(table, command === 'read' ? 'readonly' : 'readwrite')
        .objectStore(table)
      const job =
        command === 'read' ? store.getAll() : command === 'save' ? store.put(value) : store.delete(value)
      store.transaction.oncomplete = () => {
        resolve(job.result as T)
        req.result.close()
      }
      store.transaction.onabort = () => {
        reject(job.error)
        req.result.close()
      }
    }
  })
}
