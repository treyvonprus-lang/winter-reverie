import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Konva from 'konva'
import { io } from 'socket.io-client'
import { cases, portrait, lineup } from './cases.mjs'
import { note, rustle } from './audio'
import './game.css'

type Stroke = { c: string; w: number; p: number[]; tool: string; cmd?: string }
const roll = () => Math.floor(Math.random() * cases.length)
const brushes = ['铅笔', '马克笔', '毛笔', '蜡笔', '橡皮', '直线', '圆形', '矩形', '填充']
const challenges = ['自由画', '十笔', '一笔', '直线', '圆形', '三色', '30 秒', '非惯用手']
const palette = ['#34261c', '#c4382f', '#275b46', '#2764a0', '#e59d31', '#af6cbf', '#ec9764', '#ffffff']
function Face({ id }: { id: number }) {
  return <div className="face" dangerouslySetInnerHTML={{ __html: portrait(id) }} />
}
// 按矢量笔画同步，形状只提交首尾点。填充按封闭区域扩展。
function node(b: Stroke, layer: Konva.Layer) {
  let [x, y] = b.p,
    dx = b.p.at(-2)! - x,
    dy = b.p.at(-1)! - y,
    base = {
      stroke: b.tool === '橡皮' ? 'white' : b.c,
      strokeWidth: b.w,
      lineCap: 'round' as const,
      lineJoin: 'round' as const,
    }
  if (b.tool === '圆形') return new Konva.Circle({ ...base, x, y, radius: Math.hypot(dx, dy) })
  if (b.tool === '矩形') return new Konva.Rect({ ...base, x, y, width: dx, height: dy })
  if (b.tool === '填充') {
    let a = layer.toCanvas({ pixelRatio: 1 }),
      ctx = a.getContext('2d')!,
      w = a.width,
      h = a.height,
      img = ctx.getImageData(0, 0, w, h),
      buf = new Uint32Array(img.data.buffer),
      out = ctx.createImageData(w, h),
      dest = new Uint32Array(out.data.buffer)
    ctx.fillStyle = b.c
    ctx.fillRect(0, 0, 1, 1)
    let c = new Uint32Array(ctx.getImageData(0, 0, 1, 1).data.buffer)[0]
    let at = Math.floor(y) * w + Math.floor(x),
      old = buf[at],
      q = [at]
    if (old != null && c)
      while (q.length) {
        let i = q.pop()!
        if (i < 0 || i >= buf.length || dest[i] || buf[i] !== old) continue
        dest[i] = c
        if (i % w) q.push(i - 1)
        if (i % w !== w - 1) q.push(i + 1)
        q.push(i - w, i + w)
      }
    ctx.putImageData(out, 0, 0)
    return new Konva.Image({ image: a })
  }
  return new Konva.Line({
    ...base,
    points: b.tool === '直线' ? [x, y, x + dx, y + dy] : b.p,
    opacity: b.tool === '马克笔' ? 0.53 : 1,
    dash: b.tool === '蜡笔' ? [2, 1] : [],
    tension: b.tool === '毛笔' ? 0.45 : 0,
  })
}
export function mount(el: HTMLElement, onWin: () => void, room = '') {
  let root = createRoot(el)
  root.render(<Game onWin={onWin} room={room} />)
  return () => root.unmount()
}
function Game({ onWin, room }) {
  let [local, set] = useState<any>({ stage: 'start', code: room, name: localStorage.noelName || '' }),
    [net, netSet] = useState<any>(null),
    [chat, say] = useState<string[]>([]),
    [msg, notify] = useState(''),
    [now, time] = useState(Date.now()),
    [brush, select] = useState('铅笔'),
    [color, tint] = useState(palette[0]),
    [width, size] = useState(5),
    [zoom, scale] = useState(1),
    [challenge, rule] = useState('自由画'),
    [style, persona] = useState('健忘'),
    [difficulty, diff] = useState('普通'),
    [sound, mute] = useState(true)
  const board = useRef<HTMLDivElement>(null),
    stage = useRef<Konva.Stage>(null),
    layer = useRef<Konva.Layer>(null),
    lines = useRef<Stroke[]>([]),
    redo = useRef<Stroke[]>([]),
    socket = useRef<any>(null),
    pen = useRef<any>({}),
    timer = useRef<any>(null),
    draw = useRef<any>(null)
  const [directory, list] = useState<any>(null),
    [found, result] = useState<any>(undefined)
  let G = net || local,
    solo = !net,
    can = G.stage === 'draw' && (solo || G.role === '画像师'),
    answer = G.secret,
    hide = net && G.role === '侦探' && !G.classic && G.stage === 'draw'
  pen.current = { brush, color, width, can, challenge: solo ? challenge : '自由画', sound }
  function speak(s) {
    say((prev) => [...prev.slice(-22), s])
  }
  function send(k, data?) {
    socket.current?.emit(k, data)
  }
  function add(b) {
    if (!layer.current) return
    let n = node(b, layer.current)
    layer.current.add(n)
    return n
  }
  function redraw(items = lines.current) {
    clearInterval(timer.current)
    layer.current?.destroyChildren()
    items.forEach(add)
    layer.current?.draw()
  }
  function apply(b) {
    if (b.cmd === 'clear') {
      lines.current = []
      redraw()
    } else if (b.cmd === 'undo') {
      lines.current.pop()
      redraw()
    } else if (b.cmd === 'pts') {
      let prev = lines.current.at(-1)
      if (prev) {
        prev.p.push(...b.p)
        layer.current?.children.at(-1)?.destroy()
        add(prev)
      }
    } else {
      lines.current.push(b)
      add(b)
    }
  }
  function submit(b) {
    apply(b)
    send('pen', b)
  }
  function connect() {
    let s = socket.current
    if (!s) {
      s = socket.current = io({ autoConnect: false })
      s.on('state', (g) => {
        notify('')
        netSet(g)
        if (g.stage === 'report') onWin()
      })
      s.on('token', (token) => (s.auth.token = token))
      s.on('notice', notify)
      s.on('reset', () => {
        say([])
        redo.current = []
      })
      s.on('history', (b) => {
        lines.current = b
        redraw()
      })
      s.on('pen', apply)
      s.on('chat', speak)
      s.on('disconnect', () => notify('连接中断，正在重连…'))
      s.on('directory', list)
      s.on('found', result)
      s.on('identity', (key) => (localStorage.noelGuest = key))
      s.on('connect', () => {
        s.emit('identify', { token: localStorage.noelGuest, name: localStorage.noelName })
        if (s.auth?.enter) s.emit('join', s.auth)
      })
    }
    return s
  }
  function join(create = false, classic = false) {
    let s = connect()
    localStorage.noelName = local.name || localStorage.noelName || '北极星'
    send('rename', localStorage.noelName)
    s.auth = {
      enter: true,
      code: create ? '' : local.code?.trim(),
      name: localStorage.noelName,
      classic,
    }
    if (!create && !s.auth.code) return notify('请输入邀请码')
    if (!s.connected) s.connect()
    else send('join', s.auth)
  }
  useEffect(() => {
    if (net) socket.current.auth.code = net.code
  }, [net])
  useEffect(() => {
    if(location.protocol!=='file:') connect().connect()
    let id = setInterval(() => time(Date.now()), 500)
    return () => {
      clearInterval(id)
      clearInterval(timer.current)
      send('leave')
      socket.current?.disconnect()
    }
  }, [])
  useEffect(() => {
    if (!board.current || hide) return
    let st = new Konva.Stage({ container: board.current, width: 640, height: 500 }),
      l = new Konva.Layer({ listening: false })
    stage.current = st
    layer.current = l
    st.add(l)
    redraw()
    function coords() {
      let p = st.getPointerPosition()!
      return [p.x, p.y].map((v) => Math.round(v * 10) / 10)
    }
    st.on('pointerdown', (e) => {
      let b = pen.current
      if (!b.can || draw.current) return
      if (lines.current.length >= ({ 十笔: 10, 一笔: 1 }[b.challenge] || 480))
        return notify('已达到笔画上限')
      let tool = ['直线', '圆形'].includes(b.challenge) ? b.challenge : b.brush,
        p = coords()
      let line = (draw.current = {
        cmd: 'new',
        c: b.color,
        w: b.width * (tool === '马克笔' ? 2 : 1),
        tool,
        p: [...p, ...p],
      })
      redo.current = []
      submit(line)
      if (b.sound) rustle(0.15, 0.52, 0.07)
      ;(e.evt.target as HTMLElement).setPointerCapture?.(e.evt.pointerId)
    })
    st.on('pointermove', () => {
      let b = draw.current
      if (!b || b.tool === '填充' || b.p.length > 11500) return
      let p = coords()
      submit({ cmd: 'pts', p })
    })
    st.on('pointerup pointercancel', () => (draw.current = null))
    return () => {
      draw.current = null
      st.destroy()
      layer.current = null
      stage.current = null
    }
  }, [hide, G.stage === 'start', G.stage === 'lobby'])
  function single() {
    let id = roll(),
      clues = cases[id].clues,
      initial =
        style === '专业'
          ? clues.join('。')
          : style === '迷糊'
            ? '好像是…' + clues[0] + '？还记得' + clues[2]
            : style === '极简'
              ? clues.slice(0, 3).join(' / ')
              : clues[0]
    say([initial])
    notify('')
    redo.current = []
    lines.current = []
    redraw()
    tint(palette[0])
    let now = Date.now()
    set({
      ...local,
      stage: 'draw',
      start: now,
      end: now + (challenge === '30 秒' ? 30 : 150) * 1000,
      secret: id,
    })
  }
  function done() {
    if (net) return send('done')
    let c = lineup(answer)
    if (difficulty === '困难')
      c = cases
        .filter((a) => a.t === answer % 6)
        .map((a) => a.id)
        .sort(() => Math.random() - 0.5)
    set({
      ...local,
      elapsed: Math.floor((Date.now() - G.start) / 1000),
      stage: 'vote',
      choices:
        difficulty === '简单'
          ? [answer, ...c.filter((i) => i !== answer).slice(0, 2)].sort(() => Math.random() - 0.5)
          : c,
    })
  }
  useEffect(() => {
    if (solo && G.stage === 'draw' && now >= G.end) done()
  }, [now])
  function guess(i) {
    if (net) return send('vote', i)
    set({ ...local, stage: 'report', vote: i })
    if (sound) note(i === answer ? 880 : 190)
    onWin()
  }
  function ask(e) {
    e.preventDefault()
    let m = e.target.q.value.trim()
    e.target.reset()
    if (!m) return
    if (net) return send('chat', m)
    speak('我 · ' + m)
    let i = /名|是谁|答案/.test(m)
      ? -1
      : /色|戴|衣|帽|围|装/.test(m) && !m.includes('眼')
        ? 1
        : /眼|镜/.test(m)
          ? 2
          : /鼻|嘴|口/.test(m)
            ? 3
            : 0
    speak(i < 0 ? '我只记得外貌。试试问我眼睛或衣着？' : cases[answer].clues[i])
  }
  function playback() {
    redraw([])
    let i = 0
    timer.current = setInterval(
      () => {
        if (i >= lines.current.length) return clearInterval(timer.current)
        add(lines.current[i++])
      },
      Math.max(55, 1800 / lines.current.length),
    )
  }
  function save() {
    redraw()
    let c = document.createElement('canvas')
    c.width = 1280
    c.height = 630
    let x = c.getContext('2d')!,
      img = new Image()
    x.fillStyle = '#fff'
    x.fillRect(0, 0, 1280, 630)
    x.drawImage(stage.current!.toCanvas(), 640, 0)
    img.onload = () => {
      x.drawImage(img, 57, 0, 500, 500)
      x.fillStyle = '#30271b'
      x.font = '40px serif'
      x.fillText('NOËL   /   ' + cases[answer].name + '     ·     ' + G.elapsed + ' 秒', 70, 580)
      let a = document.createElement('a')
      a.download = '画像档案.png'
      a.href = c.toDataURL()
      a.click()
    }
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(portrait(answer))
  }
  function leave() {
    send('leave')
    if (socket.current) socket.current.auth = {}
    netSet(null)
    set({ stage: 'start', name: localStorage.noelName })
    notify('')
    say([])
    scale(1)
  }
  let report = G.stage === 'report',
    voting = G.stage === 'vote'
  return (
    <div className="agency">
      <div className="row between wrap">
        <b>WHO IS IT ?　/　雪夜侦探社</b>
        <span>
          {net ? '房间 ' + G.code + ' · 第 ' + G.round + ' 轮 · ' + G.role : ''}{' '}
          {G.end && !report && G.stage !== 'lobby'
            ? Math.max(0, Math.ceil((G.end - now) / 1000)) + ' 秒'
            : ''}
        </span>
        <div className="row">
          <button onClick={() => mute(!sound)}>{sound ? '静音' : '音效'}</button>
          {G.stage !== 'start' && <button onClick={leave}>回大厅</button>}
        </div>
      </div>
      {msg && <p className="stamp">{msg}</p>}
      {G.stage === 'start' ? (
        <div className="caseCols">
          <div className="folder stack">
            <h2>01　消失的姜饼</h2>
            <p>目击者只记得外貌。听取描述，画下线索，再从队列里找出偷吃姜饼的小家伙。</p>
            <div className="row wrap">
              {[3, 12, 22].map((i) => (
                <Face id={i} key={i} />
              ))}
            </div>
            {[
              ['目击者', style, persona, ['健忘', '专业', '迷糊', '极简']],
              ['辨认难度', difficulty, diff, ['简单', '普通', '困难']],
              ['画师挑战', challenge, rule, challenges],
            ].map(([l, v, fn, arr]: any) => (
              <label key={l} className="range">
                {l}
                <select value={v} onChange={(e) => fn(e.target.value)}>
                  {arr.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
            ))}
            <button className="ink" onClick={single}>
              单人画像 · 开始调查
            </button>
          </div>
          <div className="folder stack">
            <h2>02　邀请好友</h2>{location.protocol==='file:'?<p>这是单机版。双击项目中的 start.cmd 即可用浏览器创建联机房间。</p>:<>
            <p>
              2–8
              人私人房间。合作模式轮换目击者与画像师，侦探在辨认阶段看到画像。经典模式由画师看题，其余人抢答。
            </p>
            <input
              placeholder="你的昵称"
              maxLength={12}
              value={local.name || ''}
              onChange={(e) => set({ ...local, name: e.target.value })}
            />
            <input
              placeholder="六位邀请码"
              value={local.code || ''}
              onChange={(e) => set({ ...local, code: e.target.value })}
            />
            <button className="ink" onClick={() => join()}>
              加入房间
            </button>
            <button onClick={() => join(true)}>创建合作房间</button>
            <button onClick={() => join(true, true)}>创建经典你画我猜</button>
            {directory && (
              <details>
                <summary>好友与战绩　·　我的 ID {directory.me.id}</summary>
                <div className="stack">
                  <form
                    className="row"
                    onSubmit={(e) => {
                      e.preventDefault()
                      send('search', new FormData(e.currentTarget).get('id'))
                    }}
                  >
                    <input name="id" maxLength={7} placeholder="好友的七位 ID" />
                    <button>搜索</button>
                  </form>
                  {found === null ? (
                    '查无此人'
                  ) : found && found.id !== directory.me.id ? (
                    <button
                      onClick={() => {
                        send('friend', found.id)
                        result(undefined)
                      }}
                    >
                      添加 {found.name} · {found.id}
                    </button>
                  ) : null}
                  <b>好友榜 · 单房最高积分</b>
                  {directory.contacts.map((a) => (
                    <div key={a.id}>
                      {a.name} #{a.id} · {a.online ? '在线' : '离线'} · {a.score} 分{' '}
                      {a.state === '收到申请' ? (
                        <button onClick={() => send('friend', a.id)}>接受</button>
                      ) : (
                        a.state
                      )}
                    </div>
                  ))}
                  <b>最近对局</b>
                  {directory.games.map((a, i) => (
                    <p key={i}>
                      {new Date(a.created).toLocaleString()} · {a.role} · {a.points} 分
                    </p>
                  ))}
                </div>
              </details>
            )}</>}
          </div>
        </div>
      ) : (
        <>
          {net && (
            <div className="row wrap">
              {G.players.map((a, i) => (
                <span key={i}>
                  {a.name} ·{' '}
                  {a.online ? a.role || (i === 0 ? '房主' : a.ready ? '已准备' : '等待中') : '离线'} ·{' '}
                  {a.score}分 {report && a.vote != null ? cases[a.vote].name : ''}
                </span>
              ))}
            </div>
          )}
          {G.stage === 'lobby' ? (
            <div className="stack folder">
              <h2>邀请码 {G.code}</h2>
              <input
                readOnly
                onFocus={(e) => e.target.select()}
                value={
                  (G.localAddress
                    ? location.protocol + '//' + G.localAddress + ':' + location.port
                    : location.origin) +
                  '/?room=' +
                  G.code
                }
              />
              <p>将链接分享给同一网络中的好友。若使用 localhost，请替换为电脑的局域网地址。</p>
              <button className="ink" onClick={() => send(G.host ? 'start' : 'ready')}>
                {G.host ? '开始游戏' : '准备 / 取消'}
              </button>
            </div>
          ) : null}
          <div className="caseCols">
            <div>
              {can && (
                <div className="pencils">
                  {brushes.map((k) => (
                    <button key={k} className={brush === k ? 'ink' : ''} onClick={() => select(k)}>
                      {k}
                    </button>
                  ))}
                  {palette.slice(0, solo && challenge === '三色' ? 3 : 8).map((k) => (
                    <button
                      key={k}
                      aria-label={k}
                      style={{ background: k, outline: color === k ? '2px solid #333' : '' }}
                      onClick={() => tint(k)}
                    />
                  ))}
                  {challenge !== '三色' && (
                    <input type="color" value={color} onChange={(e) => tint(e.target.value)} />
                  )}
                  <input
                    type="range"
                    min="1"
                    max="27"
                    value={width}
                    onChange={(e) => size(+e.target.value)}
                  />
                  <button
                    onClick={() => {
                      if (lines.current.length) {
                        redo.current.push(lines.current.at(-1)!)
                        submit({ cmd: 'undo' })
                      }
                    }}
                  >
                    撤销
                  </button>
                  <button
                    onClick={() => {
                      if (redo.current.length) submit(redo.current.pop())
                    }}
                  >
                    重做
                  </button>
                  <button
                    onClick={() => {
                      redo.current = []
                      submit({ cmd: 'clear' })
                    }}
                  >
                    清空
                  </button>
                  <button onClick={() => scale(zoom === 1 ? 1.6 : 1)}>缩放</button>
                </div>
              )}
              {hide ? (
                <p className="folder">侦探请稍候，画像完成后将自动揭开画纸。</p>
              ) : (
                G.stage !== 'lobby' && (
                  <div className="paper">
                    <div className="drawing" ref={board} style={{ width: zoom * 100 + '%' }} />
                  </div>
                )
              )}
              {can && (
                <button className="ink" onClick={done}>
                  完成画像
                </button>
              )}
              {voting && G.role !== '目击者' && !G.voted && (
                <div className="suspects">
                  {G.choices.map((i) => (
                    <button key={i} onClick={() => guess(i)}>
                      <Face id={i} />
                      {cases[i].name}
                    </button>
                  ))}
                </div>
              )}
              {voting && (G.voted || G.role === '目击者') && <p>等待其他玩家辨认…</p>}
              {report && (
                <div className="row wrap">
                  <button onClick={playback}>回放笔画</button>
                  <button onClick={save}>导出对比图</button>
                  {(solo || G.host) && (
                    <button className="ink" onClick={solo ? single : () => send('start')}>
                      下一轮
                    </button>
                  )}
                </div>
              )}
            </div>
            <aside className="stack">
              {answer != null && (!solo || report) && (
                <div className="folder">
                  <Face id={answer} />
                  <b>{cases[answer].name}</b>
                  <p>{cases[answer].clues.join('。')}</p>
                </div>
              )}
              {report && (
                <div className="stamp">
                  {solo
                    ? answer === G.vote
                      ? '案件已破 · 天才画像师'
                      : '差一点！你选了' + cases[G.vote].name
                    : G.winner
                      ? G.winner + ' 抢答成功'
                      : G.players.some((a) => a.vote === answer)
                        ? '案件已破'
                        : '嫌疑人逃脱'}
                  　{G.elapsed} 秒
                </div>
              )}
              {!hide && (
                <>
                  <div className="testimony">
                    {chat.map((s, i) => (
                      <p key={i}>{s}</p>
                    ))}
                  </div>
                  {!report && !voting && (
                    <form onSubmit={ask} className="row">
                      <input
                        name="q"
                        maxLength={120}
                        placeholder={
                          solo
                            ? '追问眼睛、衣服、嘴巴…'
                            : G.classic
                              ? '输入猜测，例 红兔'
                              : '发送外貌描述或提问'
                        }
                      />
                      <button>发送</button>
                    </form>
                  )}
                </>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
