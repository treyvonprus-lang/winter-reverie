import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const PI = Math.PI,
  TAU = PI * 2,
  V = T.Vector3
export function group(p, x = 0, y = 0, z = 0) {
  let g = new T.Group()
  p?.add(g)
  g.position.set(x, y, z)
  return g
}
export function texture(w, h, draw) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  let m = new T.CanvasTexture(c)
  m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 4
  return m
}
const grain = texture(256, 256, (c) => {
  for (let i = 0; i < 65536; i++) {
    c.fillStyle = 'hsl(0 0% ' + Math.random() * 100 + '%)'
    c.fillRect(i % 256, i >> 8, 1, 1)
  }
})
grain.wrapS = grain.wrapT = T.RepeatWrapping
grain.repeat.set(3, 3)
const wood = texture(1024, 256, (c, w, h) => {
  c.fillStyle = '#7c3920'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 3000; i++) {
    c.strokeStyle = Math.random() < 0.53 ? '#fabc7722' : '#15070338'
    let y = Math.random() * h
    c.beginPath()
    for (let j = 0; j <= w; j += 4)
      c.lineTo(
        j,
        y + 3 * Math.sin(j * 0.03 + y * 0.06) + 5 * Math.cos(j * 0.012 + y * 0.1) + Math.random(),
      )
    c.stroke()
  }
})
export const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.68, ...o })
const mats = {}
export const white = mat('#cfe2f5', { bumpMap: grain, bumpScale: 0.012 }),
  gold = mat('#ffbe54', { metalness: 0.73, roughness: 0.24 }),
  timber = mat('white', { map: wood }),
  red = mat('#cd1024', { roughness: 0.33 }),
  coal = mat('#191324'),
  lamp = new T.MeshBasicMaterial({ color: '#fff1aa' })
export function mesh(p, geo, m, x = 0, y = 0, z = 0) {
  let a = new T.Mesh(geo, m?.isMaterial ? m : (mats[m] ??= mat(m)))
  a.position.set(x, y, z)
  p.add(a)
  a.castShadow = a.receiveShadow = !a.material.transparent
  return a
}
let sphere = new T.SphereGeometry(1, 28, 20),
  mini = new T.SphereGeometry(1, 10, 7),
  unit = new T.BoxGeometry()
