import { networkInterfaces } from 'node:os'
import { profiles } from './profiles.mjs'
import { detectiveRooms } from './detective.mjs'
import { randomInt, randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { cases, lineup } from './src/cases.mjs'
// 私人邀请码房间。关键状态、计时、答案和积分只由服务端维护。
export function rooms(io) {
  const db = new DatabaseSync(process.env.NOEL_DB || 'studio.sqlite')
  const lan = Object.entries(networkInterfaces())
    .filter(([key]) => !key.match(/virtual|docker|wsl|hyper-v/i))
    .flatMap(([, arr]) => arr)
    .find((a) => a.family === 'IPv4' && !a.internal)?.address
  let rooms = new Map(),
    result = profiles(io, db)
  detectiveRooms(io, db, result, lan)
  function sync(r) {
    let [host] = r.users
    for (let u of r.users) {
      let show =
        r.stage === 'report' || (r.stage === 'draw' && u.role === (r.classic ? '画像师' : '目击者'))
      u.s?.emit('state', {
        localAddress: /^(localhost|127\.0\.0\.1)(:|$)/i.test(u.s?.handshake.headers.host || '')
          ? lan
          : null,
        code: r.code,
        host: u === host,
        players: r.users.map((a) => ({
          name: a.name,
          score: a.score,
          role: a.role,
          ready: a.ready,
          online: !!a.s,
          vote: r.stage === 'report' ? a.vote : null,
        })),
        role: u.role,
        stage: r.stage,
        end: r.end,
        secret: show ? r.id : null,
        choices: r.stage === 'vote' ? r.choices : null,
        classic: r.classic,
        round: r.round,
        voted: u.vote != null,
        elapsed: r.elapsed,
        winner: r.winner,
      })
    }
  }
  function finish(r) {
    if (!['draw', 'vote'].includes(r.stage)) return
    clearTimeout(r.timer)
    r.stage = 'report'
    let n = 0
    for (let u of r.users)
      if (u.vote === r.id) {
        u.score += 100
        n++
      }
    for (let u of r.users) {
      if (['目击者', '画像师'].includes(u.role)) u.score += n * 30
      result(u)
      u.s?.emit('history', r.lines)
    }
    sync(r)
  }
  function vote(r) {
    if (r.stage !== 'draw') return
    clearTimeout(r.timer)
    r.elapsed = Math.round((Date.now() - r.start) / 1000)
    if (r.classic) return finish(r)
    r.stage = 'vote'
    r.end = Date.now() + 30000
    r.timer = setTimeout(() => finish(r), 30000).unref()
    r.choices = lineup(r.id)
    for (let u of r.users) u.s?.emit('history', r.lines)
    sync(r)
  }
  function remove(r, u) {
    if (!r.users.includes(u)) return
    r.users.splice(r.users.indexOf(u), 1)
    if (!r.users.length) {
      clearTimeout(r.timer)
      rooms.delete(r.code)
      return
    }
    if (r.stage === 'draw' || r.stage === 'vote') {
      r.stage = 'lobby'
      clearTimeout(r.timer)
      r.users.forEach((a) => {
        a.ready = false
        a.role = ''
      })
    }
    sync(r)
  }
  io.on('connection', (s) => {
    let u,
      r,
      last = 0
    const warn = (m) => s.emit('notice', m)
    s.on('join', (data = {}) => {
      if (u || !data) return
      let { code, name, classic, token } = data
      if (!code) {
        do {
          code = String(randomInt(100000, 1000000))
        } while (rooms.has(code))
        rooms.set(code, { code, classic: !!classic, stage: 'lobby', users: [], round: 0, lines: [] })
      }
      r = rooms.get(code)
      if (!r) return warn('没有找到这个房间')
      u = r.users.find((a) => a.token === token && !a.s)
      if (!u) {
        if (r.users.length >= 8 || r.stage !== 'lobby') return warn('房间已满或游戏已开始')
        u = {
          guest: s.data.guest,
          name: String(name || '访客').slice(0, 12),
          token: randomUUID(),
          ready: false,
          score: 0,
          role: '',
        }
        r.users.push(u)
      }
      clearTimeout(u.cleanup)
      u.s = s
      s.emit('token', u.token)
      if (r.stage !== 'draw' || r.classic || u.role !== '侦探') s.emit('history', r.lines)
      sync(r)
    })
    s.on('ready', () => {
      if (!u || r.stage !== 'lobby') return
      u.ready = !u.ready
      sync(r)
    })
    s.on('start', () => {
      if (!u || r.users[0] !== u || !['lobby', 'report'].includes(r.stage)) return
      let n = r.users.length
      if (n < 2 || !r.users.every((a) => a.s)) return warn('至少需要两名在线玩家')
      if (r.users.slice(1).some((a) => !a.ready)) return warn('等待其他玩家准备')
      r.id = randomInt(cases.length)
      r.stage = 'draw'
      r.lines = []
      r.winner = ''
      r.start = Date.now()
      r.end = r.start + 90000
      r.users.forEach((a, i) => {
        let j = (i - (r.round % n) + n) % n
        a.role = r.classic ? (j ? '侦探' : '画像师') : j === 0 ? '目击者' : j === 1 ? '画像师' : '侦探'
        a.vote = null
        a.s.emit('history', [])
        a.s.emit('reset')
      })
      r.round++
      sync(r)
      r.timer = setTimeout(() => vote(r), 90000).unref()
    })
    s.on('pen', (b) => {
      if (!u || u.role !== '画像师' || r.stage !== 'draw' || !b) return
      if (b.cmd === 'undo') r.lines.pop()
      else if (b.cmd === 'clear') r.lines = []
      else if (
        b.cmd === 'pts' &&
        r.lines.length &&
        Array.isArray(b.p) &&
        b.p.length <= 128 &&
        b.p.every(Number.isFinite) &&
        r.lines.at(-1).p.length < 12000
      )
        r.lines.at(-1).p.push(...b.p)
      else if (
        b.cmd === 'new' &&
        r.lines.length < 480 &&
        Array.isArray(b.p) &&
        b.p.length < 12000 &&
        b.p.every(Number.isFinite) &&
        typeof b.c === 'string' &&
        b.c.length < 16 &&
        b.w > 0 &&
        b.w < 80 &&
        typeof b.tool === 'string'
      )
        r.lines.push(b)
      else return
      for (let a of r.users) if (a !== u && (a.role !== '侦探' || r.classic)) a.s?.emit('pen', b)
    })
    s.on('chat', (m) => {
      if (!u || typeof m !== 'string' || Date.now() - last < 350) return
      last = Date.now()
      m = m.trim().slice(0, 120)
      if (!m) return
      if (r.stage === 'draw') {
        let guessed = cases[r.id].aliases.some((x) => m.toLowerCase().replaceAll(' ', '').includes(x))
        if (r.classic && u.role === '侦探' && guessed) {
          u.vote = r.id
          r.winner = u.name
          r.elapsed = Math.round((Date.now() - r.start) / 1000)
          u.score += Math.max(0, 90 - r.elapsed)
          return finish(r)
        }
        if (guessed) return warn('请描述外貌，别说名字')
        if (u.role === '侦探' && !r.classic) return
      }
      for (let a of r.users)
        if (r.stage !== 'draw' || r.classic || a.role !== '侦探') a.s?.emit('chat', u.name + ' · ' + m)
    })
    s.on('done', () => {
      if (u?.role === '画像师') vote(r)
    })
    s.on('vote', (id) => {
      if (!u || r.stage !== 'vote' || u.role === '目击者' || u.vote != null || !r.choices.includes(id))
        return
      u.vote = id
      if (r.users.every((a) => a.role === '目击者' || a.vote != null)) finish(r)
      else sync(r)
    })
    s.on('leave', () => {
      if (u) {
        remove(r, u)
        u = null
      }
    })
    s.on('disconnect', () => {
      if (u) {
        u.s = null
        sync(r)
        u.cleanup = setTimeout(() => remove(r, u), 25000).unref()
      }
    })
  })
}
