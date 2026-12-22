// Winter Reverie bilingual layer: zh source strings -> English dictionary.
// Translates DOM text nodes + common attributes at runtime, watches mutations
// (React scenes, dynamic hints) and reaches into the same-origin park iframe.
// Canvas/WebGL-rendered text is not DOM and stays as drawn.
import DICT from './i18n-dict.json'

const CJK = /[㐀-鿿]/
const ATTRS = ['title', 'aria-label', 'placeholder', 'alt', 'data-short']
let lang = 'en'
try { lang = localStorage.winterLang === 'zh' ? 'zh' : 'en' } catch {}
const originals = new WeakMap() // text node -> zh
const attrOriginals = new WeakMap() // element -> {attr: zh}
const docs = new Set()

const subKeys = Object.keys(DICT)
  .filter((k) => k.length >= 2 && CJK.test(k) && DICT[k] && DICT[k] !== k)
  .sort((a, b) => b.length - a.length)
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const subRe = new RegExp(subKeys.map(esc).join('|'), 'g')

export function translateText(t) {
  if (!CJK.test(t)) return t
  const lead = t.match(/^\s*/)[0]
  const trail = t.match(/\s*$/)[0]
  const core = t.trim()
  if (DICT[core]) return lead + DICT[core] + trail
  return t.replace(subRe, (m) => DICT[m] || m)
}

function applyText(node) {
  if (node.parentElement?.id === 'wr-lang') return
  if (!originals.has(node)) {
    if (!CJK.test(node.nodeValue || '')) return
    originals.set(node, node.nodeValue)
  }
  const zh = originals.get(node)
  const want = lang === 'en' ? translateText(zh) : zh
  if (node.nodeValue !== want) node.nodeValue = want
}

function applyAttrs(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a)
    if (v == null) continue
    let store = attrOriginals.get(el)
    if (!store?.[a]) {
      if (!CJK.test(v)) continue
      store = store || {}
      store[a] = v
      attrOriginals.set(el, store)
    }
    const SHORT = { 童话书: 'Book', 过山车: 'Ride', 画像: 'Sketch', 瓶中世界: 'Globe', 礼物: 'Gifts', 游园会: 'Fair' }
    const want = lang === 'en'
      ? (a === 'data-short' && SHORT[store[a]]) || translateText(store[a])
      : store[a]
    if (v !== want) el.setAttribute(a, want)
  }
}

function walk(root) {
  if (!root) return
  const doc = root.ownerDocument || root
  const walker = doc.createTreeWalker(root, 4 /* SHOW_TEXT */, {
    acceptNode: (n) =>
      /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentElement?.tagName || '') ||
      n.parentElement?.id === 'wr-lang' ? 2 : 1,
  })
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  nodes.forEach(applyText)
  if (root.querySelectorAll) root.querySelectorAll('*').forEach(applyAttrs)
  if (root.nodeType === 1) applyAttrs(root)
}

function watch(doc) {
  if (!doc?.body || docs.has(doc)) return
  docs.add(doc)
  let queued = false
  const obs = new MutationObserver((muts) => {
    if (lang !== 'en' || queued) return
    queued = true
    requestAnimationFrame(() => {
      queued = false
      for (const m of muts) {
        if (m.type === 'characterData') {
          // app wrote new zh text into a node we may have translated
          if (CJK.test(m.target.nodeValue || '')) originals.set(m.target, m.target.nodeValue)
          applyText(m.target)
        }
        m.addedNodes?.forEach((n) => {
          if (n.nodeType === 3) applyText(n)
          else if (n.nodeType === 1) {
            walk(n)
            if (n.tagName === 'IFRAME') hookFrame(n)
          }
        })
      }
    })
  })
  obs.observe(doc.body, { childList: true, subtree: true, characterData: true })
  doc.querySelectorAll('iframe').forEach(hookFrame)
}

function hookFrame(frame) {
  const go = () => {
    try {
      const d = frame.contentDocument
      if (!d?.body) return
      if (lang === 'en') walk(d.body)
      watch(d)
    } catch {}
  }
  frame.addEventListener('load', go)
  go()
}

export function getLang() { return lang }

export function setLang(next) {
  lang = next === 'zh' ? 'zh' : 'en'
  try { localStorage.winterLang = lang } catch {}
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN'
  for (const doc of docs) walk(doc.body)
  const btn = document.querySelector('#wr-lang')
  if (btn) {
    btn.textContent = lang === 'en' ? '中文' : 'EN'
    btn.title = lang === 'en' ? '切换到中文' : 'Switch to English'
    btn.setAttribute('aria-label', btn.title)
  }
  dispatchEvent(new CustomEvent('winterlang', { detail: lang }))
}

export function initI18n() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN'
  watch(document)
  if (lang === 'en') walk(document.body)
  // scenes mount async; a few sweeps catch late DOM without polling forever
  let sweeps = 0
  const timer = setInterval(() => {
    if (lang === 'en') for (const doc of docs) walk(doc.body)
    if (++sweeps >= 12) clearInterval(timer)
  }, 700)
}
