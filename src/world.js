import * as T from 'three'
import { gsap } from 'gsap'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import {
  PI,
  TAU,
  V,
  group,
  mesh,
  mat,
  white,
  cyl,
  ball,
  shade,
  model,
  vessels,
  vessel,
  base,
  glow,
  texture,
} from './models'
export const canvas = document.querySelector('#world'),
  renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true }),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(30, 1, 0.1, 100),
  root = group(scene),
  interior = group(root),
  things = group(interior),
  shell = group(root),
  floor = group(interior),
  view = {
    mode: 'home',
    zoom: 1,
    yaw: 0,
    pitch: 0.157,
    spin: false,
    shake: 0,
    cx: 0.6,
    cy: 0.456,
    span: 7.72,
  }
const bg = new T.TextureLoader().load(window.winterNight || './night.png', resize)
bg.colorSpace = T.SRGBColorSpace
scene.background = bg
const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
scene.environment=pm.fromScene(room,.03,.1,100,{size:localStorage.winterQuality==='3'?256:128}).texture
pm.dispose();room.dispose()
scene.environmentIntensity = 0.32
let amb = new T.HemisphereLight(0xd8ecff, 0xa2a8ff, 1.32),
  key = new T.DirectionalLight(0xffe1bf, 2.21),
  edge = new T.DirectionalLight(0x80cfff, 1.22)
key.position.set(-4, 7, 4)
edge.position.set(2, 4, -6)
scene.add(amb, key, edge)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
key.castShadow = true
key.shadow.mapSize.set(1024, 1024)
key.shadow.normalBias = 0.012
key.shadow.bias = -0.0003
const target = new T.WebGLRenderTarget(1, 1, { samples: 2 }),
  uni = { buffer: { value: target.texture }, res: { value: new T.Vector2() }, opacity: { value: 1 } }
export let state = {
  title: '星夜小镇',
  type: 0,
  base: 0,
  weather: 2,
  flakes: 430,
  size: 1,
  wind: 0,
  light: 1,
  warm: 32,
  strokes: [],
  objects: [],
}
export const objects = new Map(),
  add = (kind, x, z, s = 1, rot = 0, opt = {}) => ({
    id: crypto.randomUUID?.() || Math.random().toString(36).slice(2),
    kind,
    x,
    z,
    s,
    rot,
    y: 0,
    ...opt,
  })
