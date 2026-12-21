import {editions,printCard} from './prints.js'
import './style.css'
import * as W from './world'
import { vessels, categories } from './models'
import {
  createElement,
  Gift,
  FolderOpen,
  Maximize,
  AudioLines,
  Orbit,
  Snowflake,
  Camera,
  WandSparkles,
  ChevronLeft,
  ChevronRight,
  MoveHorizontal,
  Mouse,
  Undo2,
  Redo2,
  Save,
  Download,
  Eye,
  ArrowLeft,
  X,
  Copy,
  Trash2,
  Hand,
  Settings2,
  Music,
  Play,
  Pause,
  RotateCcw,
  Star,
  Lock,
  Heart,
  Check,
  Expand,
} from 'lucide'
const icons = {
  Gift,
  FolderOpen,
  Maximize,
  AudioLines,
  Orbit,
  Snowflake,
  Camera,
  WandSparkles,
  ChevronLeft,
  ChevronRight,
  MoveHorizontal,
  Mouse,
  Undo2,
  Redo2,
  Save,
  Download,
  Eye,
  ArrowLeft,
  X,
  Copy,
  Trash2,
  Hand,
  Settings2,
  Music,
  Play,
  Pause,
  RotateCcw,
  Star,
  Lock,
  Heart,
  Check,
  Expand,
}
export const $ = (s) => document.querySelector(s),
  ui = $('#ui'),
  layer = $('#layer'),
  v = W.view
export const ic = (k) => createElement(icons[k]).outerHTML,
  btn = (act, k, label = '', cls = 'circle', title = label || act) =>
    `<button class="${cls}" data-a="${act}" title="${title}" aria-label="${title}">${k ? ic(k) : ''}${label}</button>`
let timeout
export function toast(s) {
  let t = $('#toast')
  t.textContent = s
  t.style.opacity = 1
  clearTimeout(timeout)
  timeout = setTimeout(() => (t.style.opacity = 0), 2450)
}
const logo = `<button class="logo" data-a="home"><svg viewBox="0 0 42 48" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 8L10 23l6-1L6 33l7-1L3 42q18-5 36 0L29 32l7 1-10-11 6 1Z"/><path d="M21 0v11M16 5h10M21 38v9M6 33Q19 31 29 19M13 39Q28 35 33 29"/><path d="M3 14h7m-3-4v8m27-6h6m-3-3v6"/></svg>Noël<small>圣诞工坊</small></button>`
const actions = () =>

  btn('library', 'FolderOpen', '', 'circle', '我的作品') +
  btn('full', 'Maximize', '', 'circle', '全屏')
function tiles(arr, active) {
  return `<div class="cards">${arr.map((k, i) => `<button class="tile ${active === i ? 'selected' : ''}" data-a="tile:${k}"><img draggable="false" data-thumb="${k}">${k}</button>`).join('')}</div>`
}
function thumbs() {
  let imgs = [...document.querySelectorAll('[data-thumb]')]
  function paint() {
    let i = imgs.shift()
    if (i?.isConnected) i.src = W.thumb(i.dataset.thumb)
    if (imgs.length) requestAnimationFrame(paint)
  }
  requestAnimationFrame(paint)
}
const rail = () =>
  `<div class="rail">${[
    ['shake', 'Snowflake', '摇一摇'],
    ['spin', 'Orbit', '自动旋转'],
    ['photo', 'Camera', '拍照'],
  ]
    .map(
      ([act, k, l]) =>
        `<button data-a="${act}" title="${l}"><span class="circle ${act === 'spin' && v.spin ? 'on' : ''}">${ic(k)}</span>${l}</button>`,
    )
    .join('')}</div>`
function home() {
  ui.innerHTML = `<div class="gradient"></div><header>${logo}<div class="tools">${actions()}</div></header>
<div class="hero"><div class="eyebrow">WINTER COLLECTION</div><h1>瓶中圣诞</h1><div class="script">Christmas in a Bottle</div><p>轻轻转动，唤醒一整个雪夜。</p><div class="row">${btn('edit', 'WandSparkles', '编辑世界', 'primary')}${btn('meadow', 'Snowflake', '开放原野', 'pill')}</div></div>
${rail()}<div class="hint">${ic('MoveHorizontal')} 拖动旋转 <i>·</i> ${ic('Mouse')} 滚轮缩放</div><div class="dock row">${btn('prev', 'ChevronLeft', '', 'circle', '上一款')}${tiles(vessels, W.state.type)}${btn('next', 'ChevronRight', '', 'circle', '下一款')}</div>`
  thumbs()
  if(v.mode==='edit') props()
  $('.selected')?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
}
function switchVessel(i) {
  W.state.openField=false; W.terrain()
  W.state.type = (i + vessels.length) % vessels.length
  W.container()
  document
    .querySelectorAll('.tile')
    .forEach((e, j) => e.classList.toggle('selected', j === W.state.type))
  $('.selected')?.scrollIntoView({ inline: 'nearest', behavior: 'smooth', block: 'nearest' })
}
const handlers = {
  home,
  shake: W.shake,
  spin() {
    v.spin = !v.spin
    $('[data-a=spin] span')?.classList.toggle('on', v.spin)
  },
  full() {
    ;(document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.()
    )?.catch(() => toast('浏览器不支持全屏'))
  },
  prev: () => switchVessel(W.state.type - 1),
  next: () => switchVessel(W.state.type + 1),
  tile: (k) => switchVessel(vessels.indexOf(k)),
}
document.addEventListener('click', (e) => {
  let a = e.target.closest('[data-a]')?.dataset.a
  if (a) {
    let [k, ...args] = a.split(':')
    handlers[k]?.(...args)
  }
})
let yawSpeed=0
let tick = () => {}
W.start((dt, t) => tick(dt, t))

import * as A from './audio'
import { gsap } from 'gsap'
import * as T from 'three'
import { PI, group, mesh, ring, gold, glow } from './models'
import { state as S, objects, canvas, cam, renderer } from './world'
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
export const close = () => {
  layer.innerHTML = ''
  cleanup?.()
  cleanup = null
}
let cleanup = null
export function modal(title, body, width = 570, clean) {
  close()
  layer.innerHTML = `<div class="modal"><section class="panel stack" style="width:min(94vw,${width}px)"><div class="row between"><h2>${title}</h2>${btn('close', 'X', '', 'circle', '关闭')}</div>${body}</section></div>`
  cleanup = clean
}
const range = (l, k, a, b, val, step = 0.01) =>
  `<label class="range">${l}<input type="range" min="${a}" max="${b}" step="${step}" value="${val}" data-k="${k}"></label>`
const options = (arr, act, sel) =>
  `<div class="options">${arr.map((s, i) => btn(act + ':' + i, null, s, i === sel ? 'on' : '')).join('')}</div>`
const history = [],
  future = []
const initial = snapWorld()
function snapWorld() {
  return structuredClone(S)
}
let cat = '雪人',
  selected,
  tool = '移动',
  brush = 0.34,
  drag,
  pinch,
  physics,
  drawPath = [],
  gift,
  hand,
  task = () => {}
