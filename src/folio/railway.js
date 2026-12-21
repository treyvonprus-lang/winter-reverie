import * as T from 'three'
import { group, cube, ball, cyl, gold, mesh, line, batch, mat, glow, white } from '../models.js'
import { V, PI, random, clamp } from '../studio.js'
import { cut, house, fir, mountain } from './paper.js'
const red = '#aa3035',
  navy = '#1e425a',
  river = '#2f9da2'
export function valley(root) {
  const g = group(root, 0, 0.129, 0),
    land = group(g),
    rand = random(203)
  for (let i = -2; i <= 2; i++)
    mountain(land, i * 1.82, -2.61, 0.99, 2.1 + rand() * 1.21, ['#7c9f98', '#456983', '#8fa987'][Math.abs(i)])
  for (const [x, z, h] of [
    [-3.68, -0.97, 0.94],
    [-2.39, -1.43, 0.7],
    [2.2, -1.42, 1.19],
    [3.88, -0.98, 0.91],
  ])
    house(land, x, 0, z, h, x >= 3 ? '#e4af47' : red)
  for (let i = 0; i < 20; i++) {
    const x = (i % 2 ? -1 : 1) * (1.23 + rand() * 3.39)
    fir(
      land,
      x,
      0.01,
      i < 11 ? rand() * 0.6 - 0.31 : 1.94 + rand() * 0.48,
      0.57 + rand() * 1.08,
      i % 4 ? '#36684b' : '#bd6839',
    )
  }
  for (let side of [-1, 1]) ball(land, '#90ac58', side * 2.99, 0, 0.18, 2.11, 0.09, 2.44)
  const water = group(g)
  for (let i = 0; i < 22; i++) {
    const z = i * 0.238 - 2.51,
      x = 0.29 * Math.sin(i * 0.42)
    cube(water, river, x, 0.036, z, 1.39, 0.057, 0.32)
    for (let j = 0; j < 2; j++)
      cube(
        water,
        '#acdacf',
        x + rand() * 1.15 - 0.57,
        0.068,
        z + rand() * 0.13,
        0.066 + 0.15 * rand(),
        0.009,
        0.022,
      )
  }
  batch(water)
  const falls = group(g)
  cube(falls, '#42647e', 0, 0.697, -2, 0.978, 1.409, 0.68)
  cube(falls, river, 0, 0.71, -1.649, 0.68, 1.46, 0.062)
  const foam = Array.from({ length: 27 }, (_, i) =>
    ball(falls, white, (rand() - 0.5) * 0.67, 0, -1.598, 0.018, 0.105, 0.016),
  )
  const rail = group(g)
  const path = (x) => new V(x, 0.589 + 0.28 * Math.cos(x * 0.61), 0.871 + 0.46 * Math.sin(x * 1.3))
  for (let sign of [-1, 1])
    line(
      rail,
      '#71554a',
      Array.from({ length: 65 }, (_, i) =>
        path(i * 0.15 - 4.8)
          .add(new V(0, 0, 0.166 * sign))
          .toArray(),
      ),
      0.026,
    )
  for (let i = 0; i <= 64; i++) {
    const x = i * 0.15 - 4.8,
      p = path(x)
    cube(rail, '#ae6d3b', x, p.y - 0.071, p.z, 0.093, 0.085, 0.581).rotation.y = -Math.atan(
      0.6 * Math.cos(x * 1.3),
    )
    if (i % 5 === 0) {
      cube(rail, '#886549', x, p.y / 2 - 0.06, p.z, 0.138, p.y - 0.1, 0.411)
      cube(rail, '#d4a55f', x, p.y - 0.15, p.z, 0.25, 0.14, 0.64)
    }
  }
  batch(rail)
  const engine = []
  for (let i = 0; i < 3; i++) {
    const car = group(g),
      paint = i === 1 ? navy : red
    cube(car, '#452e2d', 0, 0.16, 0, 0.876, 0.101, 0.43)
    for (let j of [-1, 1])
      for (let s of [-1, 1]) {
        cyl(car, '#2c2730', j * 0.247, 0.123, s * 0.189, 0.124, 0.124, 0.083, 22).rotation.x = PI / 2
        cyl(car, gold, j * 0.247, 0.123, s * 0.24, 0.066, 0.066, 0.024).rotation.x = PI / 2
      }
    cube(car, paint, i ? 0 : -0.22, 0.416, 0, i ? 0.756 : 0.334, 0.427, 0.415, 0.019)
    cube(car, i ? red : navy, i ? 0 : -0.22, 0.657, 0, i ? 0.812 : 0.466, 0.082, 0.506, 0.022)
    for (let n = 0; n < (i ? 3 : 1); n++)
      cube(car, '#ffcf78', i ? -0.247 + n * 0.243 : -0.22, 0.471, 0, 0.152, 0.185, 0.427)
    if (!i) {
      cyl(car, red, 0.171, 0.343, 0, 0.17, 0.17, 0.509).rotation.z = PI / 2
      cyl(car, gold, 0.246, 0.577, 0, 0.092, 0.062, 0.225)
      ball(car, gold, 0.427, 0.364, 0, 0.067)
    }
    batch(car)
    engine.push(car)
  }
  // Retain a pencil outline while the material pigments travel with the engine.
  const chunks = []
  for (const item of [...land.children, rail]) {
    const strokes = []
    const colors = []
    item.traverse((node) => {
      if (!node.isMesh || node.material.transparent) return
      node.material = node.material.clone()
      const m = node.material
      colors.push([m, m.color.clone(), m.emissiveIntensity])
      if (node.geometry.attributes.position.count < 3800) {
        const wire = new T.LineSegments(
          new T.EdgesGeometry(node.geometry, 36),
          new T.LineBasicMaterial({ color: '#564b35', transparent: true, opacity: 0.57 }),
        )
        strokes.push(wire)
        node.add(wire)
      }
    })
    chunks.push({ colors, strokes, x: item === rail ? -4.9 : item.position.x })
  }
  const steam = Array.from({ length: 12 }, () => ball(g, '#f8eaca', 0, 0, 0, 0.069))
  let elapsed = 0,
    moving = true,
    front = 0,
    tail = 0
  const paper = new T.Color('#f9edca')
  function tick(dt, t) {
    if (moving) elapsed += dt
    const x = Math.min(4.69, elapsed * 0.785 - 4.69)
    if (x >= 4.69) moving = false
    engine.forEach((car, i) => {
      const X = x - i * 0.927
      car.visible = X >= -4.8
      car.position.copy(path(X))
      car.rotation.order = 'YXZ'
      car.rotation.y = -Math.atan(0.6 * Math.cos(X * 1.3))
      car.rotation.z = -0.165 * Math.sin(0.61 * X)
    })
    chunks.forEach(({ colors, strokes, x: at }) => {
      const k = clamp((x - at + 0.74) / 0.85, 0, 1)
      for (const [m, col, p] of colors) {
        m.color.lerpColors(paper, col, k)
        m.emissiveIntensity = p * k
      }
      for (const m of strokes) m.material.opacity = 0.52 * (1 - k)
    })
    foam.forEach((a, i) => {
      a.position.y = 1.42 - ((t * 1.47 + i * 0.173) % 1.32)
    })
    steam.forEach((a, i) => {
      const age = (i / 12 + elapsed * 0.7) % 1
      a.position.copy(engine[0].position)
      a.position.x += 0.26 - age * 0.96
      a.position.y += 0.73 + age * 1.38
      a.position.z += 0.12 * Math.cos(age * 8)
      a.scale.setScalar(0.12 * (1 - age) + 0.018)
    })
  }
  return {
    root: g,
    object: engine[0],
    tick,
    reset() {
      moving = true
      elapsed = 0
    },
    toggle() {
      if (elapsed > 11.93) elapsed = 0
      moving = !moving
      return moving
    },
  }
}
