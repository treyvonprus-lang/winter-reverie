import {satin} from './presents'
import * as T from 'three'
import { gsap } from 'gsap'
import {
  group,
  cube,
  mesh,
  ball,
  texture,
  mat,
  gold,
  glow,
  model,
  shade,
  line,
  PI,
  V,
  white,
  cyl,
  ring,
  timber,
} from './models'
import { scene, view, cast, ray } from './world'
import { rustle, note } from './audio'
export const papers = ['圣诞印花', '牛皮纸', '哑光纸', '金属箔', '半透明纸'],
  prizes = ['冰晶', '雪人', '木屋', '圣诞树', '麋鹿', '列车','抱抱熊','姜饼人','兔子']
export const pack = {
  paper: 0,
  color: '#ae142c',
  ribbon: '#ffd387',
  width: 0.31,
  shape: 1,
  prize: 1,
  msg: '愿你今夜有好梦',
  name: '',
  pattern: 0,
  bow: 0,
}
function print() {
  return texture(1024, 1024, (c, w, h) => {
    c.fillStyle = pack.paper === 1 ? '#ad7141' : pack.color
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 79000; i++) {
      c.fillStyle = Math.random() > 0.5 ? '#ffffff16' : '#00000018'
      c.fillRect(Math.random() * w, Math.random() * h, Math.random() * 3, 1)
    }
    for (let i = 0; i < 11; i++)
      for (let j = 0; j < 11; j++) {
        c.save()
        c.translate(i * 102 + (j % 2) * 51, j * 102)
        c.rotate((i + j) * 0.36)
        c.fillStyle = c.strokeStyle = '#ffe6a8'
        c.lineWidth = 3
        if (pack.pattern === 2 || pack.paper === 2) {
          c.beginPath()
          c.arc(0, 0, 5, 0, 7)
          c.fill()
        } else if ((i + j) % 3 === 0 || pack.pattern === 1) {
          for (let s = 0; s < 4; s++) {
            c.beginPath()
            c.moveTo(0, 32)
            c.lineTo(-4, 4)
            c.lineTo(4, 4)
            c.fill()
            c.rotate(PI / 2)
          }
        } else {
          for (let a = 0; a < 6; a++) {
            c.beginPath()
            c.moveTo(0, 0)
            c.lineTo(0, 28)
            c.moveTo(-8, 23)
            c.lineTo(0, 15)
            c.lineTo(8, 23)
            c.stroke()
            c.rotate(PI / 3)
          }
        }
        c.restore()
      }
  })
}
// 每个面拥有独立的三角索引与结构约束。切开时从索引中剔除三角形，并复制真实顶点为自由碎片。
export function openGift(status, reveal) {
  const g = group(scene),
    paper = group(g),
    box = group(g),
    lid = group(g, 0, 2.15, 0),
    ribbon = group(g),
    faces = [],
    debris = [],
    grabs = new Map(),
    n = 26,
    N = n + 1,
    H = 2.4,
    X = 1.52 * pack.shape,
    Z = 1.52
  let amount = 0,
    done = false,
    unwrapped = false,
    loose = false,
    rotate = false,
    light = 0,
    last = 0
  let kind = pack.paper,
    stiff = [1, 1.44, 0.91, 1.27, 0.64][kind],
    fabric = new T.MeshPhysicalMaterial({color:pack.ribbon,roughness:.79,metalness:0,sheen:1,sheenColor:new T.Color('#fff3d8'),sheenRoughness:.57,bumpScale:.014,bumpMap:texture(256,256,c=>{c.fillStyle='#888';c.fillRect(0,0,256,256);for(let i=0;i<256;i+=3){c.fillStyle='#eee';c.fillRect(0,i,256,1);c.fillStyle='#656565';c.fillRect(i,0,1,256)}})}),
    map = print(),
    outer = mat('white', {
      map,
      side: T.FrontSide,
      roughness: kind === 3 ? 0.18 : 0.6,
      metalness: kind === 3 ? 0.66 : 0.09,
      transparent: kind === 4,
      opacity: kind === 4 ? 0.69 : 1,
      bumpMap: map,
      bumpScale: 0.008,
    }),
    inner = mat('#ffdfba', { side: T.BackSide })
  let velvet = mat(['#125451','#5d2636','#243e61','#63371e','#7b3856','#185952'][pack.variant||0], {roughness:.78}),
    ivory = mat(['#ffe7c5','#ffc8bf','#c7def6','#ffdda3','#ffe3ed','#a3e0c7'][pack.variant||0])
  shade(g, 0, 0, 5, 0.005)
  cyl(g, white, 0, -0.112, 0, 4.53, 4.54, 0.22, 100)
  cyl(g, timber, 0, -0.48, 0, 4.54, 4.78, 0.56, 100)
  ring(g, gold, 4.58, -0.27, 0.048)
  ring(g, gold, 4.74, -0.68, 0.042)
  cube(box, velvet, 0, 0.14, 0, 2 * X - 0.22, 0.23, 2 * Z - 0.22, 0.03)
  for (let s of [-1, 1]) {
    cube(box, velvet, s * (X - 0.17), 1, 0, 0.11, 1.96, 2 * Z - 0.22, 0.028)
    cube(box, velvet, 0, 1, s * (Z - 0.17), 2 * X - 0.22, 1.96, 0.108, 0.028)
    for (let y of [0.23, 0.29, 1.73]) {
      cube(box, gold, s * (X - 0.105), y, 0, 0.015, 0.029, 2 * Z - 0.23)
      cube(box, gold, 0, y, s * (Z - 0.105), 2 * X - 0.23, 0.029, 0.015)
    }
  }
  cube(lid, ivory, 0, 0, 0, 2 * X - 0.1, 0.395, 2 * Z - 0.1, 0.055)
  cube(lid, gold, 0, -0.106, 0, 2 * X - 0.089, 0.038, 2 * Z - 0.086)
  for (let i = 0; i < 40; i++) {
    let x = (Math.random() - 0.5) * X * 1.5,
      z = (Math.random() - 0.5) * Z * 1.5
    line(
      box,
      i % 2 ? ivory : gold,
      [
        [x, 1.42, z],
        [x + 0.16, 1.58, z + 0.13],
        [x - 0.1, 1.69, z - 0.06],
        [x + 0.08, 1.73, z],
      ],
      0.023,
    )
  }
  let surprise = model({ kind: prizes[pack.prize], snow: 0.62 }),
    bulb = glow(g, 0, 2, 0, 4, '#ffad4a', 0)
  const glowLight=new T.PointLight('#ffbc60',0,5)
  glowLight.position.set(0,2.38,.12)
  g.add(glowLight,surprise)
  if(pack.variant%2===0)for(let k=0;k<4;k++){
    const x=(k%2?1:-1)*(X-.235),z=(k<2?1:-1)*(Z-.235)
    ball(lid,gold,x,.204,z,.079,.032,.079)
    cube(box,gold,x,1.03,Math.sign(z)*(Z-.104),.075,1.84,.024,.009)
  }
  const magic=group(g,0,2.05,0);magic.visible=false
  for(let i=0;i<42;i++){
    const a=i*2.4
    glow(magic,Math.cos(a)*(.6+i%8*.12),i%12*.2,Math.sin(a)*(.6+i%7*.13),.09+i%5*.069,'#ffdf8c',.98)
  }
  surprise.position.y = 1.45
  surprise.scale.setScalar(0.09)
  let rib = pack.width
  for (let i of [-1, 1]) {
    cube(ribbon, fabric, i * (X + 0.021), H / 2, 0, 0.028, H, rib, 0.012)
    cube(ribbon, fabric, 0, H / 2, i * (Z + 0.021), rib, H, 0.028, 0.012)
  }
  cube(ribbon, fabric, 0, H + 0.025, 0, 2 * X + 0.08, 0.034, rib, 0.015)
  cube(ribbon, fabric, 0, H + 0.049, 0, rib, 0.031, 2 * Z + 0.071, 0.014)
  let bow=satin(group(ribbon,0,H+.085,0),pack.ribbon,rib)
  if(pack.bow){const extra=satin(bow,pack.ribbon,rib,.75);extra.rotation.y=.76;extra.position.y=.09}
  function sheet(x, y, z, rx, ry, w, h) {
    let frame = group(paper, x, y, z)
    frame.rotation.set(rx, ry, 0)
    let geo = new T.PlaneGeometry(w, h, n, n),
      a = geo.attributes.position,
      links = [],
      nodes = []
    for (let i = 0; i < a.count; i++) {
      let p = new V().fromBufferAttribute(a, i)
      if (i % N && i % N < n && i >= N && i < n * N) {
        p.x += (Math.random() - 0.5) * 0.052
        p.y += (Math.random() - 0.5) * 0.051
        p.z = Math.random() * 0.011
      }
      nodes.push({ p, prev: p.clone(), rest: p.clone(), curl: 0, alive: true })
      for (let j of [i % N ? i - 1 : -1, i - N])
        if (j >= 0) links.push([nodes[i], nodes[j], p.distanceTo(nodes[j].p)])
    }
    let f = { frame, geo, a, nodes, links, indices: Array.from(geo.index.array), w, h }
    f.mesh = mesh(frame, geo, outer)
    f.mesh.userData.paper = true
    mesh(frame, geo, inner)
    faces.push(f)
  }
  for (let i = 0; i < 4; i++)
    sheet(
      Math.sin((i * PI) / 2) * X,
      H / 2,
      Math.cos((i * PI) / 2) * Z,
      0,
      (i * PI) / 2,
      i % 2 ? Z * 2 : X * 2,
      H,
    )
  sheet(0, H, 0, -PI / 2, 0, 2 * X, 2 * Z)
  function detach(f, idx) {
    if (!idx.length) return
    let geo = new T.BufferGeometry(),
      pos = [],
      uv = [],
      mid = new V()
    for (let i of idx) {
      let p = f.nodes[i].p
      pos.push(p.x, p.y, p.z)
      mid.add(p)
      uv.push(f.geo.attributes.uv.getX(i), f.geo.attributes.uv.getY(i))
    }
    mid.divideScalar(idx.length)
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.translate(-mid.x, -mid.y, 0)
    geo.computeVertexNormals()
    let a = group(g)
    a.position.copy(f.frame.localToWorld(mid.clone().setZ(0.095)))
    a.quaternion.copy(f.frame.quaternion)
    mesh(a, geo, outer)
    mesh(a, geo, inner)
    let vel = new V(0, 0, 1).applyQuaternion(a.quaternion).multiplyScalar(1.5 + Math.random())
    vel.y += Math.random() * 1.25
    vel.x += Math.random() - 0.5
    vel.z += Math.random() - 0.5
    if (a.position.y > H && Math.abs(a.position.z) < Z) vel.z += Math.sign(a.position.z || 1) * 2.3
    debris.push({ a, vel, phase: Math.random() * 12 })
    if (debris.length > 110) {
      let b = debris.shift()
      b.a.children[0].geometry.dispose()
      b.a.removeFromParent()
    }
  }
  function cut(f, p, q) {
    let idx = [],
      out = [],
      d = q.clone().sub(p),
      den = d.lengthSq() || 1
    for (let i = 0; i < f.indices.length; i += 3) {
      let tr = f.indices.slice(i, i + 3),
        c = new V()
      tr.forEach((j) => c.add(f.nodes[j].rest))
      c.multiplyScalar(1 / 3)
      let t = T.MathUtils.clamp(c.clone().sub(p).dot(d) / den, 0, 1)
      if (c.distanceTo(d.clone().multiplyScalar(t).add(p)) < 0.29 / stiff + 0.094 * Math.random()) {
        out.push(...tr)
        tr.forEach((j) => (f.nodes[j].curl = 0.09 + Math.random() * 0.12))
      } else idx.push(...tr)
    }
    if (!out.length) return
    // 清除失去邻接的孤立小片
    let count = new Uint16Array(N * N)
    idx.forEach((j) => count[j]++)
    for (let i = idx.length - 3; i >= 0; i -= 3)
      if (count[idx[i]] + count[idx[i + 1]] + count[idx[i + 2]] <= 7) out.push(...idx.splice(i, 3))
    amount += out.length / (n * n * 6 * 1.02)
    detach(f, out)
    f.indices = idx
    f.geo.setIndex(idx)
    let keep = new Set(idx)
    f.nodes.forEach((a, i) => (a.alive = keep.has(i)))
    if (performance.now() - last > 42) {
      rustle(0.9 + d.length() * 3, stiff)
      last = performance.now()
    }
    status('沿任意方向撕开 · ' + Math.min(100, Math.floor(amount * 100)) + '%')
    if (amount >= 1 && !unwrapped) {
      unwrapped = true
      for (let a of faces) {
        for (let j = 0; j < a.indices.length; j += 330) detach(a, a.indices.slice(j, j + 330))
        a.geo.setIndex([])
      }
      paper.visible = false
      release()
      rustle(2, 1, 0.38)
      navigator.vibrate?.(18)
      status('抓住内盒的盖子，向上提起')
    }
  }
  function release() {
    if (loose) return
    loose = true
    gsap.to(ribbon.position, { x: 4, y: -2.13, duration: 0.83 })
    gsap.to(ribbon.rotation, { z: -0.87, duration: 1 })
    rustle(0.66, 0.54, 0.32)
  }
  function down(e) {
    let h = cast(e, [
      ...(unwrapped ? [lid] : [...(!loose ? [ribbon] : []), ...faces.map((f) => f.mesh)]),
    ])[0]
    let f = faces.find((f) => f.mesh === h?.object)
    if (!rotate && !h && !unwrapped && cast(e, [box, lid]).length) return
    let kind = rotate || !h ? 'turn' : unwrapped ? 'lid' : f ? 'paper' : 'ribbon'
    let p = f?.frame.worldToLocal(h.point.clone()).setZ(0)
    grabs.set(e.pointerId, { kind, f, p, q: p, start: e, yaw: view.yaw, pitch: view.pitch })
    if (f) rustle(0.53, stiff)
  }
  function move(e) {
    let a = grabs.get(e.pointerId)
    if (!a) {
      let h = cast(
        e,
        faces.map((f) => f.mesh),
      )[0]
      outer.emissive.setHex(h ? 0x200805 : 0)
      return
    }
    let dx = e.clientX - a.start.clientX,
      dy = e.clientY - a.start.clientY,
      r = Math.hypot(dx, dy),
      unit = Math.min(innerWidth, innerHeight) / 6.5
    if (a.kind === 'turn') {
      view.yaw = a.yaw - dx * 0.01
      view.pitch = T.MathUtils.clamp(a.pitch + dy * 0.009, 0.055, 1.48)
      return
    }
    if (a.kind === 'ribbon' && !loose) {
      bow.scale.x = 1 + r / unit
      bow.rotation.z = (-dy / unit) * 0.4
      ribbon.position.x = (dx / unit) * 0.33
      ribbon.position.y = (-dy / unit) * 0.2
      if (r > unit * 0.75) release()
      return
    }
    if (a.kind === 'lid' && !done) {
      let amount = T.MathUtils.clamp(-dy / unit, 0, 1.7)
      lid.position.y = 2.15 + amount
      lid.rotation.z = amount * 0.092
      bulb.material.opacity = amount * 0.7
      surprise.position.y = 1.5 + amount * 0.32
      if (amount > 1.04) {
        done = true
        for(const {a} of debris)gsap.to(a.scale,{x:0,y:0,z:0,duration:.65,delay:Math.random()*.4})
        gsap.to(ribbon.scale,{x:0,y:0,z:0,duration:.54})
        magic.visible=true;gsap.from(magic.scale,{y:0,duration:.78,ease:'power3.out'})
        gsap.to(magic.rotation,{y:5,duration:7})
        gsap.fromTo(glowLight.position,{y:1.95},{y:3.2,duration:1.1,ease:"power2.out"})
        gsap.to(lid.position, { x: 9, y: 7.5, duration: 0.7 })
        gsap.to(lid.rotation, { z: 0.98 })
        gsap.to(surprise.scale, { x: 1, y: 1, z: 1, duration: 0.85 })
        gsap.to(surprise.position, { y: 2.09, duration: 0.88 })
        rustle(0.48, 0.5, 0.38)
        ;[523, 659, 784, 1046].forEach((n, i) => setTimeout(() => note(n, 1.1), i * 130))
        reveal(prizes[pack.prize])
      }
      return
    }
    if (a.kind !== 'paper' || unwrapped) return
    let f = a.f
    cast(e, [])
    let normal = new V(0, 0, 1).applyQuaternion(f.frame.quaternion),
      q = ray.ray.intersectPlane(
        new T.Plane().setFromNormalAndCoplanarPoint(normal, f.frame.position),
        new V(),
      )
    if (!q) return
    q = f.frame.worldToLocal(q).setZ(0)
    a.pull = q.clone().sub(a.p).clampLength(0, 0.38)
    if (r > unit * 0.18 * stiff) {
      cut(f, a.q, q)
      a.q = q
      a.p = q
    }
  }
  function up(e) {
    let a = grabs.get(e.pointerId)
    if (a?.kind === 'lid' && !done) {
      gsap.to(lid.position, { y: 2.15 })
      gsap.to(lid.rotation, { z: 0 })
      bulb.material.opacity = 0
    }
    if (a?.kind === 'ribbon' && !loose) {
      gsap.to(bow.scale, { x: 1 })
      gsap.to(ribbon.position, { x: 0, y: 0 })
    }
    grabs.delete(e.pointerId)
  }
  // Verlet 位置更新，断口边缘失去面内约束后卷起，保留与盒面接触。
  function tick(dt, t) {
    glowLight.intensity=done?3.2+1.1*Math.sin(t*.0027):bulb.material.opacity*7
    if(done)surprise.position.y=2.09+.06*Math.sin(t*.0027)
    if (!unwrapped)
      for (let f of faces) {
        let active = [...grabs.values()].filter((a) => a.f === f)
        for (let b of f.nodes) {
          if (!b.alive) continue
          let v = b.p.clone().sub(b.prev).multiplyScalar(0.76)
          b.prev.copy(b.p)
          b.p.add(v).lerp(b.rest, b.curl ? 0.09 : 0.27)
          b.p.z += b.curl * 0.11
          b.p.y -= b.curl * 0.046
          for (let a of active) {
            let d = b.rest.distanceTo(a.p)
            if (d < 0.76) {
              let k = (1 - d / 0.76) ** 2
              b.p.z += k * (0.078 + 0.15 * Math.sin(d * 31 + t * 0.004) ** 2)
              if (a.pull) b.p.addScaledVector(a.pull, 0.47 * k)
            }
          }
          b.p.z = Math.max(0, b.p.z)
        }
        for (let j = 0; j < 2; j++)
          for (let [a, b, l] of f.links) {
            if (!a.alive || !b.alive) continue
            let v = b.p.clone().sub(a.p),
              k = (1 - l / Math.max(0.001, v.length())) * 0.32
            a.p.addScaledVector(v, k)
            b.p.addScaledVector(v, -k)
          }
        f.nodes.forEach(({ p }, i) => f.a.setXYZ(i, p.x, p.y, p.z))
        f.a.needsUpdate = true
        f.geo.computeVertexNormals()
      }
    for (let b of debris) {
      if (b.rest) continue
      let { a, vel } = b
      vel.y -= 6 * dt
      vel.x += Math.sin(t * 0.01 + b.phase) * dt
      a.position.addScaledVector(vel, dt)
      a.rotation.x += dt * 3
      a.rotation.z += dt * 2
      let p = a.position
      if (Math.abs(p.x) < X && Math.abs(p.z) < Z && p.y < H && p.y > 0.1) {
        if (Math.abs(p.z) > Math.abs(p.x)) p.z = Math.sign(p.z) * Z
        else p.x = Math.sign(p.x) * X
      }
      if (p.y <= 0.05) {
        p.y = 0.05
        b.rest = true
        a.rotation.set(-PI / 2, 0, b.phase)
        if (debris.length < 20) rustle(0.085)
      }
    }
    if (done) surprise.rotation.y += dt * 0.62
  }
  return {
    down,
    move,
    up,
    tick,
    turn() {
      rotate = !rotate
      return rotate
    },
    dispose() {
      g.removeFromParent()
      map.dispose()
      fabric.bumpMap?.dispose();fabric.dispose()
      g.traverse((a) => {
        if (a.geometry && !['SphereGeometry', 'BoxGeometry'].includes(a.geometry.type))
          a.geometry.dispose()
      })
    },
  }
}