const contacts = new Map()
const snap = () => JSON.stringify(S)
function mark() {
  let s = snap()
  if (history.at(-1) !== s) history.push(s)
  if (history.length > 38) history.shift()
  future.length = 0
}
function load(s) {
  selected = null
  W.rebuild(s)
  physics?.rebuildBalls()
  if (v.mode === 'edit') editor()
  else mode('home')
}
function undo(from, to) {
  if (!from.length) return toast('没有更多操作')
  to.push(snap())
  load(JSON.parse(from.pop()))
}
function markScene(page) {
  document.body.dataset.page=page
  dispatchEvent(new Event('scenechange'))
  const url=new URL(location.href)
  if ((url.searchParams.get('scene') || 'ride')!==page) {
    url.searchParams.set('scene',page)
    try {window.history.replaceState(null,'',url)} catch {}
  }
  for (const link of document.querySelectorAll('.wr-links a')) {
    if (new URL(link.href).searchParams.get('scene')===page) {
      link.setAttribute('aria-current','page')
      document.title=link.textContent+' · Winter Reverie 冬日奇境'
    } else link.removeAttribute('aria-current')
  }
}
let needsGlobe=document.body.dataset.page==='gift'
function mode(m) {
  if(needsGlobe&&m!=='gift'){W.rebuild();needsGlobe=false}
  close()
  markScene(m==='gift'?'gift':'globe')
  if (v.mode === 'gift') {gift?.dispose();gift=null}
  if (hand && m !== 'gift' && m !== 'edit') {
    hand()
    hand = null
  }
  v.mode = m
  v.spin = false
  selected = null
  drag = null
  contacts.clear()
  tool = '移动'
  W.layout()
  gsap.to(v, {
    pitch: m === 'edit' ? 0.38 : m === 'gift' ? 0.4 : 0.157,
    yaw: m === 'gift' ? 0.41 : 0,
    duration: localStorage.winterMotion==='off'?0:.38,overwrite:'auto',
  })
  if (m === 'edit') editor()
  else if (m === 'preview')
    ui.innerHTML = `<div class="bar row">${btn('edit', 'ArrowLeft', '返回编辑', 'pill')}${btn('clean', 'Eye', '隐藏界面', 'pill')}</div>${rail()}`
  else if (m === 'home') home()
}
const cats = ['容器', '地形', '雪人', '树木', '建筑', '装饰', '天气'],
  weatherNames = ['晴朗冬日', '黄昏', '圣诞雪夜', '极光夜空', '暴风雪', '清晨薄雾'],
  tools = ['移动', '滚雪球', '堆叠'],
  brushes = ['堆雪', '挖雪', '道路', '雪坡']
const tip = () =>
  cat === '地形'
    ? '在雪面按住涂抹 · 拖动天空转动视角'
    : tool === '滚雪球'
      ? '拖动小雪球，让它越滚越大 · 切换「堆叠」组合雪人'
      : tool === '堆叠'
        ? '将小球拖到大球上，金圈出现时松手'
        : tool === '画灯串'
          ? '按住树冠绘制灯串 · 松手完成'
          : '点击添加或拖入场景 · 选中物件调整属性'
