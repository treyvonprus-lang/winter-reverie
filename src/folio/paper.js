import * as T from 'three'
import {
  group,
  mesh,
  mat,
  texture,
  cube,
  cyl,
  ball,
  star,
  gold,
  glow,
  parcel,
  white,
  line,
  red,
  timber,
  batch,
  shade,
} from '../models.js'
import { PI, tau, V, random, stamp } from '../studio.js'
const spruce = '#145447',
  cranberry = '#a93432',
  night = '#203955',
  honey = '#ffc267',
  snow = '#fff7dc'
export function cut(g, points, color, depth = 0.035) {
  const a = new T.Shape(points.map((p) => new T.Vector2(...p)))
  return mesh(g, new T.ExtrudeGeometry(a, { depth, bevelEnabled: false }), color)
}
export function fir(g, x, y, z, h = 1, shade = spruce) {
  const f = group(g, x, y, z)
  f.scale.setScalar(h)
  const points = [
    [0, 1],
    [0.205, 0.58],
    [0.13, 0.61],
    [0.275, 0.33],
    [0.18, 0.36],
    [0.34, 0.055],
    [0, 0.12],
  ]
  for (const angle of [0, PI / 2]) {
    const fold = group(f)
    fold.rotation.y = angle
    for (const k of [1, -1]) {
      let a = group(fold)
      a.rotation.y = 0.23 * k
      cut(
        a,
        points.map(([x, y]) => [k * x, y]),
        shade,
        0.014,
      )
      for (const [i, w, level] of [
        [0, 0.2, 1],
        [1, 0.14, 0.6],
        [2, 0.16, 0.35],
      ]) {
        const s = i ? [0.13, 0.18][i - 1] : 0
        cut(
          group(a, 0, 0, 0.015),
          [
            [s, level],
            [s + w, level - (i ? 0.25 : 0.41)],
            [s + w * 0.73, level - (i ? 0.19 : 0.32)],
            [s + w * 0.58, level - (i ? 0.21 : 0.31)],
            [s + w * 0.33, level - (i ? 0.12 : 0.19)],
            [s, level - (i ? 0.04 : 0.12)],
          ].map(([x, y]) => [k * x, y]),
          snow,
          0.004,
        )
      }
    }
  }
  cyl(f, '#764231', 0, 0.07, 0, 0.045, 0.055, 0.14, 9)
  batch(f)
  return f
}
export function house(g, x, y, z, size, colour = cranberry, lights) {
  const h = group(g, x, y, z)
  h.scale.setScalar(size)
  const lit = mat(honey, { emissive: '#ff912b', emissiveIntensity: 1.6 })
  cut(
    group(h, 0, 0, -0.49),
    [
      [-0.72, 0],
      [-0.72, 1.13],
      [0, 1.83],
      [0.72, 1.13],
      [0.72, 0],
    ],
    colour,
    0.98,
  )
  cube(h, snow, 0, 0.05, 0, 1.55, 0.1, 1.16, 0.03)
  for (const k of [-1, 1]) {
    const roof = group(h, k * 0.401, 1.475, 0)
    roof.rotation.z = -k * 0.764
    cube(roof, night, 0, 0, 0, 1.22, 0.13, 1.28)
    cube(roof, snow, 0, 0.102, 0, 1.25, 0.101, 1.31, 0.024)
    cube(roof, honey, 0, -0.01, 0.648, 1.22, 0.055, 0.032)
    for (let i = 0; i < 5; i++) ball(roof, lit, -0.46 + i * 0.23, -0.09, 0.623, 0.039)
    for (const j of [0.4, 0.895]) {
      cube(h, '#4a2629', k * 0.465, j, 0.5, 0.3, 0.37, 0.05)
      cube(h, lit, k * 0.465, j, 0.53, 0.231, 0.32, 0.033)
      cube(h, snow, k * 0.465, j - 0.18, 0.58, 0.37, 0.058, 0.112)
      for (let a = 0; a < 2; a++)
        cube(h, colour, k * 0.465, j, 0.552, a ? 0.267 : 0.029, a ? 0.028 : 0.323, 0.024)
    }
    cube(h, honey, k * 0.677, 0.52, 0.505, 0.035, 1.02, 0.032)
  }
  cube(h, spruce, 0, 0.348, 0.53, 0.377, 0.667, 0.093)
  cube(h, lit, 0, 0.469, 0.587, 0.214, 0.19, 0.024)
  ball(h, gold, 0.11, 0.25, 0.59, 0.036)
  cube(h, colour, -0.46, 1.69, -0.22, 0.225, 0.553, 0.241)
  cube(h, snow, -0.46, 1.95, -0.22, 0.28, 0.117, 0.29)
  star(h, 0, 1.28, 0.509, 0.164, lit)
  const light = glow(h, 0, 0.711, 0.691, 1.94, '#ffab37', 0.35)
  lights?.push({ object: h, lit, light })
  return h
}
export function mountain(g, x, z, width, height, color) {
  const a = group(g, x, 0, z)
  cut(
    a,
    [
      [-width, 0],
      [-width * 0.45, height * 0.61],
      [-width * 0.38, height * 0.59],
      [0, height],
      [width * 0.27, height * 0.68],
      [width * 0.32, height * 0.71],
      [width, 0],
    ],
    color,
  )
  cut(
    group(a, 0, 0, 0.036),
    [
      [-width * 0.37, height * 0.58],
      [0, height],
      [width * 0.27, height * 0.68],
      [width * 0.12, height * 0.77],
      [width * 0.07, height * 0.68],
      [-width * 0.13, height * 0.78],
    ],
    snow,
  )
  return a
}
export function base(root) {
  const cover = mat('#762431', { roughness: 0.58 })
  const leaf = mat('#eed6a4')
  cube(root, cover, 0, -0.38, 0, 11.55, 0.21, 6.95, 0.086)
  cube(root, gold, 0, -0.294, 0, 11.43, 0.023, 6.85, 0.013)
  for (const k of [-1, 1]) {
    cube(root, leaf, k * 2.8, -0.15, 0, 5.6, 0.29, 6.6, 0.053)
    for (let i = 0; i < 5; i++)
      cube(
        root,
        i % 2 ? '#edd4a2' : '#fff1cc',
        k * 2.8,
        -0.25 + i * 0.05,
        0,
        5.61 + 0.02 * Math.sin(i),
        0.022,
        6.615 + 0.013 * i,
        0.009,
      )
    for (const z of [-1, 1]) cube(root, gold, 5.55 * k, -0.353, 3.24 * z, 0.48, 0.18, 0.49, 0.042)
    let sheet = new T.PlaneGeometry(5.62, 6.6, 42, 3)
    sheet.rotateX(-PI / 2)
    let pos = sheet.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) / 5.62) * k + 0.5
      pos.setY(i, 0.016 + Math.sin(Math.pow(u, 0.63) * PI) * 0.094)
    }
    sheet.computeVertexNormals()
    mesh(root, sheet, '#f4e3bc', k * 2.81, 0, 0)
    const rule = group(root)
    for (const z of [-3.05, 3.05]) cube(rule, '#b08f53', k * 2.92, 0.12, z, 4.89, 0.012, 0.016)
    cube(rule, '#b08f53', k * 5.36, 0.12, 0, 0.015, 0.012, 6.1)
    for (const z of [-3.05, 3.05]) star(rule, 5.35 * k, 0.134, z, 0.112, gold).rotation.x = -PI / 2
    batch(rule)
  }
  const ribbon = group(root, -1.72, -0.127, 3.11)
  const seam = stamp(
    root,
    0.85,
    6.59,
    0,
    0.119,
    0,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, 0)
      for (const [k, c] of [
        [0, '#74441800'],
        [0.43, '#74441836'],
        [0.5, '#5934137a'],
        [0.58, '#74441832'],
        [1, '#74441800'],
      ])
        g.addColorStop(k, c)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    },
    true,
    96,
  )
  cut(
    ribbon,
    [
      [-0.19, 0],
      [0.19, 0],
      [0.19, -1.5],
      [0, -1.28],
      [-0.19, -1.5],
    ],
    '#ad2534',
  ).rotation.x = -1.25
  const geo = new T.PlaneGeometry(5.58, 6.58, 46, 24),
    a = geo.attributes.position,
    orig = a.array.slice()
  const leafMesh = mesh(root, geo, mat('#fff0cd', { side: T.DoubleSide }), 0, 0.126, 0)
  leafMesh.visible = false
  // Integrate each paper strip along its local tangent to avoid horizontal stretching.
  return (turn, dir, bend) => {
    leafMesh.visible = turn > 0 && turn < 1
    if (!leafMesh.visible) return
    for (let j = 0; j <= 24; j++) {
      let x = 0,
        y = 0
      for (let i = 0; i <= 46; i++) {
        let index = j * 47 + i,
          u = i / 46
        const angle = PI * turn + Math.sin(turn * PI) * ((0.4 - u) * 0.98 + bend * (j / 24 - 0.5) * 0.57)
        if (i) {
          x += (Math.cos(angle) * 5.58) / 46
          y += (Math.sin(angle) * 5.58) / 46
        }
        a.setXYZ(index, dir * x, y, -orig[3 * index + 1])
      }
    }
    a.needsUpdate = true
    geo.computeVertexNormals()
  }
}
export function wintry(root) {
  const p = group(root, 0, 0.123, 0),
    lights = [],
    trees = [],
    rand = random(129)
  for (let i = 0; i < 6; i++)
    mountain(
      p,
      i * 1.53 - 3.72,
      -2.72 + i * 0.018,
      1.46,
      2.4 + rand() * 1.4,
      ['#446580', '#365473', '#63819a'][i % 3],
    )
  for (const [x, z, r, c] of [
    [-3.36, -0.82, 1.11, '#b84d39'],
    [-1.23, -1.54, 1.37, '#305875'],
    [1.03, -1.27, 1.49, '#ab3637'],
    [3.39, -1, 1.04, '#28645b'],
  ])
    house(p, x, 0, z, r, c, lights)
  const ground = group(p)
  for (let i = 0; i < 38; i++) {
    let x = rand() * 9.44 - 4.72,
      z = rand() * 4.43 - 2.32
    if (Math.abs(x) < 0.87 && z > 0) continue
    ball(ground, white, x, -0.007, z, 0.34 + rand() * 0.39, 0.05 + rand() * 0.07, 0.27 + rand() * 0.5)
  }
  for (let i = 0; i < 17; i++) {
    const z = 2.7 - i * 0.176
    cube(
      ground,
      i % 2 ? '#d0976a' : '#a6724d',
      0.29 * Math.sin(i * 0.42),
      0.058,
      z,
      0.88,
      0.042,
      0.161,
    ).rotation.y = 0.25 * Math.cos(i * 0.42)
  }
  batch(ground)
  for (const [x, z, h] of [
    [-4.64, -1.61, 2.66],
    [-4.46, 0.15, 2.24],
    [-3.65, 1.22, 1.67],
    [-2.45, -0.14, 1.31],
    [4.62, -0.4, 2.37],
    [4.13, 0.966, 1.73],
    [3.23, 1.6, 0.84],
    [2.38, -0.26, 1.54],
    [-3.1, 2.05, 0.89],
    [-0.28, -0.7, 1.63],
  ])
    trees.push(fir(p, x, 0.05, z, h))
  const pine = fir(p, 1.67, 0.065, 1.07, 2.87, '#0a493e')
  for (let i = 0; i < 31; i++) {
    let h = i / 39,
      a = i * 1.14,
      r = 0.87 * (1 - h)
    ball(p, i % 4 ? gold : red, 1.67 + r * Math.cos(a), 0.47 + h * 2.62, 1.07 + r * Math.sin(a), 0.063)
  }
  const top = star(p, 1.67, 2.96, 1.07, 0.292, gold)
  const shine = glow(p, 1.67, 2.94, 1.2, 1.53, '#ffb22d', 0.65)
  for (const [x, z, r] of [
    [-1.46, 1.14, 1.27],
    [1.67, 1.07, 1.6],
    [-2.25, 1.7, 0.92],
    [1.1, 1.91, 0.84],
    [2.1, 2, 0.96],
  ])
    shade(p, x, z, r, 0.094).material.opacity = 0.41
  const garland = []
  for (let i = 0; i < 68; i++) {
    const angle = i * 0.272,
      h = i / 68,
      d = 0.904 * (1 - h) + 0.04
    const pt = [1.67 + Math.cos(angle) * d, 0.42 + h * 2.38, 1.07 + Math.sin(angle) * d]
    garland.push(pt)
    if (i % 3 === 0) glow(p, ...pt, 0.33, '#ffbd39', 0.87)
  }
  line(p, gold, garland, 0.018)
  const presents = []
  for (const [x, z, w] of [
    [1.1, 1.91, 0.53],
    [2.08, 2, 0.49],
    [2.51, 1.89, 0.36],
    [-2.25, 1.7, 0.59],
  ]) {
    const f = group(p, x, 0.04, z)
    parcel(f, w === 0.49 ? spruce : red, gold, w)
    presents.push(f)
  }
  const s = group(p)
  cut(
    s,
    [
      [-0.74, 0.41],
      [-0.48, 0.07],
      [0.46, 0.08],
      [0.64, 0.44],
      [0.36, 0.24],
      [-0.42, 0.3],
    ],
    cranberry,
    0.42,
  )
  for (const z of [0.04, 0.4])
    line(
      s,
      gold,
      [
        [-0.63, 0, z],
        [0.54, 0, z],
        [0.77, 0.12, z],
        [0.68, 0.22, z],
      ],
      0.036,
    )
  parcel(group(s, -0.14, 0.28, 0.19), spruce, gold, 0.37)
  const dust = Array.from({ length: 34 }, () => ball(p, '#ffda78', 0, 0, 0, 0.024))
  let flight = 0
  function fly(a) {
    return new V(4.8 * Math.sin(a), 2.57 + 1.01 * Math.cos(a * 2) + 0.83, 0.41 + 1.57 * Math.cos(a))
  }
  function launch() {
    flight = 7.6
  }
  return {
    root: p,
    lights,
    trees,
    top,
    pine,
    presents,
    launch,
    tick(dt, t) {
      top.rotation.y = 0.52 * Math.sin(t * 1.45)
      shine.material.opacity = 0.49 + 0.22 * Math.sin(t * 2.57)
      flight = Math.max(0, flight - dt)
      s.visible = flight > 0
      const angle = (1 - flight / 7.6) * tau - PI / 2
      if (flight) {
        s.position.copy(fly(angle))
        s.rotation.y = angle
        s.rotation.z = -Math.sin(angle * 2) * 0.4
      }
      dust.forEach((a, i) => {
        a.visible = flight > 0
        if (flight) {
          a.position.copy(fly(angle - 0.023 * i))
          a.position.y -= i * 0.009 + Math.sin(i * 124) * i * 0.006
          a.scale.setScalar(0.042 * (1 - i / 40))
        }
      })
    },
  }
}
