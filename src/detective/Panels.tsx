import {portraitURL} from './lab'
import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Users,
  NotebookPen,
  CalendarDays,
  BookOpen,
  Search,
  X,
  Download,
  Play,
  Trash,
  Paperclip,
  ArrowLeft,
} from 'lucide-react'
import { gsap } from 'gsap'
import { Card, Report, art, inspect, db, offline, photo, loadImage, weighted } from './lab'
import { categories, clock, number, reactions, pool, safe } from './rules.mjs'
import { count, replay, Stroke, surface } from './ink'
import { sound } from './audio'
export function Portrait({ card, index = 7, label = '' }: { card?: Card; index?: number; label?: string }) {
  const cell = card?.cell ?? index
  return (
    <span
      className="ink-pic"
      role="img"
      aria-label={label || '插画'}
      style={{
        mixBlendMode:card?.illustration?"normal":"multiply",backgroundRepeat:"no-repeat",backgroundImage: `url("${card?.image || portraitURL(card?.illustration) || art(card?.sheet || 'pals')}")`,
        backgroundSize: card?.illustration ? 'contain' : card?.image ? 'cover' : '400% 300%',
        backgroundPosition: card?.image||card?.illustration
          ? 'center'
          : `${((cell % 4) * 100) / 3}% ${Math.floor(cell / 4) * 50}%`,
      }}
    />
  )
}
function Credit({card}:{card:Card}){
  const c=card.credit
  return c?<details onClick={e=>e.stopPropagation()}><summary style={{fontSize:11,cursor:'pointer'}}>图源及许可</summary><small style={{display:"block",fontSize:11,lineHeight:1.5,overflowWrap:"anywhere"}}>
    <a href={c.source} target="_blank" rel="noreferrer">{c.author}</a> · <a href={c.link||c.source} target="_blank" rel="noreferrer">{c.license}</a> · 缩图</small></details>:null
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: React.ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current!.showModal()
  }, [])
  return (
    <dialog
      className="ink-modal"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div>
        <div className="ink-line">
          <h2>{title}</h2>
          <button title="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Movie({ lines }: { lines: Stroke[] }) {
  const ref = useRef<HTMLCanvasElement>(null),
    [version, V] = useState(0),
    [ended, E] = useState(false)
  useEffect(() => replay(ref.current!.getContext('2d')!, lines, () => E(true)), [version])
  return (
    <>
      <canvas ref={ref} className="ink-film" width={820} height={820} />
      <button
        className="ink-btn"
        onClick={() => {
          V(version + 1)
          E(false)
        }}
      >
        <Play />
        {ended ? '再放一次' : '从头回放'}
      </button>
    </>
  )
}
export function Desk({ go, no, cat }: { go: (page: string) => void; no: string; cat: string }) {
  return (
    <div className="ink-desk">
      <div className="ink-folder">
        <div className="ink-tab">案卷编号　{no}</div>
        <div className="ink-file">
          <div className="ink-letter">
            <Paperclip />
            <span>画像事务所　·　绝密档案</span>
            <b>仅供破案</b>
          </div>
          <h1>
            童年<span>嫌疑人</span>
            <Search />
          </h1>
          <p>听证词，画嫌疑人，再从六张照片里认出真身。</p>
          <button className="ink-pair" aria-label="翻开案卷，单人破案" onClick={() => go('solo')}>
            <span className="ink-photo">
              <Portrait index={8} />
              <b>目击原图</b>
            </span>
            <svg
              className="ink-arrow"
              viewBox="0 0 100 60"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="5"
            >
              <path d="M4 47 Q43 1 90 35L67 7M90 35L56 42" />
            </svg>
            <span className="ink-photo">
              <svg
                className="ink-doodle"
                viewBox="0 0 230 230"
                stroke="#242a28"
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path fill="#222e29" d="M49 65C-4 22 72 6 69 59M129 39C140-10 199 7 158 56" />
                <path
                  fill="#fffdfa"
                  d="M72 45C136 10 162 48 167 77Q199 121 147 128C167 133 209 212 116 206C48 217 42 158 64 127C22 114 29 55 72 45Z"
                />
                <path
                  fill="#26322e"
                  d="M54 84C51 65 90 46 93 76C97 110 42 116 54 84ZM122 63C148 45 165 79 147 90C133 98 105 80 122 63ZM96 91l14-3-5 9ZM62 132Q89 156 95 129Q100 170 72 164ZM147 135Q171 100 184 127Q176 156 147 151ZM79 183Q42 168 42 211Q83 220 79 183M128 190Q159 165 168 208Q141 224 128 190Z"
                />
                <path d="M67 80l4 1M135 72l4-1" stroke="#fff" strokeWidth="9" />
                <path d="M96 101Q110 110 120 95M19 76L6 71M24 57L9 43" />
                <path
                  stroke="#467d49"
                  strokeWidth="8"
                  d="M127 204L201 73M187 99Q215 73 220 110M190 89Q171 57 181 49M161 145L179 151"
                />
                <path stroke="#d95545" d="M53 112l9-7m-2 8 10-8m71-6 6-6m-1 9 9-8" />
              </svg>
              <b>现场画像</b>
            </span>
          </button>
          <div className="ink-mains">
            <button className="ink-btn solid" onClick={() => go('solo')}>
              <PencilIcon />
              单人破案
              <ArrowRight />
            </button>
            {!offline && (
              <button className="ink-btn green" onClick={() => go('online')}>
                <Users />
                好友联机
              </button>
            )}
          </div>
          <div className="ink-short">
            <button onClick={() => go('bank')}>
              <BookOpen />
              题库 · {cat}
            </button>
            <button onClick={() => go('daily')}>
              <CalendarDays />
              每日案件
            </button>
            <button onClick={() => go('archive')}>
              <NotebookPen />
              作品档案
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
function PencilIcon() {
  return <NotebookPen />
}
export function CaseBank({ bank, cat, setCat, refresh, notify }: any) {
  const [form, F] = useState<any>(null),
    [busy, B] = useState(false)
  const [query,setQuery]=useState('')
  const [pending,queue]=useState<File[]>([])
  async function next(){
    const [file,...rest]=pending
    queue(rest)
    F(null)
    if(file)await upload(file)
  }
  async function upload(file: File) {
    B(true)
    try {
      F({ ...(await inspect(file)), category: '好友自定义题库' })
    } catch (e) {
      notify((e as Error).message)
    } finally {
      B(false)
    }
  }
  async function save() {
    if (!form.name.trim() || !form.image || !form.outline.trim() || !form.face.trim() || !form.outfit.trim())
      return notify('请补齐图片、名称与三段证词')
    const features = [form.outline, form.face, form.outfit]
    if (!safe(features.join(''), { ...form, aliases: [] })) return notify('证词里不能出现名字')
    if (bank.some((c: Card) => c.name === form.name.trim() && c.id !== form.id))
      return notify('已有同名角色，请给这个版本起个新名字')
    try {
      await db('cards', 'save', {
        ...form,
        name: form.name.trim(),
        features,
        aliases: [],
        id: form.id || 'local' + Date.now(),
        tags: [form.category],
        joke: '熟悉的朋友，崭新的画风。',
        difficulty: '普通',
        cell: 0,
        sheet: '',
      })
      setCat(form.category)
      await refresh()
      await next()
      notify('已保存在本机题库')
    } catch {
      notify('存储空间不足，请清理本地存储')
    }
  }
  return form ? (
    <div className="ink-fields">
      <Portrait card={form} />
      <p>颜色与长宽来自本机像素分析。请核对五官、补充道具，别写名字、作品或称号。</p>
      <select
        aria-label="导入分类"
        value={form.category}
        onChange={(e) => F({ ...form, category: e.target.value })}
      >
        {categories.slice(-4).map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      {['name', 'outline', 'face', 'outfit'].map((k, i) => (
        <label key={k}>
          {['名称', '轮廓', '五官', '装扮'][i]}
          <input
            maxLength={i ? 100 : 28}
            value={form[k]}
            onChange={(e) => F({ ...form, [k]: e.target.value })}
          />
        </label>
      ))}
      <div className="ink-line">
        <button onClick={()=>{queue([]);F(null)}}>取消</button>
        {pending.length>0&&<button onClick={next}>跳过 · 另有 {pending.length} 张</button>}
        <button className="ink-btn green" onClick={save}>
          保存角色
        </button>
      </div>
    </div>
  ) : (
    <>
      <div className="ink-tags">
        {categories.map((k: string) => (
          <button key={k} aria-pressed={cat === k} onClick={() => {setCat(k);setQuery("")}}>
            {k} {pool(bank, k).length}
          </button>
        ))}
      </div>
      <label className="ink-btn green">
        {busy ? '正在读取…' : '导入我的图片'}
        <input
          type="file"
          multiple hidden
          disabled={busy}
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const [first,...rest]=Array.from(e.target.files||[])
            queue(rest)
            if(first)upload(first)
            e.target.value = ''
          }}
        />
      </label>
      <p>案件均为虚构游戏，与图中人物无关。可多选图片并逐张核对证词。请只导入有权使用的图片。本地存储。仅当房主选自定义分类并确认后，所选图片才发送给房间。</p>
      <input aria-label="搜索题库" style={{width:'100%',padding:10,marginBottom:12}} placeholder="搜索人物、动物或别名" value={query} onChange={e=>setQuery(e.target.value)}/>
      <div className="ink-grid">
        {pool(bank, cat).filter((c:Card)=>[c.name,...(c.aliases||[])].some(n=>n.toLowerCase().includes(query.trim().toLowerCase()))).map((c: Card) => (
          <div key={c.id}>
            <Portrait card={c} />
            {c.name}<Credit card={c}/>
            {c.image && (
              <div>
                <button onClick={() => F(c)}>编辑</button>{' '}
                <button
                  title="删除"
                  onClick={async () => {
                    if (confirm('从题库删除这张画像？')) {
                      await db('cards', 'remove', c.id)
                      refresh()
                    }
                  }}
                >
                  <Trash />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
export function Vote({
  options,
  png,
  select,
  locked,
}: {
  options: Card[]
  png: string
  select: (id: string) => void
  locked: boolean
}) {
  const [id, S] = useState('')
  return (
    <div className="ink-sheet ink-vote">
      <div>
        <h2>认得出来吗？</h2>
        <p>从六张证件照里，选出你听到的那一位。</p>
        <img src={png} alt="已封存的画作" />
      </div>
      <div>
        <div className="ink-grid">
          {options.map((c, i) => (
            <button
              key={c.id}
              aria-label={i + 1 + ' 号'}
              disabled={locked}
              aria-pressed={c.id === id}
              onClick={() => S(c.id)}
            >
              <Portrait card={c} />
              <b>{i + 1} 号</b>
            </button>
          ))}
        </div>
        <button disabled={!id || locked} className="ink-btn solid" onClick={() => select(id)}>
          {locked ? '已提交，等待其他人' : '确认指认'}
          <ArrowRight />
        </button>
      </div>
    </div>
  )
}
export async function poster(r: Report) {
  const ctx = surface(1200),
    canvas = ctx.canvas
  canvas.height = 1430
  ctx.fillStyle = '#faf6eb'
  ctx.fillRect(0, 0, 1200, 1430)
  ctx.fillStyle = '#183e35'
  ctx.font = '88px "Ma Shan Zheng",serif'
  ctx.fillText('童年嫌疑人', 72, 134)
  ctx.font = '36px monospace'
  ctx.fillText('案卷 ' + r.no + '    ' + r.title, 76, 222, 1060)
  ctx.drawImage(await photo(r.target, 510), 72, 285, 510, 510)
  ctx.drawImage(await loadImage(r.png), 618, 285, 510, 510)
  ctx.textAlign = 'center'
  ctx.fillText('原图 · ' + r.target.name, 325, 860, 480)
  ctx.fillText('现场画像 · ' + count(r.lines) + ' 笔', 875, 860)
  const score = r.results.find((o) => o.id === r.target.id)!.similarity
  ctx.fillStyle = '#b43732'
  ctx.font = '68px "Ma Shan Zheng",serif'
  ctx.fillText('相似度 ' + score + '%   ·   本案 ' + r.points + ' 分', 600, 980)
  ctx.fillStyle = '#183e35'
  ctx.font = '37px sans-serif'
  ctx.fillText(r.target.joke, 600, 1070, 1060)
  if(r.target.credit){
    ctx.save();ctx.font="16px sans-serif";ctx.textAlign="center"
    const c=r.target.credit
    ctx.fillText(c.author+' · '+c.license+' · 缩图 '+c.link,600,1104,1080)
    ctx.fillText(c.source,600,1126,1080);ctx.restore()
  }
  ctx.textAlign = 'left'
  ctx.fillText('再次挑战  ·  画像事务所', 80, 1230, 800)
  ctx.font = '28px sans-serif'
  ctx.fillText('本地估算   /   ' + clock(r.elapsed) + '   /   仅供娱乐', 80, 1310)
  if (!offline) {
    const QR = (await import('qrcode')).default
    ctx.drawImage(
      await loadImage(await QR.toDataURL(location.origin + '/?scene=game', { width: 210, margin: 1 })),
      920,
      1145,
    )
  }
  const link = document.createElement('a')
  link.href = canvas.toDataURL()
  link.download = '童年嫌疑人-' + r.no + '.png'
  link.click()
}
export function ReportView({ r, play, again, feedback, network, history, query, notify, children }: any) {
  const stamp = useRef<HTMLSpanElement>(null),
    [v, V] = useState<number[]>([]),
    [model, M] = useState<any>(null)
  const target = r.results.find((x: any) => x.id === r.target.id),
    right = r.choice === r.target.id
  const witness = r.role === '目击者',
    rank = 1 + r.results.filter((o: any) => o.similarity > target.similarity).length
  const grades = ['灵魂画师', '抓错人了', '嫌疑人逃脱', '成功抓捕', '刑侦专家', '神级画像师']
  const grade = grades[[20, 40, 60, 75, 90].filter(n => r.points >= n).length]
  useEffect(() => {
    if (!history) {
      sound(right || (witness && r.points) ? 'win' : 'lose')
      if (localStorage.winterMotion !== 'off' && !matchMedia('(prefers-reduced-motion)').matches)
        gsap.from(stamp.current, { scale: 2.5, opacity: 0, delay: 0.25, duration: 0.38, ease: 'back.out(2)' })
    }
  }, [r.key])
  return (
    <div className="ink-sheet ink-report">
      <div className="ink-line">
        <h2>结案报告　{r.points} 分</h2>
        <span ref={stamp} className="ink-stamp">
          {witness ? '证词归档' : right ? '认对了' : '认错了'}
        </span>
      </div>
      <p>
        案卷 {r.no}　{r.title}　·　{clock(r.elapsed)}　·　{count(r.lines)} 笔
      </p>
      <div className="ink-compare">
        <div>
          <Portrait card={r.target} />
          <b>正确答案 · {r.target.name}</b><Credit card={r.target}/>
        </div>
        <div>
          <img src={r.png} alt="现场画像" />
          <b>
            {witness
              ? '画像师的作品'
              : '你的选择 · ' + (r.options.find((o: Card) => o.id === r.choice)?.name || '未指认')}
          </b>
        </div>
      </div>
      <h3>{r.target.joke}</h3>
      <p>
        {r.results[0].similarity ? (
          <>
            本地估算　匹配第一名 <b>{r.results[0].name}</b>　目标第 {rank} 名　相似度{' '}
            <strong>{target.similarity}%</strong>
          </>
        ) : (
          '本地估算 · 有效笔迹太少，六人并列 0%，无法区分。'
        )}
      </p>
      <details>
        <summary>查看六人比对与计分方式</summary>
        {r.role === '单人' && <p>本案称号 · {grade}</p>}
        <p>
          线条粗细、留白、上色都会影响像素比对，不能判断你画的是谁。
          {r.role === '单人'
            ? '认对得 80 分，画作相似度占 20 分。'
            : '联机认对得 100 分，目击者按大家的认对率计分。'}
        </p>
        <p>轮廓 30% · 分区特征 30% · 颜色 20% · 暗线细节 20%</p>
        {r.results.map((o: any) => (
          <div className="ink-line" key={o.id}>
            {o.name}
            <small>{o.values.join(' / ')}</small>
            <b>{o.similarity}%</b>
          </div>
        ))}
        {!offline && query && !r.target.image && (
          <button
            disabled={model === '…'}
            onClick={async () => {
              M('…')
              M((await query(r)) || '未配置模型或服务不可用，保留本地估算。')
            }}
          >
            可选模型复核（将提交两张小图）
          </button>
        )}
        {model && (
          <p>
            {typeof model === 'string'
              ? model
              : `模型估分 ${weighted(model.scores)}。${model.reason} ${model.joke}`}
          </p>
        )}
      </details>
      {children}
      <div className="ink-short">
        <button onClick={() => poster(r).catch(() => notify('海报保存失败，请检查浏览器下载设置'))}>
          <Download />
          保存海报
        </button>
        <button onClick={play}>
          <Play />
          回放
        </button>
        {again && (
          <button className="ink-btn solid" onClick={again}>
            {network ? '下一局' : '再来一案'}
            <ArrowRight />
          </button>
        )}
      </div>
      {!history && (
        <div className="ink-tags">
          {reactions.map((k, i) => (
            <button
              key={i}
              aria-pressed={v.includes(i)}
              onClick={() => {
                feedback(i)
                V([...v.filter((a) => Math.floor(a / 2) !== Math.floor(i / 2)), i])
              }}
            >
              {k}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