export function ball(p, m, x, y, z, r, b = r, d = r) {
  let a = mesh(p, r < 0.15 ? mini : sphere, m, x, y, z)
  a.scale.set(r, b, d)
  return a
}
export function cube(p, m, x, y, z, w, h, d, r = 0) {
  let a = mesh(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : unit, m, x, y, z)
  if (!r) a.scale.set(w, h, d)
  return a
}
export function cyl(p, m, x, y, z, t, b, h, n = 48) {
  return mesh(p, new T.CylinderGeometry(t, b, h, n), m, x, y, z)
}
export function line(p, m, pts, r) {
  let path = new T.CatmullRomCurve3(pts.map((pt) => new V(...pt)))
  return mesh(p, new T.TubeGeometry(path, Math.max(8, pts.length * 2), r, 7), m)
}
export function ring(p, m, r, y, t) {
  let a = mesh(p, new T.TorusGeometry(r, t, 10, 96), m, 0, y, 0)
  a.rotation.x = PI / 2
  return a
}
const glowMap = texture(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  ;[1, 0.66, 0.28, 0.11, 0.045, 0].forEach((v, i) =>
    g.addColorStop([0, 0.09, 0.24, 0.44, 0.7, 1][i], 'rgba(255,255,255,' + v + ')'),
  )
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export function glow(p, x, y, z, size, color = '#ff9e2d', opacity = 0.7) {
  let a = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity,
    }),
  )
  p.add(a)
  a.position.set(x, y, z)
  a.scale.setScalar(size)
  a.userData.light = opacity
  return a
}
export function shade(p, x, z, r, y = 0.014) {
  let a = mesh(
    p,
    new T.PlaneGeometry(2 * r, 2 * r),
    new T.MeshBasicMaterial({
      transparent: true,
      map: glowMap,
      color: '#000721',
      depthWrite: false,
      opacity: 0.84,
    }),
    x,
    y,
    z,
  )
  a.rotation.x = -PI / 2
  return a
}
// 合并静止零件，同材质共用一次绘制
export function batch(g) {
  let by = new Map()
  g.updateWorldMatrix(true, true)
  let inv = g.matrixWorld.clone().invert()
  g.traverse((a) => {
    if (!a.isMesh || a.material.transparent || a.userData.keep) return
    let l = by.get(a.material) || []
    l.push(a)
    by.set(a.material, l)
  })
  for (let [m, l] of by) {
    if (l.length < 2) continue
    let gs = l.map((a) => {
      a.removeFromParent()
      let b = a.geometry.index ? a.geometry.toNonIndexed() : a.geometry.clone()
      return b.applyMatrix4(inv.clone().multiply(a.matrixWorld))
    })
    let geo = mergeGeometries(gs)
    mesh(g, geo, m)
    gs.forEach((i) => i.dispose())
  }
  return g
}
export function star(p, x, y, z, r, m = gold) {
  let s = new T.Shape()
  for (let i = 0; i < 10; i++) {
    let a = (i * PI) / 5,
      b = i % 2 ? r * 0.48 : r
    s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * b, Math.cos(a) * b)
  }
  s.closePath()
  let a = mesh(
    p,
    new T.ExtrudeGeometry(s, {
      depth: r * 0.22,
      bevelSize: 0.045 * r,
      bevelThickness: 0.1 * r,
      bevelSegments: 3,
    }),
    m,
    x,
    y,
    z,
  )
  return a
}
export function bow(g, m = gold, w = 1) {
  for (let s of [-1, 1]) {
    let a = ball(g, m, s * 0.19 * w, 0.05 * w, 0, 0.2 * w, 0.119 * w, 0.09 * w)
    a.rotation.z = s * 0.33
    cube(g, m, s * 0.14 * w, -0.13 * w, 0, 0.12 * w, 0.32 * w, 0.04 * w).rotation.z = s * 0.51
  }
  ball(g, m, 0, 0, 0.045 * w, 0.098 * w)
}
function rand(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}
// 松树用极坐标曲面生成起伏枝裙，积雪按同一轮廓收边
export function pine(g, o = {}) {
  let rnd = rand(247),
    leaves = mat(o.color || '#096044', { roughness: 0.86 }),
    bare = o.kind === '松树',
    n = o.density || 8,
    w = o.width || 1
  cyl(g, timber, 0, 0.4, 0, 0.11, 0.16, 0.8)
  let radius = (t) => w * (0.055 + 1.13 * Math.pow(1 - t, o.form || 0.82))
  for (let i = 0; i < n; i++) {
    let t = i / n,
      rad = radius(t),
      y = 0.44 + t * 3.15,
      ht = Math.min(3.75 - y, 1.23 - i * 0.035),
      phase = rnd() * TAU
    for (let snow of [0, 1]) {
      if (snow && !o.snow) continue
      let geo = new T.PlaneGeometry(1, 1, 120, 12),
        pos = geo.attributes.position
      for (let j = 0; j < pos.count; j++) {
        let a = ((j % 121) * TAU) / 120,
          u = Math.floor(j / 121) / 12,
          flute =
            Math.cos(a * (15 - i) + phase) * 0.07 +
            Math.sin(3 * a + phase) * 0.036 +
            0.028 * Math.sin(a * 31 + phase)
        let f = u * (snow ? 0.55 + o.snow * 0.45 + flute * 0.85 : 1),
          r = rad * Math.pow(f, 1.6) * (1 + flute * f) * (snow ? 1.04 : 1)
        pos.setXYZ(
          j,
          r * Math.cos(a),
          y + ht * (1 - f) - flute * 0.91 * f + (snow ? 0.045 : 0),
          r * Math.sin(a),
        )
      }
      geo.computeVertexNormals()
      leaves.side = white.side = T.DoubleSide
      mesh(g, geo, snow ? white : leaves)
    }
    for (let j = 0; j < 30; j++) {
      let a = (j * TAU) / 30 + phase,
        r = rad * (0.79 + rnd() * 0.13),
        p = group(g, Math.sin(a) * r, y + 0.08 + rnd() * 0.08, Math.cos(a) * r)
      p.rotation.y = a
      ball(p, leaves, 0, 0, 0, 0.085 * rad, 0.087, rad * 0.24).rotation.x = 0.55
      if (o.snow && rnd() < o.snow)
        ball(p, white, 0, 0.07, 0, 0.088 * rad, 0.063, 0.22 * rad).rotation.x = 0.54
    }
  }
  if (!bare) {
    let wire = []
    for (let i = 0; i < 165; i++) {
      let t = i / 177,
        a = t * TAU * 5,
        r = radius(t) * 1.02,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        y = 0.51 + 3.2 * t + 0.07 * Math.cos(3 * a)
      wire.push([x, y, z])
      if (i % 2 === 0) {
        ball(g, lamp, x, y, z, 0.033)
        glow(g, x, y, z, 0.55, o.bulb || '#ffae39', 1)
      }
      if (i % 3 === 0) {
        let k = rnd() > 0.53 ? gold : red
        ball(g, k, x, y - 0.145, z, 0.078 + rnd() * 0.043)
        cyl(g, gold, x, y - 0.042, z, 0.026, 0.035, 0.04, 8)
      }
      if (i % 16 === 0) star(g, x, y + 0.11, z, 0.104).rotation.y = PI / 2 - a
    }
    line(g, gold, wire, 0.011)
    let tip = star(
      g,
      0,
      3.86,
      0,
      0.347,
      mat('#ffcb47', { emissive: '#ff8b0a', emissiveIntensity: 0.75 }),
    )
    tip.userData.keep = true
    tip.userData.tip = true
    glow(g, 0, 3.86, 0.11, 1.58, '#ffa728', 0.92)
  }
  batch(g)
}
export function parcel(g, m = red, b = gold, r = 0.62) {
  let box = group(g, 0, r * 0.45, 0)
  cube(box, m, 0, 0, 0, r, r * 0.9, r, 0.026)
  cube(box, m, 0, r * 0.34, 0, r * 1.06, r * 0.22, r * 1.06, 0.02)
  for (let i of [0, 1]) cube(box, b, 0, 0, 0, r * 0.17, r * 0.924, r * 1.075).rotation.y = (i * PI) / 2
  bow(group(box, 0, r * 0.53, 0), b, r * 0.88)
  batch(g)
}
export function cabin(g, o) {
  const brick = o.color || '#a74c29',
    iced = o.kind === '姜饼屋'
  cube(g, brick, 0, 0.66, 0, 1.85, 1.32, 1.5, 0.04)
  for (let i = 0; i < 9; i++) cube(g, timber, 0, 0.085 + i * 0.146, 0, 1.9, 0.132, 1.54, 0.03)
  let tri = new T.Shape()
  tri.moveTo(-0.95, 0)
  tri.lineTo(0, 1.08)
  tri.lineTo(0.95, 0)
  mesh(g, new T.ExtrudeGeometry(tri, { depth: 1.5, bevelEnabled: false }), brick, 0, 1.31, -0.75)
  let lit = o.lit !== false,
    win = lit ? new T.MeshBasicMaterial({ color: '#ffca55' }) : coal
  for (let s of [-1, 1]) {
    let a = group(g, 0.56 * s, 1.75, 0)
    a.rotation.z = -s * 0.85
    cube(a, iced ? red : timber, 0, 0, 0, 1.84, 0.18, 1.95, 0.035)
    const winter=o.season==null||o.season===3||iced
    cube(a,winter?white:['#af4852','#2c7269','#a04532'][o.season],0,.155,0,1.87,.21,2.04,.104)
    if(!winter)for(let j=0;j<8;j++)cube(a,timber,-.8+.228*j,.25,0,.024,.038,2,.006)
    for (let i = 0; i < 13; i++) {
      if(winter)ball(a, white, i * 0.139 - 0.84, 0.095, 0.982, 0.093, 0.08 + Math.random() * 0.112, 0.092)
      if (i % 2 === 0) {
        ball(a, lamp, i * 0.139 - 0.84, -0.11, 0.98, 0.045)
        glow(a, i * 0.139 - 0.84, -0.11, 1, 0.29)
      }
    }
    let side = group(g, s * 0.967, 0.72, 0)
    side.rotation.y = (s * PI) / 2
    for (let q of [side, group(g, 0.588 * s, 0.72, 0.79), group(g, 0.59 * s, 0.72, -0.79)]) {
      cube(q, '#53232a', 0, 0, 0, 0.52, 0.65, 0.07)
      cube(q, win, 0, 0, 0, 0.436, 0.57, 0.09)
      cube(q, timber, 0, 0, 0, 0.045, 0.61, 0.105)
      cube(q, timber, 0, 0.05, 0, 0.5, 0.042, 0.105)
      cube(q, white, 0, -0.33, 0, 0.6, 0.078, 0.15, 0.036)
      if (lit) glow(q, 0, 0, 0.145, 1.4, '#ff8124', 0.64)
    }
  }
  cube(g, iced ? '#da2343' : '#173738', 0, 0.5, 0.81, 0.475, 1, 0.09, 0.04)
  ball(g, gold, 0.14, 0.5, 0.88, 0.04)
  ball(g, win, 0, 1.64, 0.77, 0.2, 0.2, 0.04)
  if (lit) glow(g, 0, 1.64, 0.85, 0.95)
  cube(g, brick, 0.6, 2, -0.39, 0.35, 0.92, 0.38, 0.04)
  cube(g, white, 0.6, 2.48, -0.39, 0.47, 0.15, 0.53, 0.06)
  batch(g)
}
export function accessory(g, k, m) {
  if (k === '礼帽') {
    cyl(g, m, 0, 0, 0, 0.48, 0.48, 0.07)
    cyl(g, m, 0, 0.245, 0, 0.342, 0.3, 0.48)
    cyl(g, red, 0, 0.114, 0, 0.316, 0.31, 0.12)
    ball(g, red, 0.19, 0.14, 0.265, 0.06)
  } else if (k === '围巾') {
    ring(g, m, 0.396, 0, 0.089)
    cube(g, m, 0.16, -0.246, 0.46, 0.16, 0.54, 0.082, 0.037).rotation.z = 0.18
    for (let i of [0, 1])
      cube(g, gold, 0.197, -0.41 - i * 0.052, 0.507, 0.155, 0.02, 0.009).rotation.z = 0.18
  } else if (k === '树枝') {
    line(
      g,
      m,
      [
        [0, 0, 0],
        [0.25, 0.22, 0],
        [0.65, 0.51, 0],
      ],
      0.032,
    )
    line(
      g,
      m,
      [
        [0.45, 0.37, 0],
        [0.43, 0.56, 0.05],
      ],
      0.026,
    )
  } else if (k === '胡萝卜') {
    cyl(g, m, 0, 0, 0.14, 0.009, 0.085, 0.36).rotation.x = PI / 2
  } else if (k === '笑脸') {
    for (let i = -2; i <= 2; i++) ball(g, m, i * 0.068, i * i * 0.017, -i * i * 0.006, 0.024)
  } else if (k === '针织帽' || k === '圣诞帽') {
    cyl(g, m, 0, 0.23, 0, k === '针织帽' ? 0.23 : 0.02, 0.42, 0.48)
    ring(g, white, 0.38, 0, 0.08)
    ball(g, white, 0, 0.51, 0, 0.108)
  } else if (k === '耳罩') {
    for (let i of [-1, 1]) ball(g, m, i * 0.45, 0, 0, 0.11, 0.18, 0.18)
    line(
      g,
      m,
      [
        [-0.45, 0, 0],
        [0, 0.51, 0],
        [0.45, 0, 0],
      ],
      0.037,
    )
  } else if (k === '手套') {
    ball(g, m, 0, 0, 0, 0.13, 0.18, 0.08)
    ball(g, m, 0.125, 0, 0, 0.062, 0.101, 0.074)
  } else if (k === '星星') star(g, 0, 0, 0, 0.22, m)
  else if (k === '蝴蝶结') bow(g, m, 0.74)
  else if (k === '铃铛') {
    cyl(g, m, 0, 0, 0, 0.084, 0.178, 0.26)
    ball(g, gold, 0, -0.14, 0, 0.061)
    ring(g, gold, 0.17, -0.124, 0.027)
  } else if (k === '拐杖糖') {
    line(
      g,
      white,
      [
        [0, -0.3, 0],
        [0, 0.2, 0],
        [0.105, 0.29, 0],
        [0.2, 0.17, 0],
      ],
      0.049,
    )
    for (let i = 0; i < 5; i++) cyl(g, m, 0, -0.25 + i * 0.1, 0, 0.051, 0.051, 0.045)
  } else if (k === '雪花') {
    for (let i = 0; i < 3; i++) cube(g, m, 0, 0, 0, 0.027, 0.45, 0.035).rotation.z = (i * PI) / 3
  } else if (k === '松果') {
    for (let i = 0; i < 6; i++) cyl(g, m, 0, i * 0.052, 0, 0.116 - i * 0.01, 0.055, 0.09, 9)
  } else if (['小灯串', '珍珠链', '丝带'].includes(k)) {
    ring(g, m, 0.54, 0, k === '丝带' ? 0.054 : 0.012)
    for (let i = 0; i < 20; i++) {
      let x = Math.sin((i * PI) / 10) * 0.54,
        z = Math.cos((i * PI) / 10) * 0.54
      ball(g, m, x, 0, z, 0.04)
      if (k === '小灯串') glow(g, x, 0, z, 0.37)
    }
  } else if (k.includes('眼')) {
    ball(g, m, 0, 0, 0, 0.059)
    ball(g, white, 0.016, 0.021, 0.049, 0.012)
    if (k === '纽扣眼') ball(g, white, -0.016, -0.009, 0.053, 0.01)
  } else {
    ball(
      g,
      k === '玻璃球' ? mat('#94eeff', { transparent: true, opacity: 0.54, metalness: 0.5 }) : m,
      0,
      0,
      0,
      0.156,
    )
    cyl(g, gold, 0, 0.167, 0, 0.04, 0.052, 0.065)
  }
}
export function snowman(g) {
  ball(g, white, 0, 0.52, 0, 0.59, 0.55, 0.59)
  ball(g, white, 0, 1.26, 0, 0.445)
  for (let s of [-1, 1]) {
    accessory(group(g, 0.16 * s, 1.31, 0.409), '煤炭眼', coal)
    ball(g, '#ffac95', s * 0.259, 1.215, 0.35, 0.07, 0.04, 0.025).rotation.y = 0.6 * s
    accessory(group(g, 0.44 * s, 0.66, 0), '树枝', timber)
    g.children.at(-1).scale.x = s
  }
  accessory(group(g, 0, 1.244, 0.425), '胡萝卜', '#ff6410')
  accessory(group(g, 0, 1.099, 0.414), '笑脸', coal)
  accessory(group(g, 0, 0.981, 0), '围巾', red)
  let hat = group(g, 0.025, 1.617, 0)
  hat.rotation.z = -0.15
  accessory(hat, '礼帽', '#172033')
  for (let i of [0, 1, 2]) ball(g, coal, 0, 0.31 + i * 0.19, 0.554, 0.05)
  batch(g)
}

