export const categories = [
  '全部随机',
  '童年回忆',
  '中国神话',
  '世界经典',
  '童话世界',
  '历史名人',
  '传统民俗',
  '照片与肖像','银幕与舞台','体育明星','动物世界',
  '国产动画',
  '日本动画',
  '其他授权角色',
  '好友自定义题库',
]
export const modes = ['简单', '普通', '困难']
export const topics = [
  '雪人鼻子失踪案',
  '姜饼人的纽扣去哪了',
  '驯鹿停车位被占案',
  '圣诞袜里长出一根葱',
  '礼盒半夜打呼噜案',
  '糖果拐杖集体变直案',
  '谁把雪花剪成了方块',
  '热可可泡泡越狱案',
  '一只手套的离家出走',
  '松树上的咸鱼之谜',
  '饼干罐只剩一颗渣',
  '雪球滚进了被窝',
]
export const brushes = ['铅笔', '马克笔', '毛笔', '蜡笔', '橡皮', '填充', '直线', '矩形', '椭圆']
export const reactions = ['我认识这个角色', '我没见过这个角色', '线索太明显', '线索太难']
export function pick(a) {
  return a[Math.floor(Math.random() * a.length)]
}
export function shuffle(a) {
  const list = a.slice()
  for (let i = list.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[list[j], list[i]] = [list[i], list[j]]
  }
  return list
}
export function pool(bank, cat) {
  return bank.filter(
    (c) => cat === '全部随机' || c.tags.includes(cat) || (cat === '好友自定义题库' && c.image),
  )
}
export function choose(bank, cat, recent = [], votes = {}, difficulty = '普通') {
  const opts = pool(bank, cat)
  const recentNames = recent.slice(0,20).map(id=>bank.find(c=>c.id===id)?.name)
  const age = c => recentNames.indexOf(c.name)
  const oldest = Math.min(...opts.map((c) => (age(c) < 0 ? -1 : 20 - age(c))))
  const fresh = opts.filter((c) => (age(c) < 0 ? -1 : 20 - age(c)) === oldest)
  const weights = fresh.map((c) => {
    const [yes = 0, no = 0, obvious = 0, hard = 0] = votes[c.id] || []
    return (cat==='全部随机' && c.illustration ? .55 : 1)*((c.difficulty === difficulty ? 1.4 : 1) * (3 + yes)) / (4 + yes + no + 0.5 * (obvious + hard))
  })
  let roll = Math.random() * weights.reduce((a, b) => a + b, 0)
  return fresh.find((_, i) => (roll -= weights[i]) <= 0) || fresh.at(-1)
}
export function six(bank, target, cat) {
  const same = pool(bank, cat === '全部随机' ? target.category : cat)
  const rest = shuffle(bank.filter((c) => !same.includes(c)))
  const pack = shuffle(same)
    .concat(rest)
    .filter((c) => c.id !== target.id && c.name !== target.name)
  const seen = new Set()
  return shuffle([target, ...pack.filter((c) => !seen.has(c.name) && seen.add(c.name)).slice(0, 5)])
}
export function testimony(c, level) {
  const facts = [c.outline, c.face, c.outfit]
  if (level === '简单') return facts
  const intro = [
    pick(['我按顺序记下了，', '看仔细了，', '巡逻记录上写着，']),
    pick(['刚出炉我就看见了！', '我满手都是面粉，倒是瞧见了，', '我正在揉面呢，']),
    pick(['哎，别的记不住，就记得', '你这么一问，我想起来了，', '我眼镜落在家了，好像是']),
  ]
  if (level === '困难') {
    const [a, b, d] = facts.map((t) => t.split(/[，。；]/).filter(Boolean))
    return [
      '路灯下只看清一小块影子，' + a[0],
      '隔着起雾的橱窗，' + (b.find((x) => x.includes('像')) || b[0]),
      '晾衣绳挡住一半，我只瞥见' + d[0],
    ]
  }
  return facts.map((s, i) => intro[i] + s)
}
export function safe(text, c) {
  const norm = (t) =>
    t
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\s\p{P}\p{S}]/gu, '')
  return ![c.name, ...c.aliases].some((n) => norm(n) && norm(text).includes(norm(n)))
}
export const clock = (n) => [Math.floor(n / 60), n % 60].map((v) => String(v).padStart(2, '0')).join(':')
export const number = (n) => String(n).padStart(4, '0')