function editor() {
  let items = cat === '容器' ? vessels : categories[cat]?.split(' ')
  ui.innerHTML = `<div class="gradient"></div><div class="bar row"><div class="row">${btn('home', 'ArrowLeft', '', 'circle', '返回首页')}<h3 class="desktop">${esc(S.title)}</h3></div><div class="tools">${btn('undo', 'Undo2', '', 'circle', '撤销')}${btn('redo', 'Redo2', '', 'circle', '重做')}${btn('hand', 'Hand', '', 'circle', '手势控制')}${btn('library', 'FolderOpen', '', 'circle', '作品库')}${btn('save', 'Save', '', 'circle', '保存')}${btn('export', 'Download', '', 'circle', '导出')}${btn('full', 'Maximize', '', 'circle desktop', '全屏')}${btn('preview', 'Eye', '预览', 'primary')}</div></div>
<div class="sidebar panel">${cats.map((k) => btn('cat:' + k, null, k, k === cat ? 'on' : '')).join('')}</div>
<div id="prop"></div><div class="editor-tip">${tip()}</div><div class="dock editor">${items ? tiles(items, cat === '容器' ? S.type : -1) : `<div class="panel">${cat === '天气' ? options(weatherNames, 'weather', S.weather) : options(brushes, 'brush', brushes.indexOf(tool))}</div>`}</div>`
  props()
  thumbs()
}
function props() {
  if (v.mode !== 'edit') return
  let o = selected,
    tree = ['松树', '圣诞树'].includes(o?.kind)
  let body = o
    ? `<div class="row between"><h3>${o.kind}</h3>${btn('deselect', 'X', '', 'circle', '取消选择')}</div>
${range('左右', 'x', -3, 3, o.x)}${range('前后', 'z', -3, 3, o.z)}${range('高度', 'y', -1, 4.7, o.y)}${range('旋转', 'rot', -PI, PI, o.rot)}${range('大小', 's', 0.06, S.openField?3.4:2.4, o.s)}
<label>${tree ? '松针' : '颜色'}<input type="color" data-k="color" value="${o.color || (tree ? '#096044' : '#bc2536')}"></label>${options(['哑光', '金属', '琉璃'], 'finish', o.finish || 0)}
${tree ? range('冠幅', 'width', 0.45, 1.7, o.width || 1) + range('形态', 'form', 0.48, 1.6, o.form || 0.82) + range('层数', 'density', 4, 11, o.density || 8, 1) + range('积雪', 'snow', 0, 1, o.snow || 0) : ''}
${o.kind === '圣诞树' || o.path ? `<label>灯光<input type="color" data-k="bulb" value="${o.bulb || '#ffae39'}"></label>${range('亮度', 'power', 0, 2, o.power ?? 1)}${range('闪烁', 'speed', 0, 4, o.speed ?? 1)}${options(['交错', '呼吸', '渐变'], 'shine', o.rainbow ? 2 : o.sync ? 1 : 0)}` : ''}
${o.kind === '礼物' ? btn('gift', 'Gift', '亲手拆开', 'pill') : ''}
<div class="row">${btn('copy', 'Copy', '复制', 'chip')}${btn('delete', 'Trash2', '删除', 'chip')}</div>`
    : ''
  let controls =
    cat === '雪人'
      ? options(tools, 'tool', tools.indexOf(tool))
      : cat === '树木'
        ? options(['移动', '画灯串'], 'draw', tool === '画灯串' ? 1 : 0)
        : cat === '容器'
          ? btn('field',null,S.openField?'恢复瓶罩':'敞开雪原','chip')+btn('blank',null,'空白雪地','chip')+'<h3>底座材质</h3>' + options(['胡桃木', '墨绿', '酒红', '象牙白'], 'base', S.base)
          : cat === '地形'
            ? range('笔刷', 'brush', 0.13, 0.8, brush) + btn('flat', null, '平整雪面', 'chip')
            : cat === '天气'
              ? options(['春樱','盛夏','秋枫','冬夜'],'season',S.season??3)+range(['花瓣','萤光','落叶','雪量'][S.season??3], 'flakes', 0, 1200, S.flakes, 1) +
                range('大小', 'size', 0.3, 2.5, S.size) +
                range('风向 / 风速', 'wind', -4, 4, S.wind) +
                range('环境光', 'light', 0.2, 2, S.light) +
                range('色温', 'warm', 5, 220, S.warm)
              : ''
  $('#prop').innerHTML =
    controls || body ? `<div class="panel stack props">${controls + body}</div>` : ''
  $('.editor-tip').textContent = tip()
}
let changed = false
ui.addEventListener('input', (e) => {
  let t = e.target,
    k = t.dataset.k
  if (!k) return
  if (!changed) mark()
  changed = true
  let val = t.type === 'color' ? t.value : +t.value
  if (k === 'brush') brush = val
  else if (cat === '天气') {
    S[k] = val
    W.weather()
  } else if (selected) {
    selected[k] = val
    if (['x', 'y', 'z', 's', 'rot'].includes(k)) {
      if (!selected.parent && ['x', 'z'].includes(k)) moveGroup(selected, selected.x, selected.z)
      else W.position(selected)
    } else if (!['power', 'speed'].includes(k)) W.create(selected)
  }
})
ui.addEventListener('change', () => {
  changed = false
  physics?.rebuildBalls()
})
function ground(p, r = 2.27) {
  if(S.openField)r+=1.46
  let f = Math.min(1, r / (Math.hypot(p.x, p.z) || 1))
  return { x: p.x * f, z: p.z * f }
}
async function phys() {
  if (!physics) {
    let mod = await import('./physics')
    await mod.ready()
    physics = mod
  }
  physics.rebuildBalls()
}
function choose(o) {
  selected = o
  props()
}
export function addItem(k, e, extra = {}) {
  mark()
  let p = e
      ? ground(W.point(e))
      : S.objects.length
        ? { x: -0.12 + Math.random() * 0.24, z: 2.19 }
        : { x: 0, z: 0 },
    o = W.add(k, p.x, p.z, k === '雪球' ? 0.18 : k === '圣诞树' ? 0.76 : 1, 0, extra)
  let acc =
    !['樱花树','金枫','浆果丛','向日葵','雪球', '松树', '圣诞树', '礼物', '列车', '冰晶', '兔子', '麋鹿', '企鹅','抱抱熊','姜饼人'].includes(k) &&
    !categories.建筑.includes(k)
  if (acc) {
    let { h, o: target } = e ? W.hit(e) : { o: selected }
    if (!target || !['雪人', '雪球', '松树', '圣诞树'].includes(target.kind))
      target = S.objects.findLast((a) =>
        cat === '雪人' ? a.kind === '雪球' || a.kind === '雪人' : a.kind === '圣诞树',
      )
    if (target) {
      let g = objects.get(target.id),
        q = h && g.getObjectById(h.object.id) ? g.worldToLocal(h.point.clone()) : null
      let isBall = target.kind === '雪球',
        r = isBall ? 1 : 0.45,
        top = ['礼帽', '圣诞帽', '针织帽'].includes(k),
        round = top || ['围巾', '耳罩', '小灯串', '丝带', '珍珠链'].includes(k)
      o.parent = target.id
      o.s = isBall ? 2 : 1
      o.x = round ? 0 : (q?.x ?? 0)
      o.z = round ? 0 : (q?.z ?? (target.kind.includes('树') ? 0.83 : r))
      o.y = q?.y ?? (isBall ? (top ? 0.84 : 0) : target.kind.includes('树') ? 1.67 : top ? 1.64 : 1.25)
      if (k === '树枝' && o.x < 0) o.rot = PI
    } else o.y = 0.33
  }
  S.objects.push(o)
  W.create(o)
  if (k === '雪球') {
    tool = '滚雪球'
    phys()
    task('snow')
  } else {
    tool = '移动'
    physics?.rebuildBalls()
  }
  choose(o)
  if (v.mode === 'edit' && innerWidth < 760 && k === '雪球') choose(null)
  return o
}
function moveGroup(o, x, z) {
  for (let a of S.objects.filter((a) => a.stack === o.id)) moveGroup(a, x, z)
  o.x = x
  o.z = z
  W.position(o)
}
function drop(o) {
  let children = S.objects.filter((i) => i.parent === o.id)
  children.forEach(drop)
  S.objects.splice(S.objects.indexOf(o), 1)
  for (let a of S.objects)
    if (a.stack === o.id) {
      a.y = 0
      a.stack = null
    }
}
function copy(o, parent) {
  let b = { ...structuredClone(o), id: W.add().id, parent }
  if (!parent) b.x += 0.26
  S.objects.push(b)
  for (let a of S.objects.filter((a) => a.parent === o.id)) copy(a, b.id)
  return b
}
Object.assign(handlers, {
  home: () => mode('home'),
  edit: () => mode('edit'),
  close: dismiss,
  preview: () => mode('preview'),
  clean() {
    ui.innerHTML = ''
    toast('轻点空白处恢复界面')
  },
  undo: () => undo(history, future),
  redo: () => undo(future, history),
  deselect: () => choose(null),
  cat: (k) => {
    cat = k
    tool = k === '地形' ? '堆雪' : '移动'
    selected = null
    editor()
  },
  tile: (k) => {
    if (vessels.includes(k)) {
      mark()
      switchVessel(vessels.indexOf(k))
    } else addItem(k)
  },
  base: (i) => {
    mark()
    S.base = +i
    W.container()
    props()
  },
  tool: (i) => {
    tool = tools[i]
    if (+i === 1) phys()
    choose(null)
  },
  draw: (i) => {
    tool = +i ? '画灯串' : '移动'
    choose(null)
  },
  brush: (i) => {
    tool = brushes[i]
    editor()
  },
  flat() {
    mark()
    S.strokes = []
    W.terrain()
  },
  meadow(){mark();S.openField=true;W.terrain();cat='树木';mode('edit')},
  field(){mark();S.openField=!S.openField;W.terrain();editor()},

  season(i){
    mark()
    const [weather,light,warm,flakes,color,snow]=[
      [0,1,42,210,'#74ab72',0],[0,1.18,174,0,'#218456',0],
      [1,1.22,18,160,'#d36b2a',.04],[2,1,32,430,'#096044',.87]
    ][i]
    Object.assign(S,{season:+i,weather,light,warm,flakes})
    for(const o of S.objects)if(['松树','圣诞树'].includes(o.kind))Object.assign(o,{color,snow})
    load(S)
  },
  weather: (i) => {
    mark()
    S.weather = +i
    S.flakes = [30, 180, 430, 210, 1150, 90][i]
    S.wind = +i === 4 ? 2 : 0
    W.weather()
    editor()
  },
  shine: (i) => {
    mark()
    selected.rainbow = +i === 2
    selected.sync = +i === 1
    props()
  },
  finish: (i) => {
    mark()
    selected.finish = +i
    W.create(selected)
    props()
  },
  copy() {
    mark()
    let b = copy(selected, selected.parent)
    if (b.parent) b.x += 0.14
    W.create(b)
    physics?.rebuildBalls()
    choose(b)
  },
  delete() {
    mark()
    drop(selected)
    load(S)
  },
})
const halo = ring(W.interior, gold, 0.5, 0.01, 0.025)
halo.visible = false
function isAbove(a, o) {
  let count = 0
  while (a?.stack && count++ < S.objects.length) {
    if (a.stack === o.id) return true
    a = S.objects.find((b) => b.id === a.stack)
  }
  return false
}
function stackTarget(e, o) {
  let best,
    d = Infinity
  for (let a of S.objects) {
    if (
      a === o ||
      isAbove(a, o) ||
      a.kind !== '雪球' ||
      a.s < o.s * 0.85 ||
      a.stack === o.id ||
      S.objects.some((c) => c !== o && c.stack === a.id)
    )
      continue
    let p = objects.get(a.id).position.clone()
    p.y += a.s * 0.68
    p.project(cam)
    let dis = Math.hypot(
      ((p.x + 1) * innerWidth) / 2 - e.clientX,
      ((1 - p.y) * innerHeight) / 2 - e.clientY,
    )
    if (dis < d && dis < Math.max(50, a.s * 160)) {
      best = a
      d = dis
    }
  }
  return best
}
function paint(e) {
  let p = W.point(e)
  if (Math.hypot(p.x, p.z) > (S.openField?4.09:2.64) || drag.prev?.distanceTo(p) < brush * 0.22) return
  drag.prev = p
  S.strokes.push([
    p.x,
    p.z,
    brush,
    { 堆雪: 0.094, 挖雪: -0.089, 道路: -0.031, 雪坡: 0.095 + 0.04 * p.z }[tool],
  ])
  if (S.strokes.length > 520) S.strokes.shift()
  W.terrain()
  S.objects.forEach(W.position)
}
function down(e) {
  yawSpeed=0
  if (v.mode === 'gift') return gift?.down(e)
  contacts.set(e.pointerId, e)
  v.spin = false
  $('[data-a=spin] span')?.classList.remove('on')
  if (contacts.size > 1) {
    pinch = dist()
    drag = null
    halo.visible = false
    return
  }
  let { o, h } = W.hit(e),
    edit = v.mode === 'edit',
    roll =
      edit &&
      tool === '滚雪球' &&
      o?.kind === '雪球' &&
      !o.y &&
      !S.objects.some((a) => a.stack === o.id),
    stack = edit && tool === '堆叠' && o?.kind === '雪球'
  drag = {
    e,
    o,
    h,
    roll,
    stack,
    yaw: v.yaw,
    pitch: v.pitch,
    paint: cat === '地形' && edit && Math.hypot(W.point(e).x, W.point(e).z) < (S.openField?4.09:2.64),
    path: edit && tool === '画灯串' && o?.kind.includes('树'),
  }
  if (edit && (o || drag.paint)) {
    mark()
    if (drag.paint) paint(e)
    if (drag.path) drawPath = []
    if (!roll) physics?.reset()
  }
}
function dist() {
  let [a, b] = contacts.values()
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}
function move(e) {
  if (v.mode === 'gift') return gift.move(e)
  if (!contacts.has(e.pointerId)) return
  contacts.set(e.pointerId, e)
  if (contacts.size > 1) {
    let d = dist()
    v.zoom = T.MathUtils.clamp((v.zoom * d) / Math.max(1, pinch), 0.65, 2.6)
    pinch = d
    return
  }
  if (!drag) return
  let D = drag,
    { o } = D,
    dx = e.clientX - D.e.clientX,
    dy = e.clientY - D.e.clientY
  if (Math.hypot(dx, dy) < 4 && !D.moved) return
  D.moved = true
  if (D.paint) return paint(e)
  if (D.path) {
    let g = objects.get(o.id),
      h = W.cast(e, [g])[0]
    if (h) {
      let p = g.worldToLocal(h.point)
      if (!D.last || p.distanceTo(D.last) > 0.08) {
        D.last = p
        drawPath.push(p.toArray())
        let dot = glow(g, p.x, p.y, p.z, 0.43)
        dot.name = 'temp'
      }
    }
    return
  }
  if (!o || v.mode !== 'edit') {
    let target=D.yaw-dx*.008
    yawSpeed=T.MathUtils.clamp(.46*yawSpeed+.54*(target-v.yaw)*1000/Math.max(10,e.timeStamp-(D.now??D.e.timeStamp)),-3,3)
    D.now=e.timeStamp
    v.yaw=target
    v.pitch = T.MathUtils.clamp(D.pitch + dy * 0.007, -0.13, 1.32)
    return
  }
  if (D.roll) {
    D.to = ground(W.point(e, o.s), 2.55 - o.s)
    return
  }
  if (o.parent) {
    let g = objects.get(o.parent),
      h = W.cast(e, [g]).find((i) => !objects.get(o.id).getObjectById(i.object.id))
    if (h) {
      let p = g.worldToLocal(h.point)
      o.x = p.x
      o.y = p.y
      o.z = p.z
      W.position(o)
    }
    return
  }
  if (D.stack) {
    let a = stackTarget(e, o),
      g = objects.get(o.id)
    D.target = a
    halo.visible = !!a
    if (a) {
      let p = objects.get(a.id).position
      g.position.set(p.x, p.y + a.s + o.s * 0.94, p.z)
      halo.position.set(p.x, p.y + a.s, p.z)
      halo.scale.setScalar(o.s * 1.5)
    } else {
      let p = new T.Vector3(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
        D.h.point.clone().project(cam).z,
      ).unproject(cam)
      g.position.copy(p)
    }
    return
  }
  let { x, z } = ground(
    W.point(e, o.y + (o.kind === '雪球' ? o.s : 0)),
    2.51 - Math.min(0.56, o.s * 0.34),
  )
  if (o.stack) {
    o.stack = null
    o.y = 0
  }
  moveGroup(o, x, z)
}
function up(e) {
  if (v.mode === 'gift') return gift.up(e)
  contacts.delete(e.pointerId)
  if (!drag) return
  let D = drag,
    { o } = D
  if(e.timeStamp-(D.now||0)>90)yawSpeed=0
  drag = null
  halo.visible = false
  if (v.mode === 'edit') {
    if (D.path) {
      W.create(o)
      if (drawPath.length > 1)
        addItem('自绘灯串', null, { parent: o.id, x: 0, z: 0, path: drawPath, color: '#ffa73d' })
      return
    }
    if (D.stack && D.moved) {
      let a = D.target
      if (a) {
        o.y = a.y + a.s * 1.886
        o.stack = a.id
        moveGroup(o, a.x, a.z)
        A.note()
        toast('叠好了！试试给它加上五官')
      } else {
        let p = ground(W.point(e))
        o.stack = null
        o.y = 0
        moveGroup(o, p.x, p.z)
      }
    }
    if (!D.roll) physics?.rebuildBalls()
    if (!D.paint && !D.roll && !D.stack) choose(o)
    return
  }
  if (!ui.children.length) {
    mode('preview')
    return
  }
  if (D.moved) return
  if (o) {
    let g = objects.get(o.id)
    if (o.kind === '礼物') {
      pack.color = o.color || '#ae142c'
      pack.ribbon = o.ribbon || '#ffd387'
      handlers.gift()
    } else if (o.kind === '雪人') {
      gsap.to(g.rotation, { z: 0.2, repeat: 3, yoyo: true, duration: 0.23 })
      A.note(660)
      task('wave')
    } else if (o.kind.includes('屋')) {
      o.lit = o.lit === false
      W.create(o)
    } else if (o.kind === '列车') o.running = !o.running
    else if (o.kind === '冰湖') {
      o.crack = !o.crack
      W.create(o)
    } else if (o.kind === '圣诞树') {
      let a = { p: 0 }
      gsap.to(a, { p: 1.5, duration: 1.7, onUpdate: () => (o.power = a.p) })
      A.note(990)
      task('tree')
    }
  } else if (W.cast(e, [W.shell]).some((i) => i.point.y < 0)) {
    handlers.spin()

  }
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  down(e)
}
canvas.onpointermove = move
canvas.onpointerup = canvas.onpointercancel = up
canvas.onwheel = (e) => {
  e.preventDefault()
  v.zoom = T.MathUtils.clamp(v.zoom * Math.exp(-e.deltaY * 0.001), 0.62, 2.6)
}
canvas.ondblclick = () => {
  if (v.mode !== 'home') return
  let a = glow(W.scene, -5, 6, 0, 0.91, '#fff8ca', 1)
  gsap.to(a.position, { x: 6, y: 1, z: -2, duration: 1.1, onComplete: () => a.removeFromParent() })
  task('sky')
  A.note(1330)
}
let tileDrag
ui.addEventListener('pointerdown', (e) => {
  let b = e.target.closest('.tile')
  if (v.mode !== 'edit' || !b || cat === '容器') return
  tileDrag = { b, y: e.clientY, k: b.dataset.a.split(':')[1] }
})
document.addEventListener('pointermove', (e) => {
  if (tileDrag && tileDrag.y - e.clientY > 25) {
    let d = tileDrag
    if (!d.img) {
      d.img = d.b.querySelector('img').cloneNode()
      d.img.style.cssText = 'pointer-events:none;position:fixed;width:64px;z-index:8'
      document.body.append(d.img)
    }
    d.img.style.top = e.clientY - 32 + 'px'
    d.img.style.left = e.clientX - 32 + 'px'
  }
})
document.addEventListener('pointerup', (e) => {
  let d = tileDrag
  tileDrag = null
  if (d?.img) {
    d.img.remove()
    if (e.clientY < innerHeight * 0.79) addItem(d.k, e)
  }
})
document.addEventListener('pointercancel', () => {
  tileDrag?.img?.remove()
  tileDrag = null
})
tick = (dt, t) => {
  if (dt) {
    if (v.mode === 'gift') gift?.tick(dt, t)
    else {
      if(!drag&&!v.spin&&localStorage.winterMotion!=='off')v.yaw+=yawSpeed*dt
      if(!drag)yawSpeed*=Math.exp(-dt*4.45)
      physics?.simulate(dt,drag)
    }
  }
  A.bars()
}