state.objects = [
  add('松树', -1.77, -0.85, 0.7, 0, { snow: 0.91 }),
  add('松树', 1.63, -1, 0.73, 0, { snow: 0.96 }),
  add('松树', 1.96, -0.22, 0.505, 0, { snow: 0.87 }),
  add('松树', -2.02, 0.14, 0.42, 0, { snow: 0.91 }),
  add('木屋', 1.112, -0.24, 0.94, -0.46),
  add('圣诞树', -0.537, 0.04, 1.055, 0.08, { snow: 0.45 }),
  add('雪人', 0.654, 1.42, 0.802, -0.23),
  add('路灯', -1.874, 0.892, 0.798),
  add('围栏', 1.866, 0.765, 0.675, -1.12),
  add('礼物', -1.193, 1.408, 0.977, 0.19),
  add('礼物', -0.548, 1.676, 0.777, -0.28, { color: '#217664' }),
  add('礼物', -1.47, 0.825, 0.68, -0.37, { color: '#fff0be', ribbon: '#ad1827' }),
]
let ground = mesh(floor, new T.CircleGeometry(2.634, 112, 94).rotateX(-PI / 2), white)
cyl(floor, white, 0, -0.142, 0, 2.633, 2.47, 0.255, 96)
for (let i = 0; i < 44; i++) {
  let a = (i * TAU) / 44
  ball(
    floor,
    white,
    2.455 * Math.cos(a),
    -0.07,
    2.455 * Math.sin(a),
    0.189,
    0.093 + Math.random() * 0.064,
    0.195,
  )
}
let contact = shade(root, 0, 0, 6.9, -1.035)
contact.material.opacity = 1
let dark = shade(root, 0, 0, 4.6, -1.036)
dark.material.opacity = 1
let local = new T.PointLight(0xff972b, 3.4, 4, 2)
interior.add(local)
export function height(x, z) {
  let h = 0.03 + 0.023 * Math.sin(4 * x) * Math.cos(z * 3)
  for (let [a, b, r, f] of state.strokes) {
    let d = ((x - a) ** 2 + (z - b) ** 2) / r ** 2
    if (d < 1) h += f * (1 - d) ** 2
  }
  return T.MathUtils.clamp(h, -0.17, 0.84)
}
export function terrain() {
  const spread=state.openField?1.56:1
  floor.scale.set(spread,1,spread)
  let geo = ground.geometry,
    pos = geo.attributes.position,
    cols = []
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      z = pos.getZ(i),
      y = height(x*spread, z*spread)
    pos.setY(i, y)
    let c = 1 + Math.min(0, y) * 2.65
    cols.push(c, c * 0.99 + 0.01, 1)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  if (!ground.material.vertexColors) {
    ground.material = white.clone()
    ground.material.vertexColors = true
  }
  pos.needsUpdate = true
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
}
export function position(o) {
  let g = objects.get(o.id)
  if (!g) return
  g.position.set(o.x, o.y + (o.parent ? 0 : height(o.x, o.z)) + (o.kind === '雪球' ? o.s : 0), o.z)
  g.rotation.y = o.rot
  g.scale.setScalar(o.s)
}
export function create(o) {
  let old = objects.get(o.id)
  if (old) {
    old.removeFromParent()
    dispose(old)
  }
  let g = model(o.kind==='木屋'?{...o,season:state.season}:o)
  objects.set(o.id, g)
  g.userData.id = o.id
  let parent = objects.get(o.parent) || things
  parent.add(g)
  if (!o.parent && !['雪球', '列车', '冰湖'].includes(o.kind))
    shade(g, 0, 0, o.kind === '木屋' ? 2.8 : 1.43, 0.037)
  position(o)
  for (let k of state.objects) if (k.parent === o.id) create(k)
}
function dispose(g) {
  g.traverse((a) => {
    if (a.isMesh && !['SphereGeometry', 'BoxGeometry'].includes(a.geometry.type)) a.geometry.dispose()
    if (a.isSprite) a.material.dispose()
  })
}
export function container() {
  dispose(shell)
  shell.clear()
  base(shell, state.type, state.base)
  vessel(shell, state.type, uni)
}
export function rebuild(data = state) {
  state = data
  dispose(things)
  things.clear()
  objects.clear()
  terrain()
  container()
  for (let o of state.objects) if (!o.parent) create(o)
  weather()
}
const skies=new Map()
function backdrop(k){
  if(k==null||k===3)return bg
  if(skies.has(k))return skies.get(k)
  const colors=[['#5b83a7','#ffe0d9','#aa7778','#75525f'],['#126394','#ffeec7','#459584','#184e4e'],['#793e53','#ffc776','#bf6530','#623542']][k]
  if(!colors)return bg
  const canvas=document.createElement('canvas')
  canvas.width=1440;canvas.height=940
  const ctx=canvas.getContext('2d'),sky=ctx.createLinearGradient(0,0,0,850)
  colors.forEach((v,i)=>sky.addColorStop([0,.63,.81,1][i],v))
  ctx.fillStyle=sky;ctx.fillRect(0,0,1440,940)
  const x=602+k*118
  const glow=ctx.createRadialGradient(x,317,54,x,317,370)
  glow.addColorStop(0,'#fff4c7');glow.addColorStop(.04,'#ffefb681');glow.addColorStop(1,'#ffe6b100')
  ctx.fillStyle=glow;ctx.fillRect(0,0,1440,940)
  for(let j=0;j<4;j++){
    ctx.beginPath();ctx.moveTo(0,940)
    for(let i=0;i<=1440;i+=6)ctx.lineTo(i,511+j*84+58*Math.sin(i*.008+j)+31*Math.cos(i*.019-j)+Math.sin(i*.82)*7)
    ctx.lineTo(1440,940);ctx.fillStyle=colors[j>1?3:2];ctx.globalAlpha=.39+j*.14;ctx.fill()
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;skies.set(k,map);return map
}
export function weather() {
  scene.background=backdrop(state.season)
  fitSky()
  ground.material.color.set(['#dbabc4','#8fbe70','#dca352','#ffffff'][state.season??3])
  amb.intensity = state.light * (state.season<3?.71:1) * [2.35, 1.18, 0.84, 1.42, 1.15, 2.08][state.weather]
  key.intensity = (state.season<3?1.05:1.36)*state.light
  key.color.setHSL(state.warm / 360, 0.96, 0.865)
  bg.colorSpace = T.SRGBColorSpace
  scene.backgroundIntensity = state.season<3?.88:[2.8, 1.38, 1, 1.1, 0.8, 2][state.weather]
  scene.fog = state.weather === 5 ? new T.FogExp2(0xd9eaff, 0.041) : null
  document.querySelector('#veil').style.background = state.season<3?'none':[
    '#8ccfff54',
    'linear-gradient(#ff816237,#ffa85251)',
    'none',
    'linear-gradient(140deg,#02ffd551,transparent,#b247ff36)',
    '#869ac840',
    '#ccdcee4d',
  ][state.weather]
}
export function layout(animate = true) {
  let w = innerWidth,
    h = innerHeight,
    phone = w < 760,
    home = view.mode === 'home',
    gift = view.mode === 'gift',
    edit = view.mode === 'edit'
  let cx = home && !phone ? 0.604 : 0.5,
    cy = home ? (phone ? 0.452 : 0.43) : edit ? (phone ? 0.372 : 0.424) : gift ? 0.479 : 0.5
  let size = home
    ? Math.min(w * (phone ? 0.91 : 0.533), h * (phone ? 0.454 : 0.605))
    : edit
      ? Math.min(w * (phone ? 0.97 : 0.626), h * (phone ? 0.508 : 0.603))
      : gift
        ? Math.min(w * 0.72, h * 0.58)
        : Math.min(w * 0.95, h * 0.91)
  gsap.to(view, {
    cx,
    cy,
    span: (h * (gift ? 4 : 6.55)) / size,
    zoom: 1,
    duration: animate ? 0.66 : 0,
    ease: 'power3.inOut',
    overwrite: true,
  })
  gsap.to(uni.opacity, { value: edit ? 0.11 : 1, duration: 0.65 })
}
export function resolution(r) {
  renderer.setPixelRatio(r)
  renderer.getDrawingBufferSize(uni.res.value)
  target.setSize(uni.res.value.x, uni.res.value.y)
}
function fitSky(){
  const map=backdrop(state.season)
  if(map===bg)return
  const ar=innerWidth/innerHeight/(1440/940)
  map.repeat.set(Math.min(1,ar),Math.min(1,1/ar))
  map.offset.set((1-map.repeat.x)/2,(1-map.repeat.y)/2)
}
function resize() {
  fitSky()
  let w = innerWidth,
    h = innerHeight
  renderer.setPixelRatio(Math.min(1.65, devicePixelRatio, Math.sqrt(3100000 / (w * h))))
  renderer.setSize(w, h, false)
  renderer.getDrawingBufferSize(uni.res.value)
  target.setSize(uni.res.value.x, uni.res.value.y)
  let ar = w / h / (1672 / 941)
  bg.repeat.set(Math.min(1, ar), Math.min(1, 1 / ar))
  bg.offset.set((1 - bg.repeat.x) / 2, (1 - bg.repeat.y) / 2)
  layout(false)
}
addEventListener('resize', resize)
export const ray = new T.Raycaster()
export function cast(e, list = [things]) {
  ray.setFromCamera(
    new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
    cam,
  )
  return ray
    .intersectObjects(list, true)
    .filter(
      (i) =>
        i.object.isMesh &&
        (i.object.geometry.type !== 'PlaneGeometry' || i.object.userData.paper) &&
        i.object.visible,
    )
}
export function hit(e) {
  let h = cast(e)[0],
    g = h?.object
  while (g && !g.userData.id) g = g.parent
  return { o: state.objects.find((o) => o.id === g?.userData.id), h }
}
export function point(e, y = 0) {
  ray.setFromCamera(
    new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
    cam,
  )
  let p = ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), -y), new V())
  return p || new V(0, y, -4)
}
export function shake() {
  view.shake = 1
  for (let a of mot) {
    a.vy = 1 + Math.random() * 6
    a.vx = Math.random() * 4 - 2
  }
}
const count = 1300,
  pos = new Float32Array(count * 3),
  mot = [],
  snowGeo = new T.BufferGeometry()
