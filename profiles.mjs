import { randomInt, randomUUID } from 'node:crypto'
// 独立访客档案，仅把公开编号提供给其他人。凭据不进入广播或积分榜。
export function profiles(io, db) {
  db.exec(`CREATE TABLE IF NOT EXISTS guests(id TEXT PRIMARY KEY,token TEXT UNIQUE,name TEXT);
CREATE TABLE IF NOT EXISTS contacts(a TEXT,b TEXT,ok INTEGER,UNIQUE(a,b));
CREATE TABLE IF NOT EXISTS games(who TEXT,points INTEGER,role TEXT,created INTEGER);`)
  const live = new Map()
  function info(id) {
    let account = db.prepare('SELECT id,name FROM guests WHERE id=?').get(id)
    if (!account) return null
    return {
      ...account,
      online: !!live.get(id)?.size,
      score: db.prepare('SELECT COALESCE(MAX(points),0) AS n FROM games WHERE who=?').get(id).n,
    }
  }
  function refresh(id) {
    let sockets = live.get(id)
    if (!sockets?.size) return
    let records = db.prepare('SELECT * FROM contacts WHERE a=? OR b=?').all(id, id)
    let contacts = records
      .map((r) => ({
        ...info(r.a === id ? r.b : r.a),
        state: r.ok ? '好友' : r.a === id ? '已申请' : '收到申请',
      }))
      .sort((a, b) => b.score - a.score)
    let games = db.prepare('SELECT * FROM games WHERE who=? ORDER BY created DESC LIMIT 8').all(id)
    for (let s of sockets) s.emit('directory', { me: info(id), contacts, games })
  }
  function update(id) {
    refresh(id)
    for (let r of db.prepare('SELECT * FROM contacts WHERE (a=? OR b=?) AND ok=1').all(id, id))
      refresh(r.a === id ? r.b : r.a)
  }
  io.on('connection', (s) => {
    s.on('identify', ({ token, name } = {}) => {
      if (s.data.guest) return
      let g =
        typeof token === 'string' ? db.prepare('SELECT * FROM guests WHERE token=?').get(token) : null
      if (!g) {
        let id
        do {
          id = String(randomInt(1000000, 10000000))
        } while (info(id))
        g = { id, token: randomUUID(), name: String(name || '访客').slice(0, 12) }
        db.prepare('INSERT INTO guests VALUES(?,?,?)').run(g.id, g.token, g.name)
      }
      s.data.guest = g.id
      s.emit('identity', g.token)
      let list = live.get(g.id) || new Set()
      list.add(s)
      live.set(g.id, list)
      update(g.id)
    })
    s.on('rename', (name) => {
      if (!s.data.guest || typeof name !== 'string' || !name.trim()) return
      db.prepare('UPDATE guests SET name=? WHERE id=?').run(name.slice(0, 12), s.data.guest)
      update(s.data.guest)
    })
    s.on('search', (id) => {
      if (typeof id === 'string' && s.data.guest) s.emit('found', info(id))
    })
    s.on('friend', (id) => {
      let a = s.data.guest
      if (!a || a === id || typeof id !== 'string' || !info(id)) return
      if (db.prepare('SELECT 1 FROM contacts WHERE a=? AND b=?').get(id, a))
        db.prepare('UPDATE contacts SET ok=1 WHERE a=? AND b=?').run(id, a)
      else db.prepare('INSERT OR IGNORE INTO contacts VALUES(?,?,0)').run(a, id)
      refresh(id)
      refresh(a)
    })
    s.on('disconnect', () => {
      let a = s.data.guest
      if (!a) return
      live.get(a)?.delete(s)
      if (!live.get(a)?.size) live.delete(a)
      update(a)
    })
  })
  return (u) => {
    if (u.guest) {
      db.prepare('INSERT INTO games VALUES(?,?,?,?)').run(u.guest, u.score, u.role, Date.now())
      refresh(u.guest)
    }
  }
}
