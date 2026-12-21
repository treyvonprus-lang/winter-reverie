// 题库服务端和单机共享。联机时角色索引只下发给有权限的一方。
export const types = ['兔', '熊', '猫', '鹿', '雪人', '企鹅']
export const colors = ['#d23f36', '#29765b', '#32689a', '#d69227', '#9a529b']
const tones = ['红', '绿', '蓝', '橙', '紫'],
  names = ['莓果', '薄荷', '海盐', '焦糖', '葡萄'],
  hats = ['毛线帽', '小礼帽', '尖顶帽', '花朵', '蝴蝶结']
export const cases = Array.from({ length: 30 }, (_, id) => {
  let t = id % 6,
    k = Math.floor(id / 6),
    hat = (k + t) % 5,
    glasses = (k + t) % 2 === 1
  let clues = [
    [
      '脸很圆，一对直立的长耳朵',
      '两只小圆耳，浅棕色圆脸',
      '三角耳，脸两侧都有胡须',
      '一对分叉的树角，棕色椭圆脸',
      '白白的圆脑袋，鼻子又细又长',
      '深色脑袋，脸上有一片白色',
    ][t],
    tones[k] + '色围巾，配同色的' + hats[hat],
    glasses ? '戴一副黑色圆框眼镜' : '黑豆眼，没有眼镜',
    [
      '粉色鼻子，嘴巴像个小小的 w',
      '椭圆的米色口鼻',
      '粉色小鼻子，弯弯的笑脸',
      '大红鼻子，非常醒目',
      '橙色尖鼻子，嘴是五颗石头',
      '橙色三角形小嘴',
    ][t],
  ]
  return {
    id,
    t,
    k,
    hat,
    glasses,
    clues,
    name: names[k] + types[t],
    aliases: [
      names[k] + types[t],
      tones[k] + types[t],
      tones[k] + '色' + types[t],
      ['berry', 'mint', 'sea', 'caramel', 'grape'][k] +
        ['rabbit', 'bear', 'cat', 'deer', 'snowman', 'penguin'][t],
    ],
  }
})
export function lineup(id) {
  let a = cases
    .filter((o) => o.id !== id)
    .map((o) => ({
      id: o.id,
      key: Math.random() + (o.t === id % 6 ? 0.61 : 0) + (o.k === Math.floor(id / 6) ? 0.55 : 0),
    }))
    .sort((a, b) => b.key - a.key)
    .slice(0, 5)
    .map((a) => a.id)
  a.splice(Math.floor(Math.random() * 6), 0, id)
  return a
}
export function portrait(id) {
  let { t, k, hat, glasses } = cases[id],
    color = colors[k],
    fur = ['#fff9ee', '#ba794d', '#f4b559', '#bf7944', '#fff', '#243745'][t]
  let oval = (x, y, w, h, fill) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${fill}"/>`,
    path = (d, f = 'none') => `<path d="${d}" fill="${f}"/>`,
    pair = (fn) =>
      [-1, 1].map((s) => `<g transform="translate(100 0) scale(${s} 1)">${fn()}</g>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 210" stroke="#37271f" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"><rect width="200" height="210" fill="#f6e6cc" stroke="none"/>${pair(() => [oval(36, 59, 15, 46, fur) + oval(36, 54, 6, 24, '#ffaca5'), oval(46, 68, 22, 22, fur), path('M24 74 L56 38 L61 98Z', fur), path('M32 76L56 40 54 18 M56 42L76 34 76 20 M49 49L30 30'), '', ''][t])}
${oval(100, 189, 55, 45, fur)}${oval(100, 114, t === 3 ? 55 : 65, 56, fur)}${t === 5 ? oval(100, 121, 52, 43, 'white') : ''}
${pair(() => oval(24, 109, 4.6, 6, '#30221f') + (glasses ? oval(24, 109, 19, 18, 'none') : '') + oval(40, 132, 7, 3, '#ec9485') + (t === 2 ? path('M49 122l27 -7 M49 130l27 6') : ''))}
${glasses ? path('M95 108H105') : ''}${t === 1 ? oval(100, 133, 23, 17, '#fbe0be') : ''}
${t === 4 ? path('M93 118L133 126 93 131Z', '#ff8832') + Array.from({ length: 5 }, (_, i) => oval(80 + 10 * i, 147 - (i - 2) ** 2 * 2, 1.4, 1.4, '#222')).join('') : t === 5 ? path('M86 125L100 140 114 125Z', '#ff9b18') : oval(100, 123, t === 3 ? 13 : 8, t === 3 ? 11 : 5, t === 3 ? '#cf3130' : t === 1 ? '#38282c' : '#ff9e95') + path('M100 134q-6 11 -15 3 M100 134q6 11 15 3')}
${path('M57 158Q100 175 143 158L146 176 128 182 143 202 120 205 106 185Q64 185 54 176Z', color)}
<g transform="rotate(-9 100 62)">${[path('M65 73Q62 12 117 35Q139 43 135 74Z', color) + oval(103, 29, 10, 10, '#fff'), path('M62 73V65H77V29H125V65H140V73Z', color), path('M65 73L100 12 133 73Z', color) + oval(100, 16, 8, 8, '#fff'), Array.from({ length: 6 }, (_, i) => oval(100 + 18 * Math.sin(i * 1.047), 55 + 18 * Math.cos(i * 1.047), 12, 12, color)).join('') + oval(100, 55, 12, 12, '#ffdb73'), path('M100 55L68 33 68 76 100 57 132 76 132 33Z', color) + oval(100, 55, 10, 10, color)][hat]}</g></svg>`
}
