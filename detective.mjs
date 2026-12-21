import { randomInt, randomUUID } from 'node:crypto'
import bank from './src/detective/cards.mjs'
import {
  topics,
  brushes,
  choose,
  six,
  pick,
  pool,
  modes,
  safe,
  testimony,
  reactions,
} from './src/detective/rules.mjs'
import { review } from './review.mjs'
const validCoords = (p) =>
  Array.isArray(p) &&
  p.length > 0 &&
  p.length % 2 === 0 &&
  p.length <= 128 &&
  p.every((x) => Number.isFinite(x) && x >= 0 && x <= 1200)
export function detectiveRooms(io, db, record, lan) {
  const rooms = new Map()
  db.exec(
    'CREATE TABLE IF NOT EXISTS reviews (guest TEXT,card TEXT,kind INTEGER,choice INTEGER,PRIMARY KEY(guest,card,kind))',
  )
  const stats = () => {
    const out = {}
    for (const row of db.prepare('SELECT card, choice, count(*) n FROM reviews GROUP BY card,choice').all()) {
      out[row.card] ??= [0, 0, 0, 0]
      out[row.card][row.choice] = row.n
    }
    return out
  }
  function sync(r) {
    for (const u of r.users) {
      const reporting = r.phase === 'report',
        speaking = r.phase === 'draw' && u.role === '目击者'
      u.socket?.emit('case:state', {
        phase: r.phase,
        code: r.code,
        host: r.users[0] === u,
        address: /^(localhost|127\.0\.0\.1)(:|$)/.test(u.socket.handshake.headers.host || '') ? lan : null,
        cat: r.cat,
        level: r.level,
        duration: r.duration,
        round: r.round,
        title: r.title,
        now: Date.now(),
        end: r.end,
        elapsed: r.elapsed,
        started: r.started,
        role: u.role,
        voted: !!u.choice,
        users: r.users.map((a) => ({
          name: a.name,
          avatar: a.avatar,
          score: a.score,
          role: a.role,
          online: !!a.socket,
          choice: reporting ? a.choice : null,
          earned: reporting ? a.earned : 0,
        })),
        ...(speaking || reporting ? { target: r.card.id } : {}),
        ...(r.shared?.length&&(speaking||reporting||r.phase==='vote'&&u.role!=='目击者')?{shared:reporting?r.shared:speaking?[r.card]:r.shared.map(({id,image})=>({id,image}))}:{}),
        ...(speaking ? { tips: r.tips } : {}),
        ...(r.phase === 'draw' && u.role !== '侦探' ? { messages: r.messages } : {}),
        ...(reporting || (r.phase === 'vote' && u.role !== '目击者') ? { options: r.options } : {}),
        ...(reporting ? { choice: u.choice, earned: u.earned } : {}),
      })
    }
  }
  function finish(r) {
    if (r.phase !== 'vote') return
    clearTimeout(r.timer)
    r.phase = 'report'
    r.end = 0
    let correct = r.users.filter((a) => a.choice === r.card.id).length
    for (const a of r.users) {
      a.earned =
        a.role === '目击者'
          ? Math.round((100 * correct) / (r.users.length - 1))
          : a.choice === r.card.id
            ? 100
            : 0
      a.score += a.earned
      record(a)
    }
    sync(r)
  }
  function submit(r) {
    if (r.phase !== 'draw') return
    clearTimeout(r.timer)
    r.phase = 'vote'
    r.elapsed = Math.max(0, Math.round((Date.now() - r.started) / 1000))
    r.end = Date.now() + 30000
    r.timer = setTimeout(() => finish(r), 30000).unref()
    sync(r)
  }
  function remove(r, u) {
    if (!r.users.includes(u)) return
    clearTimeout(u.cleanup)
    r.users.splice(r.users.indexOf(u), 1)
    if (!r.users.length) {
      clearTimeout(r.timer)
      rooms.delete(r.code)
      return
    }
    if (['vote', 'draw'].includes(r.phase)) {
      clearTimeout(r.timer)
      r.phase = 'lobby'
      r.end = 0
      r.lines = []
      r.redo = []
      for (const a of r.users) {
        a.role = ''
        a.socket?.emit('case:error', '有玩家离开，本案中止，已返回等候室。')
      }
    }
    sync(r)
  }
  io.on('connection', (s) => {
    let r,
      u,
      tries = 0,
      lastTry = 0,
      lastReview = 0,
      lastFeedback = 0
    const error = (t) => s.emit('case:error', t)
    s.on('case:stats', () => s.emit('case:weights', stats()))
    s.on('case:feedback', (data) => {
      const { card, choice } = data || {}
      if (
        !s.data.guest ||
        !bank.some((c) => c.id === card) ||
        !Number.isInteger(choice) ||
        !reactions[choice] ||
        Date.now() - lastFeedback < 100
      )
        return
      lastFeedback = Date.now()
      db.prepare('INSERT OR REPLACE INTO reviews VALUES(?,?,?,?)').run(
        s.data.guest,
        card,
        Math.floor(choice / 2),
        choice,
      )
      s.emit('case:weights', stats())
    })
    s.on('case:review', async (data, ack) => {
      if (typeof ack !== 'function') return
      if (!s.data.guest || Date.now() - lastReview < 12000) return ack(null)
      lastReview = Date.now()
      try {
        ack(await review(data))
      } catch {
        ack(null)
      }
    })
    s.on('case:join', (data) => {
      if (u || !data || typeof data !== 'object') return
      const now = Date.now()
      if (now - lastTry > 20000) {
        lastTry = now
        tries = 0
      }
      if (++tries > 10) return error('试得太快了，稍后再试。')
      let { code, name, seat, avatar } = data
      if (!s.data.guest || typeof name !== 'string' || !name.trim()) return error('请先填写昵称')
      if (!code) {
        if (seat) return error('无法恢复此房间')
        do {
          code = String(randomInt(100000, 1000000))
        } while (rooms.has(code))
        rooms.set(code, {
          code,
          phase: 'lobby',
          users: [],
          lines: [],
          redo: [],
          recent: [],
          round: 0,
          cat: '全部随机',
          duration: 120,
          level: '普通',
        })
      }
      r = rooms.get(code)
      if (!r) return error('房间不存在或已经解散')
      u = r.users.find((a) => a.seat === seat && a.guest === s.data.guest)
      if (u?.socket) {
        u = null
        return error('这个席位已在线')
      }
      if (!u) {
        if (seat) return error('重连席位已过期，请重新加入')
        if (r.phase !== 'lobby' || r.users.length >= 8) return error('暂时无法加入，房间已满或正在办案')
        u = {
          seat: randomUUID(),
          guest: s.data.guest,
          name: name.trim().slice(0, 12),
          avatar: Number.isInteger(avatar) && avatar >= 0 && avatar < 8 ? avatar : 7,
          score: 0,
          role: '',
        }
        r.users.push(u)
      }
      clearTimeout(u.cleanup)
      u.socket = s
      s.emit('case:seat', { seat: u.seat, code })
      s.emit('case:history', { lines: r.lines, redo: r.redo })
      sync(r)
    })
    s.on('case:begin', (data) => {
      if (!u || u !== r.users[0] || !['lobby', 'report'].includes(r.phase)) return
      if (r.users.length < 2 || !r.users.every((a) => a.socket)) return error('需要至少两人，且所有人在线')
      const { level, cat, duration } = data || {}
      const uploaded=data?.uploads||[]
      if(!Array.isArray(uploaded)||uploaded.length>6)return error('每轮最多六张')
      const shared=[]
      for(const c of uploaded){
        if(!c||!['国产动画','日本动画','其他授权角色','好友自定义题库'].includes(cat)||![c.name,c.outline,c.face,c.outfit].every(t=>typeof t==='string'&&t.trim()&&t.length<=120)||typeof c.image!=='string'||c.image.length>110000||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(c.image))return error('请检查图片与证词')
        const {name,outline,face,outfit,image}=c
        const card={name,outline,face,outfit,image,category:cat,tags:[cat],aliases:[],id:randomUUID(),joke:'这张脸，熟人看了都要再确认一次。'}
        if(!safe(outline+face+outfit,card))return error('证词中请隐藏名字')
        shared.push(card)
      }
      const pack=[...bank,...shared]
      if (!pool(pack, cat).length || !modes.includes(level) || ![60, 90, 120, 180, 240].includes(duration))
        return error('请选择内置题库、时长和难度')
      Object.assign(r, {
        level,
        cat,
        duration,
        phase: 'draw',
        shared,card: choose(pack, cat, r.recent, stats(), level),
        title: pick(topics),
        started: Date.now(),
        elapsed: 0,
        lines: [],
        redo: [],
        messages: [],
        count: 0,
      })
      r.recent = [r.card.id, ...r.recent].slice(0, 20)
      r.tips = testimony(r.card, level)
      r.options = six(pack, r.card, cat).map((c) => c.id)
      r.end = r.started + duration * 1000
      r.users.forEach((a, i) => {
        a.role =
          ['目击者', '画像师'][(i - (r.round % r.users.length) + r.users.length) % r.users.length] || '侦探'
        a.choice = null
        a.earned = 0
        a.socket.emit('case:history', { lines: [], redo: [] })
      })
      r.round++
      r.timer = setTimeout(() => submit(r), duration * 1000).unref()
      sync(r)
    })
    s.on('case:clue', (raw) => {
      if (!u || r.phase !== 'draw' || Date.now() >= r.end || u.role !== '目击者' || typeof raw !== 'string')
        return
      const msg = raw.trim().slice(0, 120)
      if (!msg || r.messages.length >= 50) return error('本案最多发送 50 条有效证词')
      if (!safe(msg, r.card)) return error('别说出名字，只描述外貌哦')
      r.messages.push(msg)
      for (const a of r.users) if (a.role !== '侦探') a.socket?.emit('case:clue', msg)
    })
    s.on('case:pen', (raw) => {
      if (!u || r.phase !== 'draw' || Date.now() >= r.end || u.role !== '画像师' || !raw) return
      const { cmd, tool, w, c, p } = raw
      const msg = { cmd }
      if (cmd === 'undo' && r.lines.length) r.redo.push(r.lines.pop())
      else if (cmd === 'redo' && r.redo.length) r.lines.push(r.redo.pop())
      else if (cmd === 'clear' && r.lines.length < 1000) {
        r.lines.push(msg)
        r.redo = []
      } else if (
        cmd === 'new' &&
        r.lines.length < 1000 &&
        validCoords(p) &&
        brushes.includes(tool) &&
        Number.isFinite(w) &&
        w > 0 &&
        w <= 70 &&
        typeof c === 'string' &&
        /^#[0-9a-f]{6}$/i.test(c)
      ) {
        Object.assign(msg, { tool, w, c, p })
        r.lines.push({ cmd, tool, w, c, p: [...p] })
        r.redo = []
      } else if (cmd === 'pts' && r.lines.at(-1)?.cmd === 'new' && validCoords(p) && r.count < 400000) {
        r.count += p.length
        msg.p = p
        r.lines.at(-1).p.push(...p)
      } else return
      for (const a of r.users) if (a !== u) a.socket?.emit('case:pen', msg)
    })
    s.on('case:done', () => {
      if (u?.role === '画像师') submit(r)
    })
    s.on('case:vote', (id) => {
      if (
        !u ||
        r.phase !== 'vote' ||
        Date.now() >= r.end ||
        u.choice ||
        u.role === '目击者' ||
        !r.options.includes(id)
      )
        return
      u.choice = id
      if (r.users.every((a) => a.role === '目击者' || a.choice)) finish(r)
      else sync(r)
    })
    s.on('case:leave', () => {
      if (u) {
        remove(r, u)
        u = null
      }
    })
    s.on('disconnect', () => {
      if (!u) return
      u.socket = null
      sync(r)
      u.cleanup = setTimeout(() => remove(r, u), 45000).unref()
    })
  })
}