// 本地作品库，标题作为存档键；导入仅接受场景数据
const db = new Promise((ok, no) => {
  let req = indexedDB.open('noel-studio', 1)
  req.onupgradeneeded = () => req.result.createObjectStore('worlds', { keyPath: 'title' })
  req.onsuccess = () => ok(req.result)
  req.onerror = no
})
async function records(action, arg) {
  let d = await db
  return new Promise((ok, no) => {
    let req = d.transaction('worlds', 'readwrite').objectStore('worlds')[action](arg)
    req.onsuccess = () => ok(req.result)
    req.onerror = no
  })
}
let saved = [],
  recording = false
export function download(blob, name) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
async function photo() {
  close()
  let old = renderer.getPixelRatio(),
    res = Math.min(4, Math.max(1, 2340 / Math.max(innerWidth, innerHeight)))
  W.resolution(res)
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  canvas.toBlob((b) => {
    if (b) download(b, S.title + '.png')
  })
  W.resolution(old)
  toast('已拍下这片雪景')
}
Object.assign(handlers, {
  photo,
  save() {
    modal(
      '收藏这个世界',
      `<input id="title" maxlength="36" value="${esc(S.title)}"><p class="muted">存放在当前浏览器中。同名保存会更新已有作品。</p>${btn('store', 'Save', '保存作品', 'primary')}`,
    )
  },
  async store() {
    let s = $('#title').value.trim()
    if (!s) return toast('给作品取个名字吧')
    S.title = s
    try {
      await records('put', S)
      close()
      toast('已保存 · ' + s)
      if (v.mode === 'edit') editor()
    } catch {
      toast('本地存储不可用，请导出 JSON')
    }
  },
  async library() {
    saved = await records('getAll')
    modal(
      '我的作品',
      btn('blank', null, '新建空白雪地', 'pill') +
        btn('resetScene', null, '新建星夜小镇', 'pill') +
        saved
          .map(
            (s, i) =>
              `<div class="row between"><b>${esc(s.title)}</b>${btn('load:' + i, null, '打开', 'pill')}</div>`,
          )
          .join('') +
        `<p class="muted">${saved.length ? '打开后可继续编辑' : '这里还没有作品，试试保存当前雪景。'}</p><div class="options">${btn('save', 'Save', '保存当前作品', '')}<label class="chip">导入 JSON<input hidden type="file" id="import" accept=".json"></label></div>`,
    )
    $('#import').onchange = async (e) => {
      try {
        let f = e.target.files[0]
        if (!f || f.size > 3000000) throw 1
        let s = JSON.parse(await f.text()),
          ids = new Set()
        if (
          !Array.isArray(s.objects) ||
          s.objects.length > 180 ||
          !vessels[s.type] ||
          !weatherNames[s.weather] ||
          s.strokes.length > 600 ||
          !s.strokes.every((p) => p.length === 4 && p.every(Number.isFinite) && p[2] > 0)
        )
          throw 1
        for (let o of s.objects) {
          if (
            ids.has(o.id) ||
            typeof o.id !== 'string' ||
            (o.parent && !ids.has(o.parent)) ||
            !['雪人', '自绘灯串', ...Object.values(categories).join(' ').split(' ')].includes(o.kind) ||
            ![o.x, o.y, o.z, o.s, o.rot].every(Number.isFinite) ||
            o.density > 12 ||
            o.path?.length > 1600 ||
            [o.color, o.bulb, o.ribbon].some((c) => c && !/^#[0-9a-f]{6}$/i.test(c))
          )
            throw 1
          ids.add(o.id)
        }
        if (
          (s.season!=null&&(!Number.isInteger(s.season)||s.season<0||s.season>3))||
          (s.openField!=null&&typeof s.openField!=='boolean')||
          !Number.isInteger(s.type) ||
          !Number.isInteger(s.base) ||
          s.base < 0 ||
          s.base > 3 ||
          !Number.isInteger(s.weather) ||
          ![s.wind, s.light, s.flakes, s.warm, s.size].every(Number.isFinite) ||
          s.flakes < 0 ||
          typeof s.title !== 'string' ||
          s.objects.some((a) => a.stack && !ids.has(a.stack))
        )
          throw 1
        for (let a of s.objects) {
          let i = 0
          while (a?.stack) {
            if (i++ > s.objects.length) throw 1
            a = s.objects.find((b) => b.id === a.stack)
          }
        }
        mark()
        load(s)
        mode('edit')
      } catch {
        toast('文件格式不正确')
      }
    }
  },
  blank() {
    mark()
    load({ ...structuredClone(initial), objects: [], openField:true,title: '空白雪地' })
    mode('edit')
  },
  resetScene() {
    mark()
    load(structuredClone(initial))
    mode('edit')
  },
  load(i) {
    mark()
    load(saved[i])
    mode('edit')
  },
  export() {
    modal('导出作品', options(['高清 PNG', '场景 JSON', '旋转短片 · 8 秒'], 'output'))
  },
  output(i) {
    if (i === '0') return photo()
    close()
    if (i === '1') return download(new Blob([snap()], { type: 'application/json' }), S.title + '.json')
    if (!window.MediaRecorder || recording) return toast('录制不可用或正在进行')
    recording = v.recording = true
    let rec = new MediaRecorder(canvas.captureStream(30)),
      data = []
    rec.ondataavailable = (e) => data.push(e.data)
    rec.onstop = () => {
      recording = v.recording = false
      download(
        new Blob(data, { type: rec.mimeType }),
        S.title + (rec.mimeType.includes('mp4') ? '.mp4' : '.webm'),
      )
    }
    rec.start()
    v.spin = false
    gsap.to(v, { yaw: v.yaw + PI * 2, duration: 8, ease: 'none', onComplete: () => rec.stop() })
    toast('正在录制一圈雪景…')
  },
  music() {
    modal(
      '冬日八音盒',
      `<div class="eq">${'<i></i>'.repeat(45)}</div>${options(A.tracks, 'track')}<div class="options">${btn('stop', 'Pause', '暂停', '')}${btn('sound', null, A.sound ? '关闭纸张音效' : '开启纸张音效', '')}</div>`,
    )
  },
  track: (i) => A.track(+i),
  stop: () => A.track(-1),
  sound() {
    A.toggle()
    handlers.music()
  },
})
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (layer.children.length) dismiss()
    else if (v.mode !== 'home') mode('home')
  }
  if (e.ctrlKey && v.mode === 'edit' && !layer.children.length) {
    if (e.key === 'z') handlers.undo()
    if (e.key === 'y') handlers.redo()
    if (e.key === 's') {
      e.preventDefault()
      handlers.save()
    }
  }
})