export const categories = {
  雪人: '雪球 煤炭眼 纽扣眼 胡萝卜 笑脸 树枝 围巾 礼帽 针织帽 耳罩 手套 圣诞帽 小灯串',
  树木: '圣诞树 松树 樱花树 金枫 浆果丛 向日葵 金属球 玻璃球 蝴蝶结 星星 铃铛 拐杖糖 雪花 松果 丝带 珍珠链 小灯串',
  建筑: '木屋 姜饼屋 礼物 路灯 围栏 冰湖 小桥 长椅 邮筒 列车 雪山',
  装饰: '抱抱熊 姜饼人 麋鹿 兔子 企鹅 冰晶 礼物 星星 金属球 蝴蝶结 拐杖糖',
}
export function model(o) {
  let k = o.kind,
    g = group(),
    m = mat(
      o.color ||
        {
          围巾: '#ce1027',
          礼帽: '#172033',
          煤炭眼: '#161827',
          纽扣眼: '#1a121a',
          胡萝卜: '#ff6611',
          树枝: '#663324',
          松果: '#7b4731',
          星星: '#ffbf36',
          铃铛: '#ffbe43',
          金属球: '#cf1632',
          雪花: '#ffffff',
          珍珠链: '#fffce1',
          冰晶: '#80ddff',
          麋鹿: '#ac5e35',
          兔子: '#ffffff',
          企鹅: '#172433',
        }[k] ||
        '#bd1429',
      o.finish === 1
        ? { metalness: 0.7, roughness: 0.23 }
        : o.finish === 2
          ? { transparent: true, opacity: 0.62, roughness: 0.1 }
          : {},
    )
  if (k === '圣诞树' || k === '松树') pine(g, o)
  else if(k==='抱抱熊'||k==='姜饼人'){
    const bear=k==='抱抱熊'
    const fur=mat(o.color||(bear?'#ab6736':'#b85b24'),{roughness:.97}),cream=mat('#ffdda4'),ink=mat('#301d20'),scarf=mat('#ac2530')
    for(let d of [-1,1]){
      if(bear){ball(g,fur,d*.34,1.28,0,.186);ball(g,cream,d*.34,1.28,.1,.105)}
      ball(g,fur,d*.36,.215,.14,.185,.21,bear?.275:.115)
      ball(g,fur,d*.414,.605,0,.254,.14,.142).rotation.z=d*(bear?-.74:.37)
    }
    ball(g,fur,0,.481,0,.375,.415,bear?.32:.15)
    ball(g,fur,0,1,0,.457,.426,bear?.404:.169)
    if(bear){
      ball(g,cream,0,.446,.186,.247,.286,.14)
      ball(g,cream,0,.912,.35,.217,.144,.103)
      ball(g,ink,0,.966,.438,.083,.055,.04)
    }else for(let j=0;j<3;j++)ball(g,j%2?scarf:cream,0,.31+.14*j,.156,.052)
    for(const d of [-1,1]){
      ball(g,ink,.165*d,1.053,bear?.382:.165,.048)
      ball(g,white,.165*d-.012,1.071,bear?.424:.207,.013)
    }
    line(g,bear?ink:cream,[[-.087,.91,bear?.451:.175],[0,.86,bear?.453:.176],[.087,.91,bear?.451:.175]],.012)
    ball(g,scarf,0,.735,0,.343,.098,bear?.31:.17)
    ball(g,scarf,.194,.623,bear?.293:.148,.072,.178,.05).rotation.z=.34
  }
  else if(k==='樱花树'||k==='金枫'){
    const autumn=k==='金枫'
    cyl(g,timber,0,.59,0,.065,.11,1.18,12)
    const palette=[mat(o.color||(autumn?'#ef892b':'#fb96ae')),mat(autumn?'#ffc451':'#ffd6e5')]
    for(let j=0;j<18;j++){
      const a=j*2.4,r=.45*Math.sqrt(j/18)
      ball(g,palette[j%3?0:1],Math.cos(a)*r,1.8-r*(autumn?1.65:1),Math.sin(a)*r,.31,.27,.29)
    }
  }else if(k==='浆果丛'){
    const leaf=mat('#286343'),berry=mat(o.color||'#eb3347')
    for(let i=0;i<16;i++){
      const a=i*2.4,r=.36*Math.sqrt(i/16)
      ball(g,leaf,r*Math.cos(a),.32-r*.53,r*Math.sin(a),.18)
      ball(g,berry,r*Math.cos(a),.49-r*.53,r*Math.sin(a),.045)
    }
  }else if(k==='向日葵'){
    const green=mat('#438338'),gold=mat(o.color||'#ffbc27')
    cyl(g,green,0,.48,0,.02,.032,.96,10)
    ball(g,green,.12,.38,0,.17,.055,.08).rotation.z=.55
    for(let j=0;j<13;j++){
      const a=j*2*Math.PI/13
      ball(g,gold,.19*Math.cos(a),.96+.19*Math.sin(a),0,.14,.065,.04).rotation.z=a
    }
    ball(g,timber,0,.96,0,.148,.148,.08)
  }
  else if (k === '木屋' || k === '姜饼屋') cabin(g, o)
  else if (k === '雪人') snowman(g)
  else if (k === '雪球') {
    ball(
      g,
      o.color || o.finish
        ? mat(o.color || '#e8f6ff', {
            bumpMap: grain,
            bumpScale: 0.021,
            metalness: o.finish === 1 ? 0.6 : 0,
            transparent: o.finish === 2,
            opacity: o.finish === 2 ? 0.59 : 1,
          })
        : white,
      0,
      0,
      0,
      1,
    )
    shade(g, 0, 0, 1.92, -0.97)
  } else if (k === '礼物') parcel(g, m, o.ribbon ? mat(o.ribbon) : gold)
  else if (k === '路灯') {
    cyl(g, coal, 0, 0.78, 0, 0.046, 0.07, 1.56)
    cyl(g, gold, 0, 0.19, 0, 0.09, 0.105, 0.38)
    cube(g, lamp, 0, 1.62, 0, 0.27, 0.415, 0.27)
    cyl(g, coal, 0, 1.93, 0, 0, 0.35, 0.24, 4).rotation.y = PI / 4
    ball(g, white, 0, 1.98, 0, 0.18, 0.096, 0.18)
    for (let s of [-1, 1]) cube(g, coal, 0.131 * s, 1.62, 0.131, 0.031, 0.446, 0.03)
    glow(g, 0, 1.61, 0.18, 1.65, '#ff992f', 1)
  } else if (['小桥', '长椅', '围栏'].includes(k)) {
    for (let i = -3; i <= 3; i++) {
      let h = k === '小桥' ? 0.33 - i * i * 0.027 : 0.34
      if (k === '围栏') {
        cube(g, timber, i * 0.26, 0.36, 0, 0.145, 0.72, 0.13)
        ball(g, white, i * 0.26, 0.72, 0, 0.099, 0.079, 0.098)
      } else cube(g, timber, i * 0.26, h, 0, 0.239, 0.09, 0.74)
      if (Math.abs(i) === 3) cube(g, timber, i * 0.26, 0.4, 0, 0.11, 0.8, 0.11)
    }
    cube(g, timber, 0, 0.62, -0.08, 1.98, 0.19, 0.091)
    cube(g, white, 0, 0.74, -0.08, 1.97, 0.08, 0.1, 0.036)
  } else if (k === '邮筒') {
    cyl(g, m, 0, 0.55, 0, 0.25, 0.25, 1.1)
    ball(g, white, 0, 1.12, 0, 0.27, 0.13, 0.27)
    cube(g, coal, 0, 0.844, 0.25, 0.28, 0.08, 0.025)
  } else if (k === '冰湖') {
    ball(g, mat('#6fcef2', { roughness: 0.04, metalness: 0.45 }), 0, 0.015, 0, 1.18, 0.058, 0.75)
    if (o.crack)
      line(
        g,
        white,
        [
          [-0.58, 0.067, 0],
          [0, 0.077, 0.1],
          [0.14, 0.073, -0.11],
          [0.67, 0.064, 0.1],
        ],
        0.009,
      )
  } else if (k === '列车') {
    for (let r of [1.98, 2.32]) ring(g, gold, r, 0.05, 0.031)
    let train = group(g)
    train.name = 'train'
    for (let i = 0; i < 4; i++) {
      let a = group(train)
      a.rotation.y = -i * 0.35
      cube(a, i % 2 ? red : '#18504a', 0, 0.3, 2.15, 0.64, 0.32, 0.39, 0.02)
      cube(a, gold, 0, 0.51, 2.15, 0.59, 0.08, 0.412)
      if (!i) cyl(a, coal, 0.15, 0.624, 2.15, 0.081, 0.058, 0.26)
      for (let x of [-0.2, 0.2]) ball(a, coal, x, 0.164, 2.346, 0.12, 0.12, 0.044)
    }
    return g
  } else if (k === '冰晶' || k === '雪山') {
    for (let i = -1; i <= 1; i++) {
      let h = 1.6 - 0.63 * Math.abs(i),
        r = k === '冰晶' ? 0.19 : 0.76
      cyl(g, k === '冰晶' ? m : '#658296', i * r, 0, 0, 0, r, h * 2, 7)
      cyl(g, white, i * r, 0.73 * h, 0, 0, r * 0.57, h * 0.54, 7)
    }
  } else if (o.path) {
    let pts = o.path
    line(g, gold, pts, 0.012)
    pts.forEach(([x, y, z]) => {
      ball(g, m, x, y, z, 0.049)
      glow(g, x, y, z, 0.42, o.color)
    })
  } else if (['麋鹿', '企鹅', '兔子'].includes(k)) {
    ball(g, m, 0, 0.39, 0, 0.34, 0.42, 0.31)
    ball(g, white, 0, 0.4, 0.086, 0.303, 0.372, 0.287)
    ball(g, m, 0, 0.89, 0, 0.39, 0.344, 0.372)
    ball(g, k === '麋鹿' ? red : '#ff8032', 0, 0.825, 0.382, 0.078)
    for (let s of [-1, 1]) {
      ball(g, coal, 0.144 * s, 0.93, 0.344, 0.043)
      ball(g, m, 0.163 * s, 0.08, 0.084, 0.165, 0.11, 0.25)
      if (k === '兔子') ball(g, white, s * 0.16, 1.36, 0, 0.101, 0.35, 0.1).rotation.z = -s * 0.22
      if (k === '麋鹿')
        (accessory(group(g, s * 0.16, 1.13, 0), '树枝', timber),
          g.children.at(-1).scale.set(s * 0.54, 0.75, 1))
    }
  } else accessory(g, k, m)
  if (o.finish || o.color) {
    let updates = new Map()
    g.traverse((a) => {
      if (
        !a.isMesh ||
        !a.material.isMeshStandardMaterial ||
        a.material === gold ||
        a.material === white ||
        a.material === coal ||
        a.material.transparent
      )
        return
      let m = a.material
      if (!updates.has(m)) {
        let k = m.clone()
        if (o.finish === 1) {
          k.metalness = 0.72
          k.roughness = 0.23
        }
        if (o.finish === 2) {
          k.opacity = 0.61
          k.transparent = true
          k.roughness = 0.14
        }
        if (o.color && ((m === timber && !['圣诞树', '松树'].includes(o.kind)) || m === red))
          k.color.set(o.color)
        updates.set(m, k)
      }
      a.material = updates.get(m)
    })
  }
  return batch(g)
}
export const vessels = ['经典水晶球', '木塞漂流瓶', '复古玻璃罩', '星光许愿瓶', '圣诞树瓶', '梦幻八音盒','月光提灯','琉璃花瓶','六角温室']
export function base(g, type, style = 0) {
  let m = [timber, mat('#183536', { metalness: 0.33 }), mat('#95313c'), mat('#e0dcc9')][style]
  cyl(g, m, 0, -0.509, 0, 2.56, 2.72, 0.77, 112)
  for (let [y, r, t, metal] of [
    [-0.118, 2.56, 0.107],
    [-0.225, 2.61, 0.044, 1],
    [-0.309, 2.604, 0.021, 1],
    [-0.748, 2.706, 0.023, 1],
    [-0.848, 2.747, 0.074],
    [-0.91, 2.745, 0.036, 1],
    [-0.97, 2.675, 0.06],
  ])
    ring(g, metal ? gold : m, r, y, t)
  cyl(g, m, 0, -0.944, 0, 2.74, 2.68, 0.133, 100)
  for (let i = 0; i < 48; i++) {
    let a = group(g)
    a.rotation.y = (i * TAU) / 48
    if (i > 2 && i < 46) {
      let b = group(a, 0, -0.51, 2.644)
      if (i % 2) {
        for (let j = 0; j < 3; j++) cube(b, gold, 0, 0, 0, 0.017, 0.25, 0.025).rotation.z = (PI * j) / 3
      } else cube(b, gold, 0, 0, 0, 0.067, 0.067, 0.035).rotation.z = PI / 4
    }
  }
  let plaque = texture(768, 168, (c, w, h) => {
    let a = c.createLinearGradient(0, 0, w, h)
    ;['#a86a2c', '#fff1a5', '#df9e4d', '#ffdd8a', '#98551f'].forEach((v, i) => a.addColorStop(i / 4, v))
    c.fillStyle = a
    c.fillRect(0, 0, w, h)
    c.fillStyle = c.strokeStyle = '#592812'
    c.lineWidth = 4
    c.strokeRect(12, 12, w - 24, h - 24)
    c.font = 'bold 104px Georgia'
    c.textAlign = 'center'
    c.fillText('N O Ë L', 384, 119)
    for (let x of [63, 705]) {
      c.beginPath()
      c.arc(x, 84, 11, 0, TAU)
      c.fill()
    }
  })
  mesh(
    g,
    new T.CylinderGeometry(2.64, 2.72, 0.373, 40, 1, true, -0.323, 0.646),
    new T.MeshBasicMaterial({ map: plaque }),
    0,
    -0.528,
    0,
  )
  if (type === 5) {
    for (let s of [-1, 1]) ball(g, gold, s * 1.7, -1.04, 1, 0.24)
    line(
      g,
      gold,
      [
        [2.67, -0.55, 0],
        [3, -0.55, 0],
        [3, -0.15, 0],
        [3.35, -0.15, 0],
      ],
      0.06,
    )
    ball(g, m, 3.35, -0.15, 0, 0.128)
  }
  batch(g)
}
// 玻璃前表面在屏幕空间折射透明背景与场景，再叠加菲涅耳边缘和柔光箱反射
export function vessel(g, type, uni) {
  let geo
  if(type===6 || type===8){
    const sides=type===6?12:6
    geo=new T.CylinderGeometry(2.86,2.86,3.84,sides,1,true)
    geo.translate(0,1.86,0)
    const cap=type===6?mat('#1f4749',{metalness:.5}):mat('#527e79',{metalness:.38})
    cyl(g,cap,0,4.27,0,.38,2.96,1.02,sides)
    cyl(g,gold,0,3.78,0,2.94,2.94,.09,sides)
    for(let i=0;i<sides;i+=type===6?3:1){
      const a=i*TAU/sides
      cyl(g,gold,2.86*Math.sin(a),1.91,2.86*Math.cos(a),.038,.038,3.84,10)
    }
    cyl(g,gold,0,4.8,0,.35,.48,.16,24)
    if(type===6)ring(g,gold,.32,5.17,.05).rotation.x=0
    else ball(g,gold,0,4.99,0,.16)
  }else if(type===7){
    geo=new T.LatheGeometry(new T.SplineCurve([[2.55,-.1],[3.05,.89],[3.19,2.3],[2.59,3.65],[1.46,4.71],[1.69,5.04]].map(q=>new T.Vector2(...q))).getPoints(84),80)
    ring(g,gold,1.69,5.04,.055)
    ring(g,gold,1.47,4.68,.04)
  }else if (type === 0 || type === 5) {
    geo = new T.SphereGeometry(3.22, 112, 80, 0, TAU, 0, 2.235)
    geo.translate(0, 1.85, 0)
  } else if (type === 3) {
    let shape = new T.Shape()
    for (let i = 0; i < 10; i++) {
      let a = (i * PI) / 5,
        r = i % 2 ? 2.06 : 3.11
      shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r + 2.1)
    }
    shape.closePath()
    geo = new T.ExtrudeGeometry(shape, {
      depth: 3.98,
      bevelSize: 0.2,
      bevelThickness: 0.38,
      bevelSegments: 7,
    })
    geo.translate(0, 0, -1.99)
  } else {
    let pts = [
      null,
      [
        [2.56, -0.12],
        [2.77, 0.28],
        [2.77, 3.35],
        [2.59, 3.77],
        [1.06, 4.42],
        [0.99, 4.77],
        [1.13, 4.8],
        [1.13, 5.06],
        [0.92, 5.1],
      ],
      [
        [2.62, -0.13],
        [2.73, 0.2],
        [2.73, 2.74],
        [2.61, 3.51],
        [2.17, 4.12],
        [1.42, 4.58],
        [0.31, 4.87],
        [0, 4.88],
      ],
      null,
      [
        [2.6, -0.12],
        [3.01, 0.45],
        [2, 1.64],
        [2.65, 1.64],
        [1.41, 3.04],
        [2, 3.04],
        [0, 5.21],
      ],
    ][type]
    geo = new T.LatheGeometry(new T.SplineCurve(pts.map((v) => new T.Vector2(...v))).getPoints(100), 100)
    if (type === 1) {
      cyl(g, timber, 0, 5.19, 0, 0.984, 0.91, 0.59)
      ring(g, gold, 1.13, 4.86, 0.056)
      bow(group(g, 0, 4.78, 1.08), red, 1.82)
    }
    if (type === 2) {
      ball(g, gold, 0, 5.02, 0, 0.25)
      ring(g, gold, 0.33, 4.83, 0.056)
    }
    if (type === 4) star(g, 0, 5.25, 0, 0.36)
  }
  let glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: uni,
    vertexShader: `varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n,v;uniform sampler2D buffer;uniform vec2 res;uniform float opacity;
float shine(vec2 u,vec2 p,vec2 scale,float angle){vec2 d=u-p;float c=cos(angle),s=sin(angle);d=mat2(c,-s,s,c)*d;float r=length(d/scale);return .56*(1.-smoothstep(.5,1.,r))+.26*exp(-r*r*.42);}
void main(){vec3 N=normalize(n),V=normalize(v);float f=1.-abs(dot(N,V));vec2 uv=gl_FragCoord.xy/res;vec2 d=N.xy;
vec3 color=texture2D(buffer,uv-d*vec2(res.y/res.x,1.)*(.002+.041*pow(f,3.))).rgb;
float a=shine(d,vec2(-.66,.581),vec2(.047,.251),-.84)+shine(d,vec2(-.79,.355),vec2(.035,.105),-.48)*.48+shine(d,vec2(.804,.347),vec2(.038,.22),.45)*.76+shine(d,vec2(.41,.82),vec2(.045,.27),1.07)*.52+shine(d,vec2(-.885,-.23),vec2(.023,.187),.28)*.58;
float rim=pow(f,3.2)+.27*exp(-pow(abs(f-.765)*36.,2.));
color+=vec3(.06,.19,.32)*pow(f,1.8)+vec3(.67,.91,1.)*rim+vec3(.8,.92,1.)*a;
gl_FragColor=vec4(color,opacity);
#include <colorspace_fragment>
}`,
  })
  let shell = mesh(g, geo, glass)
  shell.renderOrder = 12
  shell.castShadow = false
  return shell
}
