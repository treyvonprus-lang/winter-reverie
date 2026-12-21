import { Server } from 'socket.io'
import { io as connect } from 'socket.io-client'
import { createServer } from 'node:http'
import { rooms } from '../rooms.mjs'
import { cases } from '../src/cases.mjs'
import assert from 'node:assert/strict'
import { once } from 'node:events'
// 独立端口与内存数据库，不触及当前玩家和存档。
process.env.NOEL_DB = ':memory:'
const http = createServer(),
  io = new Server(http)
rooms(io)
http.listen(0, '127.0.0.1')
await once(http, 'listening')
let clients = []
function event(s, name, test = () => true) {
  return new Promise((ok, no) => {
    let timer = setTimeout(() => no(Error('等待超时 ' + name)), 4000)
    function fn(v) {
      if (!test(v)) return
      s.off(name, fn)
      clearTimeout(timer)
      ok(v)
    }
    s.on(name, fn)
  })
}
async function player(name, code, classic = false) {
  let s = connect('http://127.0.0.1:' + http.address().port, { forceNew: true })
  clients.push(s)
  s.on('state', (a) => (s.g = a))
  s.on('directory', (a) => (s.profile = a))
  s.emit('identify', { name })
  s.emit('join', { name, code, classic })
  await event(s, 'state')
  return s
}
try {
  let a = await player('目击者'),
    b = await player('画师', a.g.code),
    c = await player('侦探', a.g.code)
  a.emit('friend', b.profile.me.id)
  await event(b, 'directory', (g) => g.contacts.length)
  b.emit('friend', a.profile.me.id)
  await event(a, 'directory', (g) => g.contacts[0]?.state === '好友')
  b.emit('ready')
  c.emit('ready')
  await event(a, 'state', (g) => g.players.slice(1).every((u) => u.ready))
  a.emit('start')
  await Promise.all([a, b, c].map((s) => event(s, 'state', (g) => g.stage === 'draw')))
  assert.equal(a.g.role, '目击者')
  assert.equal(b.g.secret, null)
  assert.equal(c.g.secret, null)
  const id = a.g.secret
  assert(id != null)
  let leak = false
  c.on('pen', () => (leak = true))
  c.on('chat', () => (leak = true))
  a.emit('chat', '圆脸')
  await event(b, 'chat')
  b.emit('pen', { cmd: 'new', tool: '铅笔', p: [1, 2, 3, 4], w: 4, c: '#000' })
  await event(a, 'pen')
  b.emit('done')
  await event(c, 'state', (g) => g.stage === 'vote')
  assert.equal(leak, false)
  assert(c.g.choices.includes(id))
  c.emit('vote', id)
  b.emit('vote', id)
  await event(a, 'state', (g) => g.stage === 'report')
  assert(a.g.players[1].score > 0)
  a.emit('start')
  await event(b, 'state', (g) => g.stage === 'draw')
  assert.equal(b.g.role, '目击者')
  let x = await player('X', null, true),
    y = await player('Y', x.g.code)
  y.emit('ready')
  await event(x, 'state', (g) => g.players[1].ready)
  x.emit('start')
  await Promise.all([x, y].map((s) => event(s, 'state', (g) => g.stage === 'draw')))
  assert(x.g.secret != null)
  assert(y.g.secret == null)
  y.emit('chat', cases[x.g.secret].name)
  await event(y, 'state', (g) => g.stage === 'report')
  assert.equal(y.g.winner, 'Y')
  assert(y.g.players[1].score > 100)
  console.log('通过 · 好友、三人身份隔离、聊天、笔画、投票、轮换、经典抢答和积分')
} finally {
  clients.forEach((s) => s.disconnect())
  io.close()
  http.close()
}
