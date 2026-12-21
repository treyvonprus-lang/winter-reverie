import React, { useState, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Music,
  Settings,
  ArrowRight,
  Clock,
  Copy,
  Check,
  Trash2,
} from 'lucide-react'
import { io } from 'socket.io-client'
import bank from './cards.mjs'
import {setShared} from './lab'
import { categories, choose, clock, pool, six, pick, topics, testimony, modes, number } from './rules.mjs'
import { offline, db, analyze, entrance, loadImage, photo, Card, Report, find } from './lab'
import { Book, Stroke, surface } from './ink'
import { Desk, Modal, Portrait, CaseBank, Movie, Vote, ReportView } from './Panels'
import { Board } from './Board'
import { music, sound, unlock, usePrefs } from './audio'
import './office.css'
const socket = io({ autoConnect: false })
const read = (key: string, fallback: any) => {
  try {
    return JSON.parse(localStorage[key] || 'null') ?? fallback
  } catch {
    return fallback
  }
}
const days = () => Math.floor((Date.now() + 28800000) / 86400000)
const drawBook = new Book()
const network = new Book()
const gameNo = () => number(+localStorage.inkCount + 1 || 1)
const avatarNames = ['热心阿姨', '老邻居', '小学生', '美术老师', '快递员', '店员', '画家', '犬探长']
export function mount(el: HTMLElement, onWin: () => void, room = '') {
  const root = createRoot(el)
  root.render(<App {...{ onWin, room }} />)
  return () => root.unmount()
}
function Clue({ text }: { text: string }) {
  const [n, N] = useState(0)
  useEffect(() => {
    N(0)
    let i = 0
    const timer = setInterval(() => {
      N(++i)
      if (i % 3 === 1) sound('type')
      if (i >= text.length) clearInterval(timer)
    }, 22)
    return () => clearInterval(timer)
  }, [text])
  return <p onClick={() => N(text.length)}>{text.slice(0, n)}</p>
}
function App({ onWin, room }: { onWin: () => void; room: string }) {
  const [page, P] = useState(room ? 'online' : 'home'),
    [modal, M] = useState(''),
    [status, S] = useState(''),
    [custom, K] = useState<Card[]>([]),
    [list, L] = useState<Report[]>([]),
    [level, D] = useState(localStorage.inkLevel || '普通'),
    [cat, A] = useState(categories.includes(localStorage.inkCategory||'')?localStorage.inkCategory!:'全部随机')
  const [game, G] = useState<any>(null),
    [index, I] = useState(0),
    [now, N] = useState(Date.now()),
    [report, R] = useState<Report | null>(null),
    [movie, V] = useState<Stroke[]>([]),
    [history, H] = useState(false),
    [weights, Weights] = useState<any>({})
  const [net, B] = useState<any>(null),
    [online, O] = useState(false),
    [code, C] = useState(room),
    [name, U] = useState(localStorage.noelName || '雪夜访客'),
    [avatar, Q] = useState(+localStorage.inkAvatar || 0),
    [duration, T] = useState(120),
    [msg, Y] = useState(''),
    [png, F] = useState('')
  const prefs = usePrefs(),
    timeout = useRef(0),
    netRef = useRef<any>(null),
    clockSync = useRef(0),
    ended = useRef(''),
    last = useRef(''),
    pending = useRef(false)
  const all = [...bank, ...custom],
    isNet = !!net,
    book = isNet ? network : drawBook,
    phase = net?.phase || page,
    editable = !net || net.role === '画像师'
  const active = phase === 'draw',
    time = net?.end
      ? Math.max(0, Math.ceil((net.end - now - clockSync.current) / 1000))
      : Math.max(0, Math.floor((now - (game?.started || now)) / 1000))
  function notify(m: string) {
    S(m)
    clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => S(''), 4100)
  }
  const cards = () =>
    db<Card[]>('cards', 'read')
      .then(K)
      .catch(() => notify('此浏览器无法读取本地题库'))
  const reports = () =>
    db<Report[]>('reports', 'read')
      .then((a) => L(a.reverse()))
      .catch(() => notify('此浏览器无法读取本地作品'))
  function exit() {
    if (netRef.current) socket.emit('case:leave')
    setShared([])
        netRef.current = null
    sessionStorage.removeItem('inkSeat')
    ended.current = ''
    last.current = ''
    if (room || location.search.includes('room=')) window.history.replaceState(null, '', '?scene=game')
    B(null)
    P('home')
    R(null)
    M('')
    H(false)
    G(null)
    S('')
    pending.current = false
  }
  function show(k: string) {
    sound()
    M(k)
  }
  function play(lines: Stroke[]) {
    V(structuredClone(lines))
    show('movie')
  }
  function setCat(k: string) {
    A(k)
    localStorage.inkCategory = k
  }
  function difficulty(k: string) {
    D(k)
    localStorage.inkLevel = k
  }
  function begin(k: string) {
    if (k === 'bank' || k === 'archive') {
      show(k)
      return
    }
    if (k === 'online') {
      P(k)
      return
    }
    const daily = k === 'daily',
      day = days()
    const recent = read('inkRecent', [])
    const target: Card = daily
      ? bank[(day * 17) % bank.length]
      : choose(all, cat, recent, { ...read('inkVotes', {}), ...weights }, level)
    if (!target) {
      show('bank')
      notify('这个分类等你导入图片，也可以换个题库')
      return
    }
    const no = daily ? '日' + day : gameNo()
    const opts = daily ? six(bank, target, '全部随机') : six(all, target, cat)
    const clues = daily ? target.features : testimony(target, level)
    G({
      target,
      no,
      daily,
      title: daily ? topics[day % topics.length] : pick(topics),
      started: Date.now(),
      clues,
      options: opts,
    })
    N(Date.now())
    I(0)
    R(null)
    H(false)
    M('')
    P('draw')
    sound()
    drawBook.load({ lines: [] })
  }
  function submit() {
    if (net) {
      socket.emit('case:done')
      return
    }
    F(drawBook.image())
    G({ ...game, elapsed: Math.floor((Date.now() - game.started) / 1000) })
    P('vote')
    sound()
  }
  async function finish(info: any, b: Book) {
    if (pending.current) return
    pending.current = true
    const role = info.role || '单人',
      lines = structuredClone(b.lines),
      png = b.image()
    const key = role === '单人' ? 'S' + Date.now() : 'M' + info.code + '-' + info.round + '-' + info.started
    try {
      const results = await analyze(png, info.options),
        hit = info.target.id === info.choice
      const points =
        role === '单人'
          ? (hit ? 80 : 0) + Math.round(results.find((o) => o.id === info.target.id)!.similarity * 0.2)
          : info.earned
      const record: Report = {
        key,
        title: info.title,
        no: info.no,
        choice: info.choice,
        options: info.options,
        elapsed: info.elapsed,
        role,
        lines,
        png,
        results,
        points,
        target: info.target,
        date: Date.now(),
        daily: info.daily,
      }
      if (role !== '单人' && netRef.current?.phase !== 'report') return
      R(record)
      M('')
      H(false)
      P('report')
      if (role === '单人') {
        localStorage.inkCount = (+localStorage.inkCount || 0) + 1
        localStorage.inkRecent = JSON.stringify([info.target.id, ...read('inkRecent', [])].slice(0, 20))
      }
      if (hit) onWin()
      try {
        await db('reports', 'save', record)
        await reports()
      } catch {
        notify('本机存档空间不足，建议先保存海报')
      }
    } catch {
      notify('原图读取失败，请检查资源文件是否齐全')
    } finally {
      pending.current = false
    }
  }
  useEffect(() => {
    cards()
    reports()
    const ticker = setInterval(() => N(Date.now()), 400),
      tune = setInterval(music, 480)
    if (!offline) {
      const resume = () => {
        O(true)
        socket.emit('identify', { token: localStorage.noelGuest, name: localStorage.noelName })
        socket.emit('case:stats')
        const seat = JSON.parse(sessionStorage.inkSeat || 'null')
        if (seat && (netRef.current || room === seat.code))
          socket.emit('case:join', { ...seat, name: localStorage.noelName || '访客' })
      }
      socket.on('connect', resume)
      socket.on('identity', (key) => (localStorage.noelGuest = key))
      socket.on('case:seat', (data) => {
        sessionStorage.inkSeat = JSON.stringify(data)
        window.history.replaceState(null, '', '?scene=game&room=' + data.code)
      })
      socket.on('case:error', (text) => {
        notify(text)
        if (/不存在|过期|无法恢复/.test(text)) exitAfterError(text)
      })
      function exitAfterError(text: string) {
        exit()
        P('online')
        notify(text)
      }
      socket.on('disconnect', () => O(false))
      socket.on('case:history', (h) => network.load(h))
      socket.on('case:weights', Weights)
      socket.on('case:pen', (op) => network.act(op))
      socket.on('case:clue', (text) => {
        B((n: any) => (!n ? n : { ...n, messages: [...(n.messages || []), text] }))
        sound('type')
      })
      socket.on('case:state', (n) => {
        if(n.shared)setShared(n.shared)
        netRef.current = n
        clockSync.current = n.now - Date.now()
        N(Date.now())
        B(n)
        const state = n.code + n.round + n.phase
        if (state === last.current) return
        last.current = state
        M('')
        R(null)
        H(false)
        P('room')
        Y('')
        if (n.phase === 'vote') F(network.image())
        if (n.phase === 'report' && ended.current !== state) {
          ended.current = state
          finish(
            { ...n, target: find(n.target), options: n.options.map(find), no: n.code + '-' + n.round },
            network,
          )
        }
      })
      network.emit = (cmd) => {
        if (socket.connected) socket.emit('case:pen', cmd)
      }
      socket.connect()
    }
    return () => {
      clearInterval(ticker)
      clearInterval(tune)
      socket.removeAllListeners()
      socket.disconnect()
    }
  }, [])
  const startOnline = async () => {
    const category=pool(all,cat).length?cat:'全部随机'
    const uploads=[]
    if(!pool(bank,category).length){
      const chosen=pool(custom,category).sort(()=>Math.random()-.5).slice(0,6)
      if(!confirm('将以下有权使用的图片与证词分享给房间成员，确认开局？'+chosen.map(c=>c.name).join('、')))return
      for(const card of chosen){
        const c=await photo(card,256)
        uploads.push({...card,image:c.toDataURL('image/jpeg',.73)})
      }
    }
    socket.emit('case:begin',{duration,cat:category,level,uploads})
  }
  function join(create: boolean) {
    if (!name.trim() || (!create && !/^\d{6}$/.test(code))) return notify('请填写昵称和六位房间码')
    localStorage.noelName = name.trim()
    localStorage.inkAvatar = avatar
    socket.emit('rename', name)
    socket.emit('case:join', { name, avatar, code: create ? '' : code })
  }
  function feedback(choice: number) {
    const votes = read('inkVotes', {}),
      id = report!.target.id
    const a = votes[id] || [0, 0, 0, 0]
    a[choice] = 1
    a[choice ^ 1] = 0
    votes[id] = a
    localStorage.inkVotes = JSON.stringify(votes)
    if (online && !report!.target.image) socket.emit('case:feedback', { choice, card: id })
    notify('已记录，会影响之后的抽题')
  }
  const streak = list.findIndex((r) => r.points < 80)
  const invite = net ? new URL('/?scene=game&room=' + net.code, location.href) : null
  if (invite && net.address) invite.hostname = net.address
  const settings = (
    <div className="ink-fields">
      {!net && (
        <label>
          随机题库
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        案件难度
        <select aria-label="案件难度" value={level} onChange={(e) => difficulty(e.target.value)}>
          {modes.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <p>简单直接给特征，普通按人物口吻讲，困难只留片段。下局生效。</p>
      {['sound', 'music'].map((k, i) => (
        <button className="ink-line" key={k} onClick={() => prefs.toggle(k as any)}>
          {i ? '背景音乐' : '操作音效'} <b>{prefs[k as 'sound' | 'music'] ? '开启' : '关闭'}</b>
        </button>
      ))}
      <p>
        快捷键　B 铅笔　E 橡皮　F 填充
        <br />
        Ctrl + Z 撤销　Ctrl + Shift + Z 重做
      </p>
      {!offline && <a href="?scene=game&classic=1">打开旧版画像事务所 · 好友与战绩</a>}
    </div>
  )
  return (
    <div className="detect" onPointerDownCapture={unlock} onKeyDownCapture={unlock}>
      <div className="ink-head">
        <div>
          {page === 'home' ? (
            <a href={entrance}>
              <ArrowLeft />
              返回游园会
            </a>
          ) : (
            <button onClick={() => (active || phase === 'vote' || net ? show('leave') : exit())}>
              <ArrowLeft />
              {net ? '离开房间' : '返回事务所'}
            </button>
          )}
        </div>
        <b>
          {active || phase === 'vote' ? (
            <>
              {net ? '房 ' + net.code : '案卷 ' + game.no}　{net?.title || game?.title}
            </>
          ) : (
            '画像事务所'
          )}
        </b>
        <div>
          {active || phase === 'vote' ? (
            <span>
              <Clock />
              {phase === 'vote' && !net ? clock(game.elapsed) : clock(time)}
            </span>
          ) : (
            <>
              <button title="背景音乐" aria-pressed={prefs.music} onClick={() => prefs.toggle('music')}>
                <Music />
              </button>
              <button title="操作音效" onClick={() => prefs.toggle('sound')}>
                {prefs.sound ? <Volume2 /> : <VolumeX />}
              </button>
            </>
          )}
          <button title="游戏设置" onClick={() => show('settings')}>
            <Settings />
          </button>
        </div>
      </div>
      <div className={'ink-view ' + (active ? 'in-draw' : '')} key={phase}>
        {net && !online && (
          <div className="ink-warning">连接中断，正在重连。房间继续计时，席位保留 45 秒。</div>
        )}
        {net && online && net.users.some((u: any) => !u.online) && (
          <div className="ink-warning">队友断线，等待重连中，倒计时继续。</div>
        )}
        {page === 'home' && <Desk go={begin} no={gameNo()} cat={cat} />}
        {phase === 'online' && (
          <div className="ink-sheet ink-fields">
            <h2>好友联机</h2>
            <p>{online ? '2 至 8 人 · 一人描述，一人画，其余人只看画猜。' : '正在连接服务器…'}</p>
            <label>
              我的昵称
              <input maxLength={12} value={name} onChange={(e) => U(e.target.value)} />
            </label>
            <div className="ink-avatars">
              {avatarNames.map((title, i) => (
                <button key={i} title={title} aria-pressed={i === avatar} onClick={() => Q(i)}>
                  <Portrait index={i} />
                </button>
              ))}
            </div>
            <input
              aria-label="房间码"
              placeholder="六位房间码"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => C(e.target.value.replace(/\D/g, ''))}
            />
            <div className="ink-line">
              <button className="ink-btn green" disabled={!online} onClick={() => join(false)}>
                加入房间
              </button>
              <button className="ink-btn solid" disabled={!online} onClick={() => join(true)}>
                创建房间
              </button>
            </div>
          </div>
        )}
        {phase === 'lobby' && (
          <div className="ink-sheet ink-fields">
            <h2>房间 {net.code}</h2>
            <div className="ink-line">
              <input readOnly value={invite!.href} onFocus={(e) => e.target.select()} />
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(invite!.href)
                    notify('已复制邀请链接')
                  } catch {
                    notify('点链接全选，长按或按 Ctrl+C 复制')
                  }
                }}
              >
                <Copy />
                复制邀请
              </button>
            </div>
            {net.users.map((u: any, i: number) => (
              <div key={i} className="ink-user">
                <Portrait index={u.avatar} />
                {u.name}　{i === 0 ? '房主' : ''}　{u.online ? '在线' : '离线'}
              </div>
            ))}
            {net.host ? (
              <>
                <label>
                  联机题库
                  <select
                    value={pool(all, cat).length ? cat : '全部随机'}
                    onChange={(e) => setCat(e.target.value)}
                  >
                    {categories
                      .filter((c) => pool(all, c).length)
                      .map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                  </select>
                </label>
                <label>
                  难度
                  <select value={level} onChange={(e) => difficulty(e.target.value)}>
                    {modes.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>
                <label>
                  每轮绘画
                  <select value={duration} onChange={(e) => T(+e.target.value)}>
                    {[60, 90, 120, 180, 240].map((s) => (
                      <option key={s} value={s}>
                        {s} 秒
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="ink-btn solid"
                  disabled={!online || net.users.length < 2}
                  onClick={startOnline}
                >
                  开始办案
                </button>
              </>
            ) : (
              <p>等待房主开始办案</p>
            )}
          </div>
        )}
        {active && (
          <div className="ink-studio">
            <div className="ink-notes">
              {!net ? (
                <>
                  <div className="ink-person">
                    <Portrait index={[7, 3, 1][index]} />
                    <div key={index}>
                      <b>{['巡逻员 · 阿探', '面包师 · 小麦', '老邻居 · 周伯'][index]}</b>
                      <Clue text={game.clues[index] + '。'} />
                    </div>
                  </div>
                  <div className="ink-tags">
                    {['轮廓', '五官', '装扮'].map((k, i) => (
                      <button
                        key={k}
                        aria-pressed={index === i}
                        onClick={() => {
                          I(i)
                          sound()
                        }}
                      >
                        {i ? '追问' : ''}
                        {k}
                      </button>
                    ))}
                  </div>
                  <p className="ink-help">想画几笔就画几笔。交卷后在六张照片中认人，猜对就有 80 分。</p>
                </>
              ) : (
                <>
                  <b>
                    第 {net.round} 局 · {net.role}
                  </b>
                  {net.role === '侦探' ? (
                    <p>观察画像师的笔迹，交卷后从六人中指认。</p>
                  ) : (
                    <>
                      <div className="ink-messages">
                        {net.messages?.length
                          ? [...net.messages].reverse().map((m, i) => <p key={i}>{m}</p>)
                          : '等待目击者描述…'}
                      </div>
                      {net.role === '目击者' && (
                        <>
                          <div className="ink-tags">
                            {['轮廓', '五官', '装扮'].map((k, i) => (
                              <button key={k} onClick={() => Y(net.tips[i])}>
                                引用{k}
                              </button>
                            ))}
                          </div>
                          <form
                            className="ink-line"
                            onSubmit={(e) => {
                              e.preventDefault()
                              if (msg.trim() && online) {
                                socket.emit('case:clue', msg)
                                Y('')
                              }
                            }}
                          >
                            <input
                              value={msg}
                              placeholder="描述外貌，别说名字"
                              onChange={(e) => Y(e.target.value)}
                              maxLength={120}
                            />
                            <button disabled={!online}>发送</button>
                          </form>
                        </>
                      )}
                    </>
                  )}
                </>
              )}
              {editable && (
                <button className="ink-btn solid ink-submit" disabled={isNet && !online} onClick={submit}>
                  提交画像
                  <ArrowRight />
                </button>
              )}
            </div>
            {net?.role === '目击者' ? (
              <div className="ink-secret">
                <Portrait card={find(net.target)} />
                <p>仅你可见 · {find(net.target).name}</p>
                <Board book={book} edit={false} />
              </div>
            ) : (
              <Board book={book} edit={editable} disabled={!!net && !online} play={() => play(book.lines)} />
            )}
          </div>
        )}
        {phase === 'vote' &&
          (net?.role === '目击者' ? (
            <div className="ink-sheet">
              <h2>等待大家指认…</h2>
              <img src={png} alt="画像师作品" />
            </div>
          ) : (
            <Vote
              options={net ? net.options.map(find) : game.options}
              png={png}
              locked={pending.current || net?.voted || (!!net && !online)}
              select={(choice) =>
                net ? socket.emit('case:vote', choice) : finish({ ...game, choice }, book)
              }
            />
          ))}
        {phase === 'report' && report && (
          <ReportView
            r={report}
            play={() => play(report.lines)}
            again={net ? (net.host && online ? startOnline : null) : () => begin('solo')}
            feedback={feedback}
            history={history}
            network={isNet}
            notify={notify}
            query={
              online
                ? async (r: Report) => {
                    const small = surface(192)
                    small.drawImage(await loadImage(r.png), 0, 0, 192, 192)
                    const pics = [await photo(r.target, 192), small.canvas].map((c) =>
                      c.toDataURL('image/jpeg', 0.7),
                    )
                    return socket
                      .timeout(11000)
                      .emitWithAck('case:review', pics)
                      .catch(() => null)
                  }
                : null
            }
          >
            {net && (
              <div>
                {net.users.map((u: any, i: number) => (
                  <p key={i}>
                    {u.name} · {u.role}　{u.choice ? find(u.choice).name : ''} +{u.earned}　累计 {u.score}
                  </p>
                ))}
                {!net.host && <p>等待房主开始下一轮</p>}
              </div>
            )}
          </ReportView>
        )}
      </div>
      {modal && (
        <Modal
          title={
            (
              {
                archive: '作品档案',
                leave: '离开本案？',
                movie: '笔画回放',
                settings: '游戏设置',
                bank: '选择题库',
              } as any
            )[modal]
          }
          close={() => M('')}
        >
          {modal === 'settings' ? (
            settings
          ) : modal === 'leave' ? (
            <>
              <p>离开将放弃当前进度，联机进行中的案件也会中止。</p>
              <button className="ink-btn solid" onClick={exit}>
                确认离开
              </button>
            </>
          ) : modal === 'bank' ? (
            <CaseBank {...{ bank: all, cat, setCat, refresh: cards, notify }} />
          ) : modal === 'movie' ? (
            <Movie lines={movie} />
          ) : (
            <>
              <p>
                共 {list.length} 案　连续破案 {streak < 0 ? list.length : streak} 次
              </p>
              <h3>
                {!list.length
                  ? '你的第一份破案记录会留在这里。'
                  : list.some((r) => r.points >= 90)
                    ? '徽章 · 火眼金睛'
                    : list.length >= 3
                      ? '徽章 · 勤奋画师'
                      : '徽章 · 初来报到'}
              </h3>
              <div className="ink-grid">
                {list.map((r) => (
                  <div key={r.key}>
                    <button
                      onClick={() => {
                        H(true)
                        R(r)
                        M('')
                        P('report')
                      }}
                    >
                      <img src={r.png} alt={r.target.name} />
                      {r.no} · {r.points} 分
                    </button>
                    <button
                      title="删除作品"
                      onClick={async () => {
                        if (confirm('确定删除这份作品？')) {
                          await db('reports', 'remove', r.key)
                          reports()
                        }
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
          {status && <p role="status">{status}</p>}
        </Modal>
      )}
      {status && !modal && (
        <div className="ink-status" role="status">
          {status}
        </div>
      )}
    </div>
  )
}

