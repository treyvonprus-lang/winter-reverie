import R from '@dimforge/rapier3d-compat'
import { state, position, terrain, height, objects, interior } from './world'
import { ball, white } from './models'
let world,
  bodies = new Map(),
  dust = [],
  dirty = false
export async function ready() {
  await R.init()
  reset()
}
export function reset() {
  if (!R.World) return
  world?.free()
  world = new R.World({ x: 0, y: -9.81, z: 0 })
  bodies.clear()
  world.createCollider(R.ColliderDesc.cuboid(4, 0.1, 4).setTranslation(0, -0.1, 0))
}
export function rebuildBalls() {
  if (!world) return
  reset()
  for (let o of state.objects) {
    if (o.parent || o.y > 0.01) continue
    if (o.kind === '雪球' && state.objects.some((a) => a.stack === o.id)) {
      world.createCollider(R.ColliderDesc.ball(o.s).setTranslation(o.x, o.s, o.z))
      continue
    }
    if (o.kind !== '雪球') {
      let r =
        ({ 木屋: 0.88, 圣诞树: 0.51, 雪人: 0.51, 路灯: 0.12, 礼物: 0.32, 松树: 0.32 }[o.kind] || 0) * o.s
      if (r) world.createCollider(R.ColliderDesc.cylinder(0.5, r).setTranslation(o.x, 0.5, o.z))
      continue
    }
    let body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(o.x, o.s, o.z)
        .setLinearDamping(3.6)
        .setAngularDamping(1.6)
        .setCcdEnabled(true),
    )
    let col = world.createCollider(R.ColliderDesc.ball(o.s).setRestitution(0.18).setDensity(1), body)
    bodies.set(o, { body, col, lastX: o.x, lastZ: o.z })
  }
}
// 水平弹簧推力，球的体积随实际接触路径增加
export function simulate(dt, drag) {
  if (!world || !bodies.size) return
  world.timestep = Math.max(0.001, Math.min(0.033, dt))
  for (let [o, { body }] of bodies)
    if (drag?.o === o && drag.roll && drag.to) {
      let v = body.linvel(),
        p = drag.to,
        x = p.x - o.x,
        z = p.z - o.z,
        f = Math.min(12, 5 / (Math.hypot(x, z) || 1))
      body.setLinvel({ x: x * f, y: v.y, z: z * f }, true)
    }
  world.step()
  for (let [o, b] of bodies) {
    let { body, col } = b,
      p = body.translation(),
      r = 2.57 - o.s,
      d = Math.hypot(p.x, p.z)
    if (d > r) {
      p.x *= r / d
      p.z *= r / d
      body.setTranslation(p, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }
    o.x = p.x
    o.z = p.z
    let dist = Math.hypot(o.x - b.lastX, o.z - b.lastZ)
    if (dist > 0.046) {
      o.s = Math.min(0.76, o.s + dist * 0.053)
      col.setRadius(o.s)
      state.strokes.push([o.x, o.z, o.s * 0.66, -0.024])
      if (state.strokes.length > 520) state.strokes.shift()
      b.lastX = o.x
      b.lastZ = o.z
      dirty = true
      for (let k = 0; k < 2; k++) {
        let a = ball(
          interior,
          white,
          p.x + (Math.random() - 0.5) * o.s * 2,
          0.09,
          p.z + (Math.random() - 0.5) * o.s * 2,
          0.024,
        )
        dust.push({ a, x: Math.random() - 0.5, y: 1 + Math.random(), z: Math.random() - 0.5 })
      }
    }
    position(o)
    let g = objects.get(o.id)
    if (g) g.children[0].quaternion.copy(body.rotation())
  }
  if (dirty && performance.now() - (simulate.last || 0) > 65) {
    terrain()
    dirty = false
    simulate.last = performance.now()
  }
  dust = dust.filter((b) => {
    let p = b.a.position
    p.x += b.x * dt
    p.y += (b.y -= dt * 7) * dt
    p.z += b.z * dt
    if (p.y < 0) b.a.removeFromParent()
    return p.y > 0
  })
}
