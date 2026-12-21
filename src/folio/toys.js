import * as T from 'three'
import {
  group,
  mat,
  ball,
  cube,
  cyl,
  gold,
  line,
  star,
  glow,
  mesh,
  texture,
  ring,
  parcel,
  batch,
} from '../models.js'
import { PI, tau, V, stamp, tip, random } from '../studio.js'
import { fir, mountain, house, cut } from './paper.js'
import { note } from '../audio.js'
import { tracks, body } from '../rail/steel.js'
import { route, example, validate } from '../rail/path.js'
const audio = (n, d = 0.49, v = 0.07) => {
  if (Number(localStorage.winterVolume??.72) !== 0) note(n, d, v)
}
export function polar(root) {
  const p = group(root, 0, 0.12, 0),
    rand = random(147)
  for (let i = 0; i < 7; i++)
    mountain(
      p,
      -4 + i * 1.35,
      -1.8 - 0.12 * (i % 2),
      1.25,
      1.56 + rand() * 1.42,
      ['#3f6073', '#37546b', '#29495e'][i % 3],
    )
  for (const k of [-1, 1])
    for (let i = 0; i < 8; i++) fir(p, k * (3 + rand() * 1.64), 0, -1.58 + i * 0.535, 1.13 + rand() * 1.46)
  let pulse = 0
  const uniforms = { time: { value: 0 }, pulse: { value: 0 } }
  function veil(reflect) {
    const m = new T.ShaderMaterial({
      uniforms,
      transparent: !reflect,
      side: T.DoubleSide,
      depthWrite: reflect,
      vertexShader:
        'varying vec2 coord; void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 coord;uniform float time,pulse;
  void main(){vec2 v=coord;float t=time*.45;
   ${reflect ? 'v.y=1.-v.y;v.x+=.025*sin(v.y*110.+time*3.)+.011*sin(v.y*192.+t);' : ''}
   float s=v.x*8.+t;float wave=.5+.29*sin(s+1.7*sin(s*.7))+.16*cos(s*2.);
   float y=v.y-.21*wave;
   float f=smoothstep(.15,.35,y)*(1.-smoothstep(.35,.82,y));
   f*=.53+.3*pow(.5+.5*sin(s*22.+sin(4.*s)*3.),3.)+.18*sin(7.*s);
   vec3 col=mix(vec3(.04,.88,.61),vec3(.32,.54,1.),v.y+.21*sin(s));
   float flash=pulse*exp(-pow(8.*(abs(v.x-.5)-.63*(1.-pulse)),2.));
   col=mix(col,vec3(1.,.44,.23),pulse*.87)+flash;
   ${reflect ? 'gl_FragColor=vec4(vec3(.035,.135,.217)+col*f*.85+.018*sin(v.y*141.+t*8.),1.);' : 'gl_FragColor=vec4(col,f*smoothstep(0.,.21,v.x)*smoothstep(0.,.21,1.-v.x));'}
   }`,
    })
    const a = mesh(
      p,
      new T.PlaneGeometry(reflect ? 6.34 : 12, reflect ? 4.91 : 5.5),
      m,
      0,
      reflect ? 0.04 : 2.78,
      reflect ? 0.32 : -2.821,
    )
    if (reflect) a.rotation.x = -PI / 2
    a.castShadow = false
  }
  veil(false)
  veil(true)
  const moon = ball(p, '#ffeebc', -2.8, 3.53, -2.51, 0.427)
  glow(p, -2.8, 3.54, -2.51, 2.05, '#ffd876', 0.77)
  const placard = stamp(p, 5.1, 0.87, 0, 2.71, -0.4, () => {}, false)
  const point = new T.PointLight('#ff873e', 0, 9)
  point.position.set(0, 3, 0)
  p.add(point)
  function wish(text, beep = true) {
    const tex = placard.material.map,
      c = tex.image.getContext('2d')
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    c.font = 'bold 68px SimSun,serif'
    c.fillStyle = '#fff8c9'
    c.shadowColor = '#072c50'
    c.shadowBlur = 6
    c.textAlign = 'center'
    c.fillText(text, 384, 90, 722)
    tex.needsUpdate = true
    pulse = 1
    if (beep) audio(522, 1.2)
  }
  if (localStorage.snowWish) wish(localStorage.snowWish, false)
  return {
    root: p,
    wish,
    tick(dt, t) {
      uniforms.time.value = t
      pulse = Math.max(0, pulse - dt * 0.58)
      point.intensity = 25 * pulse
      uniforms.pulse.value = pulse
    },
  }
}
export function mechanism(root) {
  const p = group(root, 0, 0.136, 0)
  const melody = [0, 2, 4, 7, 5, 3, 4, 2, 1, 3, 6, 4, 2, 0]
  const pitches = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25]
  const keys = [],
    lights = [],
    positions = []
  const disc = group(p)
  const base = cyl(disc, '#713029', 0, 0.178, 0, 2.59, 2.69, 0.35, 96)
  for (const h of [0.079, 0.305, 0.374]) ring(disc, gold, 2.59, h, 0.033)
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14,
      k = group(disc, Math.cos(a) * 2, 0.647 + 0.21 * Math.sin(3 * a), Math.sin(a) * 2)
    k.rotation.y = -a
    k.rotation.x = 0.133 * Math.sin(a * 3)
    const m = mat(i % 2 ? '#c05c42' : '#418485', { metalness: 0.46, roughness: 0.3 })
    const bar = cube(k, m, 0, 0, 0, 1.11, 0.137, 0.682, 0.065)
    cyl(k, gold, 0, -0.205, 0, 0.095, 0.141, 0.396)
    for (const j of [-1, 1]) ball(k, gold, 0.392 * j, 0.08, 0, 0.055)
    keys.push(bar)
    lights.push(glow(k, 0, 0.242, 0, 1.63, '#ffbb42', 0))
    positions.push(k.position.clone().add(new V(0, 0.287, 0)))
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 4; i++) fir(p, k * (3.39 + 0.31 * i), 0.05, -1.92 + i * 0.96, 2.7 - i * 0.39)
    parcel(group(p, k * 3.11, 0, 1.42), '#af3432', gold, 0.81)
  }
  const center = group(p, 0, 0.36, 0)
  cyl(center, gold, 0, 0.66, 0, 0.072, 0.16, 1.36)
  star(center, 0, 1.96, 0, 0.55, gold)
  const marble = ball(p, mat('#ff9938', { metalness: 0.79, roughness: 0.18 }), 0, 0, 0, 0.206)
  let active=0,elapsed=0,flight=0,bpm=102,on=false,raw=[]
  const start=positions[0].clone(),end=start.clone(),kick=new Float32Array(14)
  marble.position.copy(start)
  function strike(i){
    audio(pitches[melody[i]], .83,.119)
    lights[i].material.opacity=.88
    keys[i].material.emissive.set('#ffab37')
    kick[i]=1
  }
  function leap(i,secs){
    start.copy(marble.position);end.copy(positions[i])
    active=i;elapsed=0;flight=secs
  }
  function tick(dt,t){
    if(flight){
      elapsed+=dt
      const u=Math.min(1,elapsed/flight)
      marble.position.lerpVectors(start,end,u)
      // 落点高度随琴板改变，重力与飞行时间决定抛物线的弓高。
      marble.position.y+=.5*17.6*elapsed*Math.max(0,flight-elapsed)
      marble.rotation.z-=dt*4
      if(u===1){
        const late=elapsed-flight
        flight=0;strike(active)
        if(on){leap((active+1)%14,60/bpm);elapsed=late}
      }
    }
    kick.forEach((v,j)=>{
      kick[j]*=Math.exp(-dt*16)
      keys[j].position.y=-.052*v
      keys[j].rotation.z=.048*v
    })
    const bounce=Math.max(...kick)*.09
    marble.scale.set(.206*(1+bounce),.206*(1-bounce),.206*(1+bounce))
    center.rotation.y=t*.8
    lights.forEach((l, j) => {
      l.material.opacity *= Math.exp(-dt * 6)
      keys[j].material.emissive.multiplyScalar(Math.exp(-dt * 5))
    })
  }
  return {
    root: p,
    keys,
    tick,
    marble,
    toggle() {
      on = !on
      if(on&&!flight){strike(active);leap((active+1)%14,60/bpm)}
      return on
    },
    tempo: (v) => (bpm = +v),
    hit(i) {
      leap(i,.27+marble.position.distanceTo(positions[i])*.045)
    },
    record() {
      raw = []
      on = false
    },
    key(i) {
      if (raw.length >= 14) raw = []
      melody[raw.length] = i
      leap(raw.length,.25)
      raw.push(i)
      localStorage.inkChime = JSON.stringify(melody)
      return raw.length
    },
    load() {
      try {
        let a = JSON.parse(localStorage.inkChime)
        if (a?.length === 14 && a.every((i) => pitches[i])) melody.splice(0, 14, ...a)
      } catch {}
    },
  }
}
export function puzzle(root) {
  const p = group(root, 0, 0.125, 0),
    colors = ['#a83030', '#237052', '#d49732', '#326aaa'],
    names = ['朱红', '松绿', '琥珀', '湖蓝'],
    tiles = []
  let target = [],
    wins = 0
  const parcels = [],
    floor = 0.19,
    display = group(p, 0, 0, 2.19)
  cube(display, '#663229', 0, 0.075, 0, 8.68, 0.146, 1.2, 0.047)
  cube(display, gold, 0, 0.146, 0, 8.6, 0.029, 1.13)
  for (let i = 0; i < 5; i++) cube(display, '#223e46', (i - 2) * 1.69, 0.168, 0, 1.61, 0.043, 0.99)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 2.38
    cyl(p, gold, x, 0.109, 0, 1.036, 1.131, 0.215, 48)
    const a = group(p, x, 1.265, 0)
    cube(a, '#63392b', 0, 0, 0, 1.68, 1.68, 1.68, 0.089)
    for (let j = 0; j < 4; j++) {
      let r = group(a)
      r.rotation.y = (j * PI) / 2
      cube(r, colors[j], 0, 0, 0.84, 1.54, 1.54, 0.088, 0.036)
      const starGroup = group(r, 0, 0, 0.91)
      star(starGroup, 0, 0, 0, 0.455, gold)
      for (let h = 0; h < j + 1; h++) ball(r, '#fff0bb', (h - j / 2) * 0.19, -0.627, 0.915, 0.056)
    }
    tiles.push({ a, n: 0 })
  }
  for (const k of [-1, 1]) fir(p, k * 4.23, 0, -1.56, 2.57)
  function order() {
    target = tiles.map(() => Math.floor(Math.random() * 4))
    if (target.every((a, i) => tiles[i].n % 4 === a)) target[0] = (target[0] + 1) % 4
    return (
      '第 '+(1+Math.floor(wins/5))+' 批 · '+(wins%5+1)+'/5　' +
      target.map((n) => '<i style="background:' + colors[n] + '"></i>' + names[n]).join('')
    )
  }
  function rotate(i) {
    tiles[i].n++
    audio(316 + i * 95)
    if (tiles.every((tile, j) => tile.n % 4 === target[j])) {
      if (wins % 5 === 0) for (const item of parcels.splice(0)) item.box.removeFromParent()
      for (let j = 0; j < 3; j++) {
        const box = group(display, -3.38 + 1.69 * (wins % 5) + (j - 1) * 0.496, 2.16 + 0.43 * j, 0)
        parcel(box, colors[target[j]], gold, 0.446)
        parcels.push({ box, v: 0, settled: false })
      }
      wins++
      if(wins%5===0){
       const book=JSON.parse(localStorage.noelBook||'{"tasks":[],"owned":{},"likes":[],"tickets":2}')
       book.batches=(book.batches||0)+1;book.tickets+=2;localStorage.noelBook=JSON.stringify(book)
       const prize=document.createElement('div');prize.className='order-prize';prize.textContent='第 '+book.batches+' 批发货成功 · 雪橇出发啦'
       document.querySelector('#controls').append(prize)
       for(let k=0;k<58;k++){const a=document.createElement('i');a.style.background=colors[k%4];prize.append(a)
        a.animate([{transform:'translate(0,0)'},{transform:'translate('+(Math.random()*600-300)+'px,'+(Math.random()*440-265)+'px) rotate(460deg)',opacity:0}],{duration:1800})}
       ;[523,659,784,1046].forEach((v,i)=>setTimeout(()=>audio(v),i*125))
       setTimeout(()=>prize.remove(),3100)
      }
      tip(wins % 5 ? '配色正确！装好 ' + wins + ' 份礼物' : '装满一排，下一单换新货架！')
      return order()
    }
  }
  return {
    root: p,
    tiles,
    order,
    rotate,
    tick(dt) {
      tiles.forEach((o) => (o.a.rotation.y += ((-o.n * PI) / 2 - o.a.rotation.y) * (1 - Math.exp(-dt * 11))))
      for (const item of parcels)
        if (!item.settled) {
          item.v -= 10.6 * dt
          item.box.position.y += item.v * dt
          if (item.box.position.y <= floor) {
            item.box.position.y = floor
            if (item.v < -4) audio(530 + 35 * item.box.position.x)
            item.v *= -0.21
            item.settled = item.v < 0.35
          }
        }
    },
  }
}
export function fair(root) {
  const p = group(root, 0, 0.12, 0),
    f = group(p, 0, 0.04, 0)
  let draft
  try {
    draft = JSON.parse(localStorage.railDraft || 'null')
  } catch {}
  const r = route(validate(draft?.points || []) ? draft.points : example())
  const rail = tracks(r)
  f.scale.setScalar(0.297)
  f.add(rail.root)
  const car = body()
  f.add(car)
  car.scale.setScalar(1.53)
  let a = 0
  for (let i = 0; i < 10; i++)
    ball(p, '#faf3df', Math.sin(i * 9) * 3.9, 2 + Math.sin(i) * 0.566, -2.32, 0.674, 0.298, 0.45)
  return {
    root:p,object:car,
    tick(dt) {
      a = (a + dt * 0.089) % 1
      const q = r.at(a)
      car.position.copy(q.p)
      car.quaternion.copy(q.q)
    },
  }
}
export function harbour(root) {
  const p = group(root, 0, 0.12, 0)
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader:
      'varying vec3 n; varying vec3 eye; void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);eye=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:
      'varying vec3 n;varying vec3 eye;void main(){vec3 v=normalize(eye);vec3 a=normalize(n);float F=pow(1.-abs(dot(a,v)),2.4);vec3 R=reflect(-v,a);float spec=smoothstep(.978,.998,dot(R,normalize(vec3(-.4,.8,.55))))+.56*smoothstep(.988,.999,dot(R,normalize(vec3(.7,.4,.1))));gl_FragColor=vec4(mix(vec3(.31,.72,.94),vec3(1.),spec+.37*F),.038+.51*F+.62*spec);}',
  })
  const bottle = group(p, 0, 1.88, 0)
  const shape = [
    [0, -4.46],
    [1.21, -4.46],
    [1.64, -4.21],
    [1.69, -3.66],
    [1.69, 2.43],
    [1.46, 2.88],
    [0.644, 3.59],
    [0.58, 4.16],
    [0.732, 4.19],
    [0.732, 4.48],
    [0.493, 4.48],
    [0.493, 3.76],
    [1.59, 2.4],
    [1.59, -3.86],
    [0, -4.27],
  ]
  mesh(
    bottle,
    new T.LatheGeometry(
      shape.map((q) => new T.Vector2(...q)),
      72,
    ),
    glass,
  ).rotation.z = -PI / 2
  cyl(bottle, '#c9884b', 4.62, 0, 0, 0.47, 0.51, 0.915).rotation.z = -PI / 2
  for (let x of [-3, 1.79]) cube(p, '#895639', x, 0.179, 0, 0.509, 0.32, 2.67, 0.07)
  const sea = mesh(
    bottle,
    new T.PlaneGeometry(6.91, 3.02, 54, 34),
    mat('#168f9e', { roughness: 0.23 }),
    -0.825,
    -0.457,
    0,
  )
  sea.rotation.x = -PI / 2
  const depths = mesh(
    bottle,
    new T.CylinderGeometry(1.561, 1.561, 6.94, 58, 1, false, 0.303, Math.PI - 0.606),
    mat('#0d7194', { transparent: true, opacity: 0.53, side: T.DoubleSide, depthWrite: false }),
    -0.83,
    0,
    0,
  )
  depths.rotation.z = -PI / 2
  for (const x of [-3, 1.79]) {
    const band = ring(bottle, gold, 1.7, 0, 0.036)
    band.rotation.set(0, PI / 2, 0)
    band.position.set(x, 0, 0)
  }
  for (const x of [-0.8, -0.18, 0.66, 1.38, 2.24]) glow(bottle, x, -0.95, 0.19, 0.68, '#24cafb', 0.33)
  const rand = random(67)
  const bubbles = Array.from({ length: 44 }, () =>
    ball(bottle, '#89dff1', rand() * 5.84 - 3.76, -1, rand() * 0.91, 0.018 + rand() * 0.019),
  )
  const keel = group(bottle, 0.62, -0.41, 0.13)
  cut(
    keel,
    [
      [-0.88, 0.135],
      [-0.61, -0.167],
      [0.52, -0.167],
      [0.82, 0.135],
    ],
    '#9d3c33',
    0.32,
  )
  cyl(keel, gold, 0, 0.8, 0, 0.022, 0.022, 1.46)
  for (let k of [-1, 1])
    cut(
      keel,
      [
        [k * 0.05, 0.281],
        [k * 0.05, k < 0 ? 1.52 : 1.26],
        [k * 0.65, 0.281],
      ],
      '#ffe7bc',
    )
  ball(bottle, '#448275', -2.66, -0.546, 0, 1.53, 0.44, 1.18)
  house(bottle, -2.54, -0.17, -0.047, 0.718)
  fir(bottle, -3.44, -0.26, -0.08, 1.22)
  fir(bottle, -1.74, -0.26, 0, 0.889)
  const shoal=Array.from({length:9},(_,i)=>{
    const fish=group(bottle)
    const tone=['#ffc35f','#ff7964','#77ead9'][i%3]
    ball(fish,tone,0,0,0,.119,.06,.05)
    cut(fish,[[-.08,0],[-.17,.055],[-.17,-.055]],tone,.018)
    ball(fish,'#16243f',.076,.015,.042,.013)
    return fish
  })
  for(let i=0;i<19;i++){
    const x=rand()*6.15-3.98, z=rand()*.62+.12
    const y=-Math.sqrt(1.52**2-z*z)
    ball(bottle,'#286689',x,y,z,.2,.14,.23)
    for(let j=-1;j<=1;j++)
      line(bottle,i%3?'#4ecbb0':'#fc7862',[[x,y,z],[x+j*.09,y+.18,z+.04],[x+j*.11+.04,y+.28+rand()*.21,z]],.023)
  }
  const tower=group(bottle,-3.37,-.26,.48)
  cyl(tower,'#ffffdb',0,.5,0,.13,.2,1)
  for(let y of [.29,.68])cyl(tower,'#aa3a2d',0,y,0,.202-y*.067,.216-y*.067,.16)
  cyl(tower,gold,0,1,0,.205,.205,.06)
  ball(tower,'#fff2a7',0,1.09,0,.124)
  cyl(tower,'#a43d38',0,1.26,0,0,.23,.21)
  const lamp=glow(tower,0,1.1,.12,1.24,'#ffcb66',.8)
  const stars=Array.from({length:25},()=>ball(bottle,'#ffebae',rand()*5.86-3.72,rand()*.8+.39,-.5-rand()*.41,.016))
  const pos = sea.geometry.attributes.position
  let spinning=false,speed=0,clock=0,ship=0
  const config={ship:54,fish:7,beacon:1,wind:100,scale:95,tide:90,sun:100,forest:3,...JSON.parse(localStorage.bottleEdit||'{}')}
  const light=new T.PointLight('#ffbd59',4,4);light.position.set(-1.8,.68,.98);bottle.add(light)
  const forest=Array.from({length:6},(_,i)=>fir(bottle,-3.53+i*.305,-.27,-.61+.12*Math.cos(i),.53+.18*(i%3)))
  let saveTimer
  const saveConfig=()=>{localStorage.bottleEdit=JSON.stringify(config)}
  function edit(key,value){
   config[key]=value;clearTimeout(saveTimer);saveTimer=setTimeout(saveConfig,120)
   forest.forEach((v,j)=>v.visible=j<config.forest)
   tower.visible=!!config.beacon
   shoal.forEach((f,j)=>f.visible=j<config.fish)
   keel.scale.setScalar(config.scale/100);light.intensity=config.sun*.058
  }
  edit('sun',config.sun)
  return {
    root: p,
    config,edit,keel,tower,saveConfig,spin() {
      spinning = !spinning
      return spinning
    },
    tick(dt, t) {
      speed+=((spinning?.42:0)-speed)*(1-Math.exp(-dt*3));p.rotation.y+=dt*speed;clock+=dt*config.wind/100;t=clock
      for (let i = 0; i < pos.count; i++)
        pos.setZ(
          i,
          config.tide*.00048 * Math.sin(pos.getX(i) * 5 + t * 2 + pos.getY(i)) + config.tide*.00022 * Math.cos(pos.getY(i) * 4 + t),
        )
      pos.needsUpdate = true
      sea.geometry.computeVertexNormals()
      keel.rotation.z = 0.069 * Math.sin(t * 2)
      keel.position.y = -0.41 + 0.049 * Math.sin(t * 1.3)
      ship+=(-.46+config.ship*.019+Math.sin(t*.62)*.17-ship)*(1-Math.exp(-dt*9))
      keel.position.x=ship
      lamp.material.opacity=.55+.35*Math.sin(t*2.8)
      stars.forEach((s,i)=>s.scale.setScalar(.017+.01*Math.sin(t*2+i*2.3)))
      shoal.forEach((s,i)=>{
        const a=t*(.38+.019*i)+i*2.4
        s.position.set(-.68+Math.sin(a)*(1.88+i*.11),-.8-.24*Math.sin(i+t*1.7),.67+.24*Math.cos(a))
        s.rotation.y=Math.atan2(.24*Math.sin(a),2*Math.cos(a))
        s.rotation.z=.13*Math.cos(t*3+i)
      })
      bubbles.forEach((b, i) => {
        b.position.y = -1.248 + ((t * 0.225 + i * 0.138) % 0.77)
      })
    },
  }
}

