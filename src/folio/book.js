import * as T from 'three'
import {
  stage,
  cloth,
  clamp,
  random,
  points,
  PI,
  V,
  sunlight,
  stamp,
  tip,
  button as B,
  icon,
  reduce,
  clean,
} from '../studio.js'
import {
  group,
  mesh,
  mat,
  cube,
  cyl,
  ball,
  line,
  gold,
  glow,
  star,
  texture,
  parcel,
  timber,
  batch,
  snowman,
  shade,
} from '../models.js'
import { rustle, note } from '../audio.js'
import { base, wintry } from './paper.js'
import { valley } from './railway.js'
import { polar, harbour, puzzle, mechanism, fair } from './toys.js'
import './book.css'
import { frost } from './frost.js'
const chapters = [
  ['雪夜来信', '点亮小屋的窗，轻触星星放飞雪橇。', wintry],
  ['极光湖畔', '把一句祝福写进冬夜，看看湖面的回声。', polar],
  ['穿过冬天的列车', '沿铁轨走一趟，给山谷添上颜色。', valley],
  ['云端游乐园', '跟随小车，在纸片摩天轮旁兜一圈。', fair],
  ['海底来信', '打开布置后横拖移船，点灯塔调光。', harbour],
  ['星星的音乐盒', '按琴键改写旋律，铜珠落下时会敲响琴板。', mechanism],
  ['礼物配色室', '点击方块旋转，让朝向你的三面符合订单。', puzzle],
]
function decor(scene, desk) {
  const s = group(desk)
  for (let j = 0; j < 15; j++) {
    cube(s, '#213541', 0, -0.534, j * 2.17 - 14, 47, 0.105, 2.159, 0.017)
    const plank = texture(1024, 96, (ctx, w, h) => {
      ctx.fillStyle = ['#152b39', '#182c38', '#1c3140'][j % 3]
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 288; i++) {
        const v = Math.random() * h
        ctx.strokeStyle = i % 2 ? '#251a121f' : '#c2854e0d'
        ctx.beginPath()
        for (let x = 0; x < w; x += 6)
          ctx.lineTo(x, v + Math.sin(x * 0.021 + v) * 1.58 + Math.random() * 0.93)
        ctx.stroke()
      }
    })
    const a = mesh(
      s,
      new T.PlaneGeometry(47, 2.149),
      mat('#ffffff', { map: plank }),
      0,
      -0.475,
      j * 2.17 - 14,
    )
    a.rotation.x = -PI / 2
  }
  const flame = []
  const shadow = shade(s, 0, 0.23, 9.3, -0.469)
  shadow.scale.y = 0.68
  for (const [x, z, w] of [
    [6.96, 1.23, 1.69],
    [-7.46, 1.43, 1.75],
    [-7.06, -2.6, 1.31],
    [-6.54, -1.61, 1.21],
    [7.23, -3, 1.38],
  ])
    shade(s, x, z, w, -0.469)
  for (const [x, z, h] of [
    [-7.06, -2.6, 2.61],
    [-6.54, -1.61, 1.28],
    [7.23, -3, 1.62],
  ]) {
    const candle = group(s, x, -0.47, z)
    cyl(candle, gold, 0, 0.083, 0, 0.61, 0.67, 0.165)
    cyl(candle, '#ffe8ab', 0, h / 2, 0, 0.389, 0.402, h)
    for (let i = 0; i < 7; i++)
      ball(
        candle,
        '#ffebbc',
        Math.cos(i) * 0.367,
        h - 0.149,
        Math.sin(i) * 0.367,
        0.056,
        0.16 + 0.16 * Math.sin(i),
        0.066,
      )
    cyl(candle, '#292124', 0, h, 0, 0.016, 0.018, 0.18)
    const f = group(candle, 0, h + 0.224, 0)
    ball(f, new T.MeshBasicMaterial({ color: '#ffec93' }), 0, 0, 0, 0.091, 0.242, 0.096)
    const l = new T.PointLight('#ff9e42', 9, 6.62)
    f.add(l)
    glow(f, 0, 0, 0, 2.91, '#ff8c24', 0.71)
    flame.push({ f, candle })
  }
  const cup = group(s, 6.96, -0.47, 1.23)
  cyl(cup, '#893126', 0, 0.599, 0, 0.819, 0.59, 1.19, 42)
  cyl(cup, '#f4d7ac', 0, 1.19, 0, 0.82, 0.82, 0.07)
  cyl(cup, '#5e3020', 0, 1.237, 0, 0.742, 0.746, 0.035)
  line(
    cup,
    '#a1422a',
    [
      [0.71, 0.198, 0],
      [1.21, 0.39, 0],
      [1.25, 0.98, 0],
      [0.748, 1.08, 0],
    ],
    0.116,
  )
  for (let i = 0; i < 4; i++)
    cube(
      cup,
      '#fff2db',
      0.37 * Math.sin(i * 2),
      1.317,
      0.417 * Math.cos(i * 2),
      0.297,
      0.19,
      0.281,
      0.053,
    ).rotation.y = i
  const rand = random(557)
  for (const k of [-1, 1]) {
    const branch = group(s, k * 7.6, -0.37, 3.62)
    branch.rotation.y = k * 1.22
    line(
      branch,
      timber,
      [
        [-2, 0, 0],
        [0, 0, 0.146],
        [2, 0, 0.056],
      ],
      0.046,
    )
    for (let i = 0; i < 80; i++) {
      const x = rand() * 4 - 2,
        z = rand() - 0.5
      const twig = cyl(
        branch,
        i % 2 ? '#175648' : '#417861',
        x,
        0.053 + rand() * 0.121,
        z,
        0.012,
        0.074,
        0.87,
        5,
      )
      twig.rotation.set(Math.sign(z) * 1.52, 0, k * 0.6, 'ZXY')
      if (i % 6 === 0) ball(branch, '#a31f23', x, 0.176, z, 0.1)
    }
    batch(branch)
  }
  const present = group(s, -7.46, -0.45, 1.43)
  parcel(present, '#873637', gold, 1.59)
  return { flame, present, cup }
}
export async function mount(progress) {
  const { scene, canvas, cam, play, hit, renderer, level } = stage(),
    hud = document.querySelector('#controls')
  const root = group(scene),
    desk = group(scene),
    turn = base(root),
    items = decor(scene, desk)
  scene.background = new T.Color('#0a1a2d')
  scene.fog = new T.FogExp2('#112437', 0.017)
  scene.environmentIntensity = 0.28
  const sky = new T.HemisphereLight('#b9daff', '#e1ac79', 1.14)
  scene.add(sky)
  const key = sunlight(scene, '#ffe2c1', -7, 11, 4, 1.77, 9)
  const rim = new T.DirectionalLight('#94c8ff', 1.43)
  rim.position.set(5, 4, -5)
  scene.add(rim)
  const glowLight = new T.PointLight('#ffc575', 15, 8.6)
  glowLight.position.set(1.12, 3.11, 2.15)
  scene.add(glowLight)
  const snow = points(scene, [150, 310, 610, 960][level], [21, 12, 12], '#fff7db', 0.053, 0.88)
  snow.position.y = 4
  const pos = snow.geometry.attributes.position
  const q = new URLSearchParams(location.search)
  let index = clamp(Math.floor(+q.get('chapter') || 1), 1, chapters.length) - 1
  let candleCount=0,chapter,
    targets = [],
    zoom = 1,
    angle = -0.18,
    height = 0.53,
    grab = null,
    time = 0,
    turning = false,
    f = 0,
    goal = 0,
    dir = 1,
    velocity = 0,
    switched = false,
    follow = false,
    enabled = true,
    hinges=[],spinSpeed=0,fold = 0,
    hover = null
  const click = (obj, fn) => {
    targets.push({ obj, fn })
  }
  const pageButton = (k, ic, label) => B(k, ic, label)
  const control = (k) => hud.querySelector('[data-do="' + k + '"]')
  const nextIndex = () => (index + dir + chapters.length) % chapters.length
  function change(i) {
    closeWindow?.()
    closeWindow = null
    chapter?.saveConfig?.()
    if (chapter) clean(chapter.root)
    key.intensity = [1.6, 0.31, 2.34, 2.08, 0.79, 0.96, 1.55][i]
    sky.intensity = [1.12, 0.47, 1.62, 1.85, 0.88, 0.82, 1.23][i]
    glowLight.intensity = [12, 1, 9, 8, 4, 7, 9][i]
    scene.background.set(['#0a1a2d', '#061b31', '#293140', '#305278', '#0c1e3b', '#161832', '#2b1e2f'][i])
    follow = false
    zoom = 1
    angle = -0.18
    height = 0.53
    index = i
    window.dispatchEvent(Object.assign(new CustomEvent('scorepause',{detail:i===5}),{chapter:i}))
    targets = []
    chapter = chapters[i][2](root)
    chapter.root.scale.y = 0.001
    if (i === 0) {
      const friend = group(chapter.root, -1.46, 0.091, 1.14)
      snowman(friend)
      friend.scale.setScalar(0.79)
      let snowKnocks=0
      click(friend, () => {
        if(++snowKnocks%3===0){friend.rotation.y+=.7;dispatchEvent(new CustomEvent('solstice',{detail:'雪人悄悄许了愿。今晚多下一点雪。'}));return}
        friend.rotation.y += 0.7
        note(659)
        tip('雪人转了个身。去瓶中世界可以亲手堆一个。')
      })
      click(chapter.top, () => fly())
      click(chapter.pine, () => fly())
      chapter.presents.forEach((a) => click(a, () => fly()))
      chapter.trees.forEach((a) =>
        click(a, () => {
          a.rotation.y += 0.36
          rustle(0.22)
        }),
      )
      for (const { object, lit, light } of chapter.lights)
        click(object, () => {
          light.visible = !light.visible
          lit.emissiveIntensity = light.visible ? 1.6 : 0
          lit.color.set(light.visible ? '#ffc267' : '#39454e')
          note(light.visible ? 613 : 332)
        })
    }
    if (i === 2) click(chapter.object, () => action('follow'))
    if(i===4){
      click(chapter.keel,()=>{note(659);chapter.edit('ship',chapter.config.ship>50?8:93);syncBottle()})
      let signals=0;click(chapter.tower,()=>{if(++signals%3===0){chapter.edit('ship',50);dispatchEvent(new CustomEvent('solstice',{detail:'远处回了三盏灯，小船靠岸了。'}))}note(830);chapter.edit('sun',chapter.config.sun>90?32:170);syncBottle()})
    }
    if (i === 4)
      click(chapter.root, () => {
        zoom = zoom > 1.12 ? 1 : 1.47
      })
    if (i === 5) {
      chapter.load()
      chapter.keys.forEach((k, n) => click(k, () => chapter.hit(n)))
    }
    if (i === 6) chapter.tiles.forEach(({ a }, n) => click(a, () => rotate(n)))
    for (const { candle, f } of items.flame)
      click(candle, () => {
        f.visible = !f.visible
        if(!f.visible&&++candleCount%3===0){
          if(index===0)fly()
          else [392,494,587,784].forEach((v,j)=>setTimeout(()=>note(v),j*137))
          tip('烛光暗号 · 你的愿望已经寄出')
        }
        rustle(0.26)
      })
    click(items.present, () => fly())
    click(items.cup, () => {
      angle = 0.46
      height = 0.88
      tip('杯里的可可还热着。')
    })
    let mid = [
      pageButton('sleigh', 'Star', '放飞雪橇'),
      '<input id="snowtext" placeholder="写一句祝福" maxlength="22" aria-label="祝福">' +
        pageButton('wish', 'Mail', '送出') +
        pageButton('fog', 'Wind', '窗上写字'),
      pageButton('run', 'Pause', '暂停') +
        pageButton('restart', 'RotateCcw', '重走') +
        pageButton('follow', 'Eye', '跟车'),
      pageButton('tour','Eye','跟车游览'),
      pageButton('rotate', 'Orbit', '旋转横瓶') +
        pageButton('inside','SlidersHorizontal','布置横瓶'),
      pageButton('run', 'Play', '演奏') +
        pageButton('follow', 'Eye', '跟球') +
        '<input aria-label="节拍速度" type="range" min="68" max="164" value="102" id="tempo">',
      '<b id="order"></b>',
    ][i]
    hud.innerHTML = `<div class="folio-title"><small>第 ${['一', '二', '三', '四', '五', '六', '七'][i]} 章</small><h1>${chapters[i][0]}</h1><p>${chapters[i][1]}</p></div>
  <div class="folio-top">${B('toc', 'BookOpen', '目录')}${B('photo', 'Camera', '', '保存照片')}${B('reset', 'RotateCcw', '', '复位视角')}</div>
  <div class="folio-edge left">${B('prev', 'ChevronLeft', '', '上一页')}</div><div class="folio-edge right">${B('next', 'ChevronRight', '', '下一页')}</div>
  <div class="folio-foot"><div class="folio-act">${mid}</div><div class="folio-ticks">${chapters.map(([title], j) => B('jump' + j, null, '', title)).join('')}</div></div>
  <div class="folio-menu" hidden><div>章节目录 ${B('toc', 'X', '', '收起目录')}</div>${chapters.map(([title], j) => B('jump' + j, null, '0' + (j + 1) + '　' + title)).join('')}</div>`
    spinSpeed=0
    hinges=chapter.root.children.filter(o=>o.isGroup).map((o,j)=>({o,rx:o.rotation.x,rz:o.rotation.z,delay:((j*7)%11)*.018,sign:o.position.x<0?-1:1}))
    const links = hud.querySelector('.folio-menu')
    links.insertAdjacentHTML(
      'beforeend',
      '<p>拖页脚向内翻页，拖中央环绕，滚轮缩放。<br/>点桌上的蜡烛可点亮或熄灭。</p>',
    )
    for (const a of hud.querySelectorAll('[data-do=jump' + i + ']')) a.setAttribute('aria-current', 'true')
    if (i === 1) {
      const input = hud.querySelector('input')
      input.value = localStorage.snowWish || ''
      input.oninput = () => chapter.wish(input.value)
      input.onkeydown = (e) => {
        if (!e.isComposing && e.key === 'Enter') action('wish')
      }
    }
    if (i === 5) {
      hud.querySelector('#tempo').oninput = (e) => chapter.tempo(e.target.value)
      const keyboard = document.createElement('div')
      keyboard.className = 'folio-keys'
      keyboard.innerHTML = Array.from({ length: 8 }, (_, k) => B('key' + k, null, String(k + 1))).join('')
      hud.querySelector('.folio-foot').prepend(keyboard)
    }
    if (i === 6) hud.querySelector('#order').innerHTML = chapter.order()
  }
  function fly() {
    if(!chapter.launch){note(880);tip('这份礼物正在等平安夜。');return}
    chapter.launch()
    note(891, 0.84)
  }
  function rotate(j) {
    const label = chapter.rotate(j)
    if (label) hud.querySelector('#order').innerHTML = label
  }
  let destination = 0,
    origin = 0,
    closeWindow = null
  function flip(direction, dest, drag = false) {
    if (turning) return
    dir = direction
    origin = index
    destination = dest ?? nextIndex()
    if (destination === index) return
    f = 0
    turning = true
    switched = false
    velocity = 0
    goal = drag ? 0 : 1
    if (enabled && Number(localStorage.winterVolume??.72) !== 0) rustle(0.48)
  }
  function syncBottle(){for(const el of hud.querySelectorAll('.bottle-edit input'))el.value=chapter.config[el.name]}
  function action(id) {
    if (id === 'toc') {
      const panel = hud.querySelector('.folio-menu')
      panel.hidden = !panel.hidden
      return
    }
    if (turning) return
    if (id === 'fog') {
      closeWindow = frost(hud, canvas)
      return
    }
    if(id==='tour'){follow=!follow;control(id).textContent=follow?'全景':'跟车游览'}
    if(id==='inside'){
     const existing=hud.querySelector('.bottle-edit')
     if(existing){existing.remove();return}
     const form=document.createElement('div');form.className='bottle-edit'
     form.innerHTML='<strong>布置海湾</strong><small>横拖移船 · 点灯塔调光</small>'
     for(const [key,label,min,max] of [['ship','泊位',0,100],['fish','鱼群',0,9],['beacon','灯塔',0,1],['scale','船身',55,125],['wind','风速',0,200],['tide','波浪',0,200],['sun','灯光',5,180],['forest','松林',0,6]]){
      const row=document.createElement('label');row.textContent=label
      const slider=document.createElement('input');slider.name=key;slider.type='range';slider.min=min;slider.max=max;slider.value=chapter.config[key]
      slider.oninput=()=>chapter.edit(key,+slider.value)
      row.append(slider);form.append(row)
     }
     form.insertAdjacentHTML('beforeend','<small>自动保存到这台设备</small>')
     hud.append(form)
    }
    if (id === 'rotate') {
      control('rotate').innerHTML = icon('Orbit') + (chapter.spin() ? '暂停旋转' : '旋转横瓶')
      return
    }
    if (id.startsWith('jump')) {
      hud.querySelector('.folio-menu').hidden = true
      const dest = Number(id.slice(4))
      flip(dest > index ? 1 : -1, dest)
    }
    if (id === 'prev' || id === 'next') flip(id === 'next' ? 1 : -1)
    if (id === 'sleigh') fly()
    if (id === 'reset') {
      angle = -0.18
      height = 0.53
      zoom = 1
      follow = false
      control('follow')?.setAttribute('aria-pressed', 'false')
    }
    if (id === 'wish') {
      let v = hud.querySelector('#snowtext').value.trim()
      if (!v) return tip('先写一句祝福吧')
      localStorage.snowWish = v
      chapter.wish(v)
      tip('祝福已留在这片湖上')
    }
    if (id === 'run') {
      let run = chapter.toggle()
      control(id).innerHTML = icon(run ? 'Pause' : 'Play') + (run ? '暂停' : index === 2 ? '开车' : '演奏')
    }
    if (id === 'restart') {
      chapter.reset()
      control('run').innerHTML = icon('Pause') + '暂停'
    }
    if (id === 'follow') {
      follow = !follow
      control(id).setAttribute('aria-pressed', String(follow))
    }
    if (id.startsWith('key')) tip('旋律第 ' + chapter.key(+id.slice(3)) + ' 音已记录')
    if (id === 'photo') {
      let a = document.createElement('a')
      a.href = canvas.toDataURL('image/png')
      a.download = chapters[index][0] + '.png'
      a.click()
    }
  }
  hud.onclick = (e) => {
    let id = e.target.closest('[data-do]')?.dataset.do
    if (id) action(id)
  }
  const locate = (e) => {
    const object = hit(
      e,
      targets.map((o) => o.obj),
    )[0]?.object
    let item = object
    while (item) {
      const obj = targets.find((k) => k.obj === item)
      if (obj) return obj
      item = item.parent
    }
  }
  canvas.onpointerdown = (e) => {
    if (turning || grab) return
    const rect = canvas.getBoundingClientRect(),
      x = (e.clientX - rect.x) / rect.width,
      y = (e.clientY - rect.y) / rect.height
    spinSpeed=0
    canvas.setPointerCapture(e.pointerId)
    grab = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      start: angle,
      h: height,
      sailing:index===4&&!!hud.querySelector('.bottle-edit')&&y>.27&&y<.64,
      ship:chapter.config?.ship,
      side: x > 0.5 ? 1 : -1,
      edge: (x > 0.7 || x < 0.3) && y > 0.42,
      last: e.timeStamp,
      prev: 0,
      drag: false,
    }
  }
  canvas.onpointermove = (e) => {
    if (!grab) {
      if (e.pointerType === 'mouse') canvas.style.cursor = locate(e) ? 'pointer' : 'grab'
      return
    }
    if (e.pointerId !== grab.id || hud.querySelector('.mist-view')) return
    const dx = e.clientX - grab.x,
      dy = e.clientY - grab.y
    if (Math.hypot(dx, dy) < 5 && !grab.drag) return
    grab.drag = true
    if(grab.sailing){
      chapter.edit('ship',Math.round(clamp(grab.ship+dx/canvas.clientWidth*255,0,100)))
      syncBottle();return
    }
    if (grab.edge && !turning && -grab.side * dx > 7) flip(grab.side, null, true)
    if (turning) {
      const raw = clamp((-dir * dx) / (canvas.clientWidth * 0.55), 0, 0.995)
      f = raw
      grab.bend = clamp(dy / 144, -1, 1)
      grab.speed = ((raw - grab.prev) / Math.max(e.timeStamp - grab.last, 8)) * 1000
      grab.prev = raw
      grab.last = e.timeStamp
    } else {
      const next=clamp(grab.start-dx*.006,-1.33,1.33)
      spinSpeed=clamp(.55*spinSpeed+.45*(next-angle)*1000/Math.max(9,e.timeStamp-grab.last),-2.8,2.8)
      grab.last=e.timeStamp;angle=next
      height = clamp(grab.h + dy * 0.005, 0.22, 1.36)
    }
  }
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (!grab || grab.id !== e.pointerId) return
    if (turning) goal = grab.speed < -1.3 ? 0 : f > 0.45 || grab.speed > 1.28 ? 1 : 0
    else if (!grab.drag && e.type === 'pointerup') locate(e)?.fn()
    grab = null
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), 0.71, 1.71)
  }
  addEventListener('keydown', (e) => {
    if (e.target.matches('input,select')) return
    if (e.key === 'ArrowRight') action('next')
    if (e.key === 'ArrowLeft') action('prev')
    if (e.key === 'Escape') {
      closeWindow?.()
      closeWindow = null
      hud.querySelector('.folio-menu').hidden = true
      action('reset')
    }
  })
  progress('装订纸艺场景', 3)
  change(index)
  const aim = new V(0, 1.17, 0),
    eye = new V(0, 10, 16)
  play((dt, t) => {
    if (!reduce()) time += dt
    if (turning) {
      if (!grab) {
        if (reduce()) f = goal
        else {
          const diff = goal - f
          velocity += (diff * 96 - velocity * 17) * dt
          f = clamp(f + velocity * dt, 0, 1)
          if (Math.abs(diff) < 0.008) f = goal
        }
      }
      if (f >= 0.5 && !switched) {
        change(destination)
        switched = true
      }
      if (f < 0.5 && switched) {
        change(origin)
        switched = false
      }
      fold = Math.pow(Math.abs(1 - 2 * f), 1.18)
      turn(f,dir,(grab?.bend||0)+(reduce()?0:.32*Math.sin(f*Math.PI)*Math.sin(f*PI*2)))
      if (!grab && f === goal) {
        turning = false
        history.replaceState(null, '', '?scene=book&chapter=' + (index + 1))
      }
    } else fold = reduce() ? 1 : Math.min(1, fold + dt * 1.62)
    const opening=!reduce()&&(!turning||switched)
    const bounce=u=>1-(1-u)**3*Math.cos(6.5*u)
    const lift=opening?bounce(fold):fold
    chapter.root.visible=fold>.015
    chapter.root.scale.y=Math.max(.003,lift)
    for(const h of hinges){
      const u=clamp((fold-h.delay)/(1-h.delay),0,1)
      const tilt=1-(opening?bounce(u):u)
      h.o.rotation.x=h.rx-.64*tilt
      h.o.rotation.z=h.rz+h.sign*.09*tilt
    }
    if(!grab&&!turning&&!reduce()){
      angle=clamp(angle+spinSpeed*dt,-1.33,1.33)
      spinSpeed*=Math.exp(-dt*5.2)
    }
    chapter.tick(dt, time)
    for (const { f } of items.flame) f.scale.y = 1 + 0.081 * Math.sin(time * 17 + f.parent.position.x)
    if (!reduce()) {
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) - dt * (0.26 + (i % 6) * 0.114)
        pos.setY(i, y < -4.4 ? 7.45 : y)
        pos.setX(i, pos.getX(i) + 0.002 * Math.cos(i + time * 0.817))
      }
      pos.needsUpdate = true
    }
    const distance = Math.max(15.93, 16.35 / cam.aspect) / zoom
    scene.fog.density = 0.254 / distance
    const baseY = cam.aspect < 0.8 ? 0.53 : 0.86
    const target = new V(0, baseY, 0),
      point = new V(
        distance * Math.sin(angle) * Math.cos(height),
        baseY + distance * Math.sin(height),
        distance * Math.cos(angle) * Math.cos(height),
      )
    if (follow) {
      const item = chapter.object || chapter.marble
      item.getWorldPosition(target)
      point.copy(target).add(index === 2 ? new V(3.05, 1.48, 3.61) : new V(2.2, 2.93, 4.06))
    }
    const rate = reduce() ? 1 : 1 - Math.exp(-dt * 6.6)
    aim.lerp(target, rate)
    eye.lerp(point, rate)
    cam.position.copy(eye)
    cam.lookAt(aim)
  })
}
