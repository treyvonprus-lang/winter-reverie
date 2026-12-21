import assert from 'node:assert/strict'
import { Server } from 'socket.io'
import { io as client } from 'socket.io-client'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { rooms } from '../rooms.mjs'
import bank from '../src/detective/cards.mjs'
import { six, choose, safe, testimony, modes } from '../src/detective/rules.mjs'
process.env.NOEL_DB = ':memory:'
const http = createServer(),
  io = new Server(http)
rooms(io)
http.listen(0, '127.0.0.1')
await once(http, 'listening')
const url = 'http://127.0.0.1:' + http.address().port
const sockets = []
const until = async (test) => {
  for (let i = 0; i < 200; i++) {
    if (test()) return
    await wait(16)
  }
  throw Error('超时 ' + test)
}
async function join(name, code, old, fail = false) {
  const s = client(url, { forceNew: true })
  sockets.push(s)
  s.on('identity', (token) => (s.token = token))
  s.on('case:seat', (seat) => (s.seat = seat.seat))
  s.on('case:state', (n) => (s.n = n))
  s.events = []
  s.onAny((ev, data) => {
    if (ev.startsWith('case:')) s.events.push([ev, data])
  })
  s.emit('identify', { name, token: old?.token })
  s.emit('case:join', { name, code, seat: old?.seat })
  await until(() => (fail ? s.events.some((e) => e[0] === 'case:error') : s.n))
  return s
}
const start = { cat: '中国神话', level: '普通', duration: 60 }
const stroke = { cmd: 'new', p: [180, 270], c: '#ab3257', w: 15, tool: '铅笔' }
try {
  let recent = []
  for (let i = 0; i < 95; i++) {
    const target = choose(bank, '全部随机', recent)
    assert(!recent.some(id=>bank.find(c=>c.id===id)?.name===target.name))
    recent = [target.id, ...recent].slice(0, 20)
  }
  for (const c of bank) {
    for (const m of modes) assert(safe(testimony(c, m).join(''), c))
    const pack = six(bank, c, c.category)
    assert.equal(new Set(pack).size, 6)
    assert(pack.includes(c))
  }
  console.log(bank.length+' 题、三档证词、六选一、近 20 局去重通过')
  const a = await join('甲'),
    b = await join('乙', a.n.code)
  for (const [w, p] of [
    [a, b],
    [b, a],
  ]) {
    a.emit('case:begin', start)
    await until(() => p.n.phase === 'draw' && w.n.phase === 'draw')
    assert.equal(w.n.role, '目击者')
    assert.equal(p.n.role, '画像师')
    assert(!p.n.target && !p.n.options && !p.n.tips)
    const answer = w.n.target
    w.emit('case:clue', '先画圆圆的脑袋')
    p.emit('case:pen', stroke)
    p.emit('case:done')
    await until(() => p.n.phase === 'vote')
    assert.equal(p.n.options.length, 6)
    assert(!p.n.target)
    p.emit('case:vote', answer)
    await until(() => a.n.phase === 'report' && b.n.phase === 'report')
    assert.equal(p.n.earned, 100)
  }
  assert.equal(a.n.users[0].score, 200)
  assert.equal(b.n.users[1].score, 200)
  console.log('双人轮换、计分、答案隔离通过')
  a.emit('case:begin',{...start,cat:'好友自定义题库',uploads:[{name:'手绘兔',outline:'大耳朵',face:'小眼睛',outfit:'蓝色',image:'data:image/jpeg;base64,YQ=='}]})
  await until(()=>a.n.phase==='draw'&&b.n.phase==='draw')
  assert.equal(a.n.shared[0].name,'手绘兔')
  const uploadedAnswer=a.n.target
  assert(!b.n.shared)
  b.emit('case:pen',stroke)
  b.emit('case:done')
  await until(()=>b.n.phase==='vote')
  assert.equal(b.n.options.length,6)
  assert(!b.n.shared[0].name)
  b.emit('case:vote',uploadedAnswer)
  await until(()=>b.n.phase==='report')
  assert.equal(b.n.shared[0].name,'手绘兔')
  console.log('自定义联机题图按阶段隔离通过')
  const d = await join('丙'),
    e = await join('丁', d.n.code),
    f = await join('戊', d.n.code)
  d.emit('case:begin', start)
  await until(() => f.n.phase === 'draw' && d.n.target)
  const outside = await join('陌生人', d.n.code, null, true)
  const secret = d.n.target
  d.emit('case:clue', '正在测量圆耳')
  e.emit('case:pen', stroke)
  e.emit('case:pen', { cmd: 'pts', p: [431, 325] })
  for (const cmd of ['undo', 'redo', 'clear', 'undo']) e.emit('case:pen', { cmd })
  await until(
    () =>
      f.events.filter(([k]) => k === 'case:pen').length === 6 && e.events.some(([k]) => k === 'case:clue'),
  )
  assert(!f.n.tips && !f.n.target && !f.n.messages && !f.n.options)
  assert(!JSON.stringify(f.events).includes('正在测量圆耳'))
  assert(!outside.events.some(([k]) => k !== 'case:error'))
  f.disconnect()
  await until(() => !e.n.users[2].online)
  const g = await join('戊', d.n.code, f)
  assert.equal(g.n.role, '侦探')
  assert(!g.n.messages && !g.n.target)
  assert.deepEqual(g.events.find(([k]) => k === 'case:history')[1].lines[0].p, [180, 270, 431, 325])
  g.emit('case:done')
  await wait(60)
  assert.equal(g.n.phase, 'draw')
  e.emit('case:done')
  await until(() => g.n.phase === 'vote' && e.n.phase === 'vote')
  const bad = g.n.options.find((v) => v !== secret)
  e.emit('case:vote', bad)
  g.emit('case:vote', secret)
  await until(() => g.n.phase === 'report')
  assert.equal(g.n.users[0].earned, 50)
  assert.equal(g.n.users[1].earned, 0)
  assert.equal(g.n.users[2].earned, 100)
  console.log('三人侦探仅收画笔、陌生人拒绝、编辑增量、重连、投票通过')
} finally {
  for (const s of sockets) s.disconnect()
  io.close()
  http.close()
}