for (let i = 0; i < count; i++) {
  let v = new V().randomDirection().multiplyScalar(3.03 * Math.cbrt(Math.random()))
  pos.set([v.x, Math.max(0.12, 1.85 + v.y), v.z], 3 * i)
  mot.push({ vx: 0, vy: 0, s: 0.22 + Math.random() * 0.61 })
}
snowGeo.setAttribute('position', new T.BufferAttribute(pos, 3))
let snow = new T.Points(
  snowGeo,
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { size: { value: 1 },tint:{value:new T.Color()} },
    vertexShader: `uniform float size;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=size*(.25+fract(float(gl_VertexID)*.731))*16./-p.z;}`,
    fragmentShader: `uniform vec3 tint;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,1.-smoothstep(.14,.5,d));}`,
  }),
)
interior.add(snow)
let skyGeo = new T.BufferGeometry()
skyGeo.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    Array.from({ length: 2700 }, () => Math.random() * 36 - 18),
    3,
  ),
)
let sky = new T.Points(
  skyGeo,
  new T.PointsMaterial({
    map: texture(32, 32, (c) => {
      c.fillStyle = 'white'
      c.beginPath()
      c.arc(16, 16, 14, 0, TAU)
      c.fill()
    }),
    size: 0.035,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  }),
)
scene.add(sky)
function flakes(dt) {
  let n = Math.min(count, Math.round(state.flakes + view.shake * 650))
  snow.material.uniforms.tint.value.set(["#ffa6c9","#ffee87","#f89835","#f1fbff"][state.season??3])
  snowGeo.setDrawRange(0, n)
  snow.material.uniforms.size.value = state.size * renderer.getPixelRatio() * 4 * view.zoom
  sky.position.y = -(performance.now() * 0.00023) % 6
  for (let i = 0; i < n; i++) {
    let a = mot[i],
      j = 3 * i
    a.vy = Math.max(-a.s, a.vy - 4 * dt)
    a.vx *= 0.984
    pos[j + 1] += a.vy * dt
    pos[j] += (state.wind * 0.43 + a.vx) * dt
    let r = Math.sqrt(Math.max(0, 9.63 - pos[j] ** 2 - pos[j + 2] ** 2))
    if (pos[j + 1] > 1.85 + r) {
      a.vy = -a.s
      pos[j + 1] = 1.84 + r
    }
    if (pos[j + 1] < Math.max(0.08, 1.85 - r) || r < 0.12) {
      let t = Math.random() * TAU,
        l = Math.sqrt(Math.random()) * 3
      pos[j] = Math.cos(t) * l
      pos[j + 2] = Math.sin(t) * l
      pos[j + 1] = 1.85 + Math.sqrt(9.58 - l * l)
    }
  }
  snowGeo.attributes.position.needsUpdate = true
}
let last = performance.now()
export function start(update) {
  resize()
  if(document.body.dataset.page!=='gift')rebuild()
  else weather()
  renderer.setAnimationLoop((now) => {
    if (view.mode === "album") return
    if (document.querySelector('.modal') && !view.recording && now - last < 180) {
      update(0, now)
      return
    }
    let dt = Math.min(0.05, (now - last) / 1000)
    last = now
    let gift = view.mode === 'gift'
    view.spinRate=((view.spinRate||0)+((view.spin?.31:0)-(view.spinRate||0))*(1-Math.exp(-5*dt)))
    if(!gift)view.yaw+=dt*view.spinRate
    let dist = 16,
      y = gift ? 1.42 : state.openField ? 1.08 : 1.96 + (state.type === 1 ? 0.21 : state.type === 4 ? 0.13 : 0),
      a = view.yaw,
      p = view.pitch
    cam.fov =
      (360 / PI) *
      Math.atan(
        (view.span * (gift ? (view.shopping?1.43:1) : state.openField ? 1.31 : [1, 1.065, 1.03, 1.03, 1.062, 1,1.11,1.09,1.08][state.type])) / view.zoom / 2 / dist,
      )
    cam.position.set(
      dist * Math.sin(a) * Math.cos(p),
      y + dist * Math.sin(p),
      dist * Math.cos(a) * Math.cos(p),
    )
    cam.lookAt(0, y, 0)
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      (0.5 - view.cx) * innerWidth,
      (0.5 - view.cy) * innerHeight,
      innerWidth,
      innerHeight,
    )
    cam.updateMatrixWorld()
    root.visible = !gift
    scene.background=gift?bg:backdrop(state.season)
    sky.visible = !gift
    update(dt, now)
    if (!gift) {
      view.shake = Math.max(0, view.shake - dt * 0.66)
      root.rotation.z = Math.sin(now * 0.024) * view.shake * 0.105
      flakes(dt)
      local.intensity = 0
      for (let o of state.objects) {
        let g = objects.get(o.id)
        if (!g) continue
        if (o.kind === '木屋' && o.lit !== false) {
          local.position.copy(g.position).add(new V(0, 0.81, 0.99))
          local.intensity = 1.63
        }
        if (o.running) g.getObjectByName('train').rotation.y += dt * 0.63
        if (o.kind === '圣诞树' || o.path) {
          let j = 0
          g.traverse((a) => {
            if (a.isSprite) {
              let b = o.speed ?? 1
              a.material.opacity =
                a.userData.light *
                (o.power ?? 1) *
                (b ? 0.79 + 0.21 * Math.cos(now * 0.003 * b + (o.sync ? 0 : j++)) : 1)
              if (o.rainbow) a.material.color.setHSL((now * 0.00013 + j * 0.014) % 1, 1, 0.6)
            }
          })
        }
      }
      shell.visible = false
      renderer.setRenderTarget(target)
      renderer.render(scene, cam)
      renderer.setRenderTarget(null)
    }
    shell.visible = !state.openField
    renderer.render(scene, cam)
  })
}
// 素材栏缩略图与实际模型共用几何体
const cache = {}
export function thumb(k) {
  if (cache[k]) return cache[k]
  let sc = new T.Scene(),
    g = group(sc),
    c = new T.PerspectiveCamera(33, 1, 0.1, 40)
  sc.environment = scene.environment
  sc.environmentIntensity = 0.8
  sc.add(amb.clone(), key.clone())
  let t = vessels.indexOf(k)
  if (t !== -1) {
    base(g, t)
    let a = vessel(g, t, uni)
    a.material = new T.MeshPhysicalMaterial({
      color: '#9cdcff',
      transparent: true,
      opacity: 0.32,
      metalness: 0.4,
      roughness: 0.12,
      side: T.DoubleSide,
      depthWrite: false,
    })
    let p = model({ kind: '圣诞树', snow: 0.44 })
    p.scale.setScalar(0.88)
    g.add(p)
    cyl(g, white, 0, 0, 0, 2.6, 2.6, 0.29)
    let m = model({ kind: '雪人' })
    m.position.set(1, 0.05, 1)
    g.add(m)
  } else g.add(model({ kind: k, snow: 0.61 }))
  let box = new T.Box3().setFromObject(g),
    r = box.getSize(new V()),
    mid = box.getCenter(new V())
  g.position.sub(mid)
  c.position.set(0.35, 0.3, 2.07).multiplyScalar(Math.max(...r.toArray()))
  c.lookAt(0, 0, 0)
  let rt = new T.WebGLRenderTarget(152, 152, { samples: 4 })
  rt.texture.colorSpace = T.SRGBColorSpace
  renderer.setRenderTarget(rt)
  renderer.render(sc, c)
  let px = new Uint8Array(152 * 152 * 4)
  renderer.readRenderTargetPixels(rt, 0, 0, 152, 152, px)
  renderer.setRenderTarget(null)
  rt.dispose()
  let cn = document.createElement('canvas')
  cn.width = cn.height = 152
  let x = cn.getContext('2d')
  for (let i = 0; i < 152; i++)
    x.putImageData(new ImageData(new Uint8ClampedArray(px.buffer, i * 608, 608), 152, 1), 0, 151 - i)
  dispose(g)
  return (cache[k] = cn.toDataURL())
}