import { pack, prizes, papers, openGift } from './gift'
import {showroom,styles} from './presents'
let award, awarded
Object.assign(handlers, {
  gift(){
    mode('gift')
    v.shopping=true
    ui.innerHTML=`<div class="gradient"></div><div class="bar row">${btn('home','ArrowLeft','返回','pill')}${btn('custom','Settings2','自选包装','pill')}</div>
    <div class="gtitle stack"><h2>挑一份礼物</h2></div>
    <div class="gfoot"><p>拖动旋转 · 点礼盒拆开</p><div class="pick-list">${styles.map(([name],i)=>btn('unbox:'+i,null,name,'chip')).join('')}</div></div>`
    gift=showroom(i=>{
      const [,color,ribbon,shape,prize]=styles[i]
      Object.assign(pack,{color,ribbon,shape,prize,variant:i,pattern:i%3,paper:[0,2,0,1,2,0][i]})
      handlers.unwrap()
    })
  },
  unbox(i){gift.pick(+i)},
  unwrap(){
    mode('gift')
    v.shopping=false
    awarded = false
    ui.innerHTML = `<div class="gradient"></div><div class="bar row">${btn('home', 'ArrowLeft', '返回', 'pill')}<div class="tools">${btn('hand', 'Hand', '', 'circle', '手势控制')}${btn('custom', 'Settings2', '定制包装', 'pill')}</div></div><div class="gtitle stack"><h2>${styles[pack.variant]?.[0]||"亲手包装"}</h2></div><div class="gfoot"><p id="status">拉开蝴蝶结，或直接按住纸面拖动撕开</p><div class="row" id="rewards">${btn('turn', 'Orbit', '旋转礼盒', 'pill')}${btn('gift', 'RotateCcw', '重选礼物', 'pill')}</div></div>`
    gift = openGift(
      (s) => ($('#status').textContent = s),
      (k) => {
        award = k
        $('#status').textContent = pack.msg + (pack.name ? ' · ' + pack.name : '')
        $('#rewards').innerHTML =
          btn('claim', 'Gift', '收下' + k, 'primary') + btn('cardGift', 'Star', '揭晓卡牌', 'pill')
        earned(true)
      },
    )
  },
  turn() {
    let b = $('[data-a=turn]'),
      on = gift.turn()
    b.classList.toggle('on', on)
    b.innerHTML = ic('Orbit') + (on ? '继续拆礼物' : '旋转礼盒')
  },
  claim() {
    if (!award) return
    mode('edit')
    cat = '装饰'
    editor()
    let o = addItem(award, null, {
      s: award === '列车' ? 1 : 0.66,
      x: award === '列车' ? 0 : 1.35,
      z: award === '列车' ? 0 : 1.55,
    })
    toast('已加入世界 · ' + o.kind)
  },
  cardGift() {
    detail(awarded, true)
  },
  custom() {
    modal(
      '包装工作台',
      `<form class="stack" id="custom">${[
        ['纸张', 'paper', papers],
        ['图案', 'pattern', ['雪花', '星芒', '圆点']],
        ['蝴蝶结', 'bow', ['单层', '双层']],
        ['藏入', 'prize', prizes],
      ]
        .map(
          ([l, k, a]) =>
            `<label class="range">${l}<select name="${k}">${a.map((s, i) => `<option value="${i}" ${i === pack[k] ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`,
        )
        .join('')}
<label class="range">纸张颜色<input type="color" name="color" value="${pack.color}"></label><label class="range">丝带颜色<input type="color" name="ribbon" value="${pack.ribbon}"></label>
${range('礼盒宽度', 'shape', 0.74, 1.23, pack.shape).replace('data-k', 'name')}${range('丝带宽度', 'width', 0.14, 0.55, pack.width).replace('data-k', 'name')}
<input name="msg" placeholder="手写祝福" maxlength="48" value="${esc(pack.msg)}"><input name="name" maxlength="16" placeholder="署名" value="${esc(pack.name)}"><button class="primary">包好礼物</button></form>`,
    )
    $('#custom').onsubmit = (e) => {
      e.preventDefault()
      for (let [k, val] of new FormData(e.target)) pack[k] = typeof pack[k] === 'number' ? +val : val
      pack.variant=undefined;handlers.unwrap()
    }
  },
})

// 卡面图集仅含插画，文字、编号、稀有度与获得时间独立储存
const deck = [
  ['圣诞老人的来信', '复古圣诞档案', 'N', '版画', '邮筒', 22, '知更鸟把一封迟到的信塞进了窗缝。'],
  ['圣夜天使', '琉璃圣诞颂歌', 'SSR', '彩窗', '星星', 6, '午夜最后一声钟响，彩窗照亮了归途。'],
  ['瓶中雪国', '瓶中冬日秘境', 'UR', '水晶', '木屋', 3, '瓶口凝住的时间，正好够下一场雪。'],
  ['月下白鹿', '极夜星辰', 'SR', '星轨', '麋鹿', 11, '跟着月光下的蹄印，去看极光。'],
  ['红宝石冬青', '冬日珠宝匣', 'R', '珐琅', '金属球', 15, '冬青结出了不会融化的红宝石。'],
  ['糖霜小屋', '姜饼糖果镇', 'N', '糖霜', '姜饼屋', 20, '空气里有肉桂的香气，门把手是颗糖。'],
  ['折纸驯鹿', '雪境纸雕', 'R', '纸雕', '松树', 14, '一页书折成了山谷，驯鹿在纸间穿行。'],
  ['冰雪女王', '午夜圣诞传说', '隐藏', '银箔', '冰晶', 1, '她曾把一个孤单的冬夜变成满天繁星。'],
  ['冰封玫瑰', '冰晶幻色', 'SR', '棱镜', '冰晶', 5, '玫瑰在最冷的夜里悄悄开放。'],
  ['时间列车', '发条奇迹', 'SSR', '黄铜', '列车', 3, '车票上写着下一站，童年的圣诞夜。'],
]
for(const row of deck)row[5]=+(row[5]*.6).toFixed(2)
editions.forEach((name,i)=>deck.push([name,'四季邮票',i%5?'R':'SR','套色木刻',['星星','木屋','雪人','礼物'][i%4],2,'第 '+(i+1)+' 枚山谷邮戳，寄给看见这片风景的人。']))
let book = JSON.parse(localStorage.noelBook || '{"tasks":[],"owned":{},"likes":[],"tickets":2}'),
  filter = '全部',
  current = 0,
  reduce = false
const persist = () => (localStorage.noelBook = JSON.stringify(book))
function earned(auto = false) {
  let r = Math.random() * 100,
    i = deck.findIndex((d) => (r -= d[5]) < 0)
  if (i < 0) i = 0
  book.owned[i] ??= new Date().toLocaleDateString()
  persist()
  if (auto) awarded = i
  else detail(i, true)
}
task = (k) => {
  if (book.tasks.includes(k)) return
  book.tasks.push(k)
  book.tickets++
  persist()
  toast('发现彩蛋 · 获得一次免费抽卡')
}

function art(i) {
  return '<div class="art"><img style="width:100%;height:100%;inset:0" src="'+printCard(i,deck[i][0])+'"></div>' 
}
const ranks = ['全部', '已获得', '未获得', '喜欢', 'N', 'R', 'SR', 'SSR', 'UR', '隐藏']
function dismiss(){
  close()
  if(document.body.dataset.page==='album') album()
}
function collectionPage(title,body){
  close()
  markScene('album')
  if (v.mode==='gift') {gift?.dispose();gift=null}
  v.mode='album'
  ui.replaceChildren()
  layer.innerHTML=`<section class="wr-collection stack"><h2>${title}</h2>${body}</section>`
}
handlers.ten=()=>{
  const today=new Date().toLocaleDateString()
  if(book.lastPack===today)return toast('今天的十连已领取，明天再来。')
  const ids=[]
  for(let k=0;k<10;k++){
    const choices=deck.map((d,i)=>i).filter(i=>!ids.includes(i)&&(k!==9||['SSR','UR','隐藏'].includes(deck[i][2])))
    const fresh=choices.filter(i=>!book.owned[i])
    const pool=fresh.length?fresh:choices
    const id=pool[Math.floor(Math.random()*pool.length)]
    ids.push(id);book.owned[id]??=today
  }
  book.lastPack=today;book.mail=ids;persist()
  handlers.mail()
}
handlers.mail=()=>{
  collectionPage('北境来邮 · 今日十枚',`<div class="mailpack">${book.mail.map((i,j)=>`<button data-a="detail:${i}" style="--delay:${j*42}ms">${art(i)}${deck[i][0]}</button>`).join('')}</div>${btn('album',null,'收进邮册','primary')}`,850)
  A.note(740)
}
window.addEventListener('storage',e=>{
  if(e.key==='noelBook'&&e.newValue){
    book=JSON.parse(e.newValue)
    if(v.mode==='album'&&document.querySelector('.wr-collection'))album()
  }
})
function album() {
  collectionPage(
    '冬日邮票收藏馆',
    `<div class="row between wrap"><p>图鉴 · ${Object.keys(book.owned).length} / 30　星券 · ${book.tickets}${book.batches?'　已发货 '+book.batches+' 批':''}</p><div class="options">${btn('mission', null, '任务与概率', '')}${book.lastPack===new Date().toLocaleDateString()?btn('mail',null,'今日来邮',''):btn('ten',null,'每日免费十连','')}${btn('drawcard', 'Star', '抽一张', 'primary')}</div></div>
<div class="row wrap"><select id="filter">${[...ranks, ...new Set(deck.flatMap((d) => [d[1], d[3]]))].map((s) => `<option ${s === filter ? 'selected' : ''}>${s}</option>`).join('')}</select>${btn('reduced', null, reduce ? '恢复动效' : '减少动态', 'chip')}</div><div class="gallery">${
      deck
        .map((d, i) => {
          let got = !!book.owned[i]
          if (
            ![
              '全部',
              got ? '已获得' : '未获得',
              book.likes.includes(i) ? '喜欢' : '',
              d[1],
              d[2],
              d[3],
            ].includes(filter)
          )
            return ''
          return `<button data-a="detail:${i}">${got ? art(i) : `<div class="art locked"><img src="${printCard(i,d[0])}" style="width:100%;height:100%;inset:0;opacity:.63;filter:saturate(.68)">${ic('Lock')}</div>`}<span>${d[0]}　<span class="rarity">${d[2]}</span></span></button>`
        })
        .join('') || '<p>暂无卡牌</p>'
    }</div>`,
    980,
  )
  $('#filter').onchange = (e) => {
    filter = e.target.value
    album()
  }
}
function detail(i, fresh = false) {
  i = +i
  if (!book.owned[i]) return handlers.mission()
  current = i
  let d = deck[i],
    flip = false
  modal(
    (fresh ? '新揭晓 · ' : '') + d[0],
    `<div class="row center">${d[1]} · ${d[3]} <span class="rarity">${d[2]}</span></div>
<div class="card-stage ${reduce ? 'reduce' : ''}"><div class="card3" style="--shine:${d[2] === 'N' ? 0.08 : d[2] === 'R' ? 0.26 : 0.71}">${art(i)}<div class="back"><h3>№ ${i + 1} · ${d[0]}</h3><p>${d[6]}</p>${book.owned[i]}</div></div></div>
<div class="options center">${btn('album', null, '图鉴', '')}${btn('like', 'Heart', book.likes.includes(i) ? '已喜欢' : '喜欢', '')}${btn('flip', null, '翻面', '')}${btn('print', 'Download', '导出', '')}${btn('place', null, '放入' + d[4], 'primary')}</div>`,
  )
  let c = $('.card3'),
    s = $('.card-stage')
  handlers.flip = c.onclick = () => {
    flip = !flip
    c.style.transform = `rotateY(${flip ? 180 : 360}deg)`
  }
  s.onpointermove = (e) => {
    if (reduce) return
    let r = s.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5
    c.style.transform = `rotateX(${-y * 27}deg) rotateY(${x * 39 + (flip ? 180 : 0)}deg)`
    c.style.setProperty('--mx', 50 + x * 96 + '%')
    c.style.setProperty('--px', x * 7 + 'px')
    c.style.setProperty('--py', y * 7 + 'px')
    c.style.setProperty('--angle', 120 + y * 53 + 'deg')
  }
  s.onpointerleave = () => (c.style.transform = `rotateY(${flip ? 180 : 0}deg)`)
  if (fresh && !reduce) {
    A.note(645)
    if (['UR', '隐藏', 'SSR'].includes(d[2]))
      gsap.from(s, { scale: 0.42, rotationZ: 11, ease: 'back.out', duration: 1.2 })
  }
}
const parkNames =
  '幸运转盘 经典抽卡 吹蜡烛 心愿卡 接礼物 记忆翻牌 麋鹿冒头 驯鹿赛跑 圣诞钟琴 答案之书 趣味测试 元素实验室 星尘空间 刮刮乐'.split(
    ' ',
  )
const parkIds =
  'wheel gacha candle message catch memory whack race bells answer quiz lab space scratch'.split(' ')
Object.assign(handlers, {
  album,
  detail,
  reduced() {
    reduce = !reduce
    album()
  },
  mission() {
    modal(
      '星券与概率',
      `<p>配色室每完成 5 单送 2 张星券。探索 3 种或 7 种树形还会解锁额外星券。下列任务首次完成各赠一张星券。每拆开一个 3D 礼物也会获得一张卡牌。</p>${Object.entries({
        wave: '和雪人打个招呼',
        tree: '点亮圣诞树',
        sky: '在天空寻找流星',
        snow: '制作雪球',
        case: '完成一幅画像',
        tarot: '抽取冬日指引',
      })
        .map(([k, s]) => `<div>${book.tasks.includes(k) ? '✓' : '◇'}　${s}</div>`)
        .join(
          '',
        )}<p class="muted">每日十连优先补齐未收录的邮票，最后一枚为 SSR 或更高。单抽使用免费星券，重复卡保留首次日期。单抽概率如下。<br>${deck.map((d) => d[0] + ' ' + Number(d[5].toFixed(2)) + '%').join('　')}</p>${btn('album', null, '返回图鉴', 'pill')}`,
    )
  },

  like() {
    let l = book.likes
    if (l.includes(current)) l.splice(l.indexOf(current), 1)
    else l.push(current)
    persist()
    detail(current)
  },
  place() {
    let k = deck[current][4]
    mode('edit')
    addItem(k, null, k === '列车' ? { x: 0, z: 0 } : { x: 1.34, z: 1.45, s: 0.68 })
    if (current === 3) handlers.weather('3')
  },
  print() {
    let c = document.createElement('canvas')
    c.width = 1024
    c.height = 1536
    let ctx = c.getContext('2d')
    ctx.drawImage($('.card3 .art img'), ...[0,0,640,960], 0, 0, 1024, 1536)
    ctx.fillStyle = '#05172add'
    ctx.fillRect(0, 1384, 1024, 152)
    ctx.font = '46px SimSun'
    ctx.fillStyle = '#ffe0a2'
    ctx.textAlign = 'center'
    ctx.fillText(deck[current][0] + '   ·   ' + deck[current][2] + '   № ' + (current + 1), 512, 1478)
    c.toBlob((b) => download(b, deck[current][0] + '.png'))
  },
  park() {
    modal(
      '圣诞游园会',
      `<div class="options">${btn('gift', 'Gift', '手撕礼盒', 'primary')}${btn('tarot', 'Star', '冬日塔罗', '')}${btn('game', null, '你画我猜', '')}${btn('classic', null, '原版圣诞树', '')}</div><div class="poster">${parkNames.map((s, i) => `<button data-a="classic:${i}"><b>${String(i + 1).padStart(2, '0')}</b>${s}</button>`).join('')}</div>`,
      690,
    )
  },
  classic(i) {
    modal(parkNames[i] || '互动圣诞树', '<iframe class="gameframe" title="原版圣诞树"></iframe>', 1100)
    let f = $('iframe')
    f.src = './classic.html'
    if (i) {
      let timer = setInterval(() => {
        if (!f.isConnected) return clearInterval(timer)
        let doc = f.contentDocument
        let b = doc?.querySelector('[data-act="' + parkIds[i] + '"]')
        if (b && doc.readyState !== 'loading') {
          clearInterval(timer)
          b.click()
        }
      }, 120)
    }
  },
  tarot() {
    modal(
      '冬日塔罗 · 默念一个问题',
      `<div class="gallery" style="grid-template-columns:repeat(3,1fr)">${[1, 2, 3].map((i) => `<button data-a="oracle"><div class="art locked">${ic('Star')}</div>${['昨日', '此刻', '明天'][i - 1]}</button>`).join('')}</div>`,
    )
  },
  oracle() {
    let i = Math.floor(Math.random() * 10)
    task('tarot')
    modal(
      '冬日指引 · ' + deck[i][0],
      `<div class="card-stage">${art(i)}</div><p class="center">${deck[i][6]}<br>${['今天，给想念的人写一封信。', '走一条平时没走过的路。', '留十分钟给安静的自己。', '相信好奇心指向的方向。', '珍惜被你忽略的小事。', '为自己做一份热甜点。', '从一件小事重新开始。', '试着分享你的心事。', '不必等到春天才出发。', '做一次童年最爱的游戏。'][i]}</p>${btn('park', null, '回游园会', 'pill')}`,
    )
  },
})

handlers.game = () => location.assign('?scene=game')
if (location.search.includes('room=')) handlers.game()
handlers.hand = async () => {
  if (location.protocol === 'file:') return toast('手势识别请用 start.cmd 启动完整版')
  if (hand) {
    hand()
    hand = null
    return toast('手势已关闭')
  }
  modal(
    '手势控制',
    `<p>请在光线充足的地方正对镜头，露出整个手掌。</p><ol style='line-height:1.9'><li>伸出食指移动，让金色圆环对准物体或纸边。</li><li>拇指和食指捏住一瞬，圆环变实心后移动手腕，拖动物体或拉开包装纸。</li><li>分开两指放手。两手各捏住一侧，向外拉可撕纸。</li></ol><p>画面仅在本机处理。点右下角「关闭手势」停止摄像头。</p>${btn('camera', null, '允许摄像头并启动', 'primary')}`,
  )
}
handlers.camera = async () => {
  close()
  try {
    let { hands } = await import('./hands')
    hand = await hands(down, move, up, () => {
      hand?.()
      hand = null
    })
    toast('手势已开启 · 右下角可关闭')
  } catch (e) {
    toast('无法启用摄像头，请检查权限并使用 localhost 或 HTTPS')
  }
}

// 信封关闭或未完成手势时不消耗星券。
handlers.drawcard = () => {
  if (!book.tickets) return handlers.mission()
  modal(
    '一封来自北方的信',
    `<div class="envelope"><div class="flap"></div><button class="seal" aria-label="拉开火漆">${ic('Snowflake')}</button></div><p class="center">按住火漆向上拉，揭开卡牌</p>${btn('skip', null, '消耗 1 张星券 · 跳过动画', 'pill')}`,
  )
  let stamp = $('.seal'),
    flap = $('.flap'),
    y,
    done = false
  let reveal = (handlers.skip = () => {
    if (done || !book.tickets || !stamp.isConnected) return
    done = true
    book.tickets--
    earned()
  })
  stamp.onpointerdown = (e) => {
    stamp.setPointerCapture(e.pointerId)
    y = e.clientY
  }
  stamp.onpointermove = (e) => {
    if (y == null || done) return
    let f = T.MathUtils.clamp((y - e.clientY) / 78, 0, 1)
    flap.style.transform = 'rotateX(' + f * 134 + 'deg)'
    stamp.style.transform = 'translateY(' + -78 * f + 'px) rotate(' + -20 * f + 'deg)'
    if (f === 1) {
      A.rustle(1.4, 0.83, 0.23)
      reveal()
    }
  }
  stamp.onpointerup = stamp.onpointercancel = () => {
    y = null
    flap.style.transform = stamp.style.transform = ''
  }
  stamp.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') reveal()
  }
}

// 浏览器直达与顶部导航使用同一入口，避免始终渲染水晶球首页。
export function showPage(page) {
  addEventListener('workshop',e=>e.detail==='gift'?handlers.gift():mode('home'))
  const studio=new URLSearchParams(location.search).get('studio')
  if(page==='globe'&&studio==='snow'){
    W.rebuild({...structuredClone(initial),title:'冬夜初雪',weather:2,objects:initial.objects.filter(o=>['木屋','松树'].includes(o.kind)&&o.z<0).map(o=>({...o,z:Math.min(o.z,-1.16)}))})
    mode('edit')
    addItem('雪球')
    return
  }
  if(page==='globe'&&studio==='bottle'){switchVessel(1);cat='容器';mode('edit');return}
  if (page==='gift') handlers.gift()
  else if (page==='album') album()
  else home()
}
