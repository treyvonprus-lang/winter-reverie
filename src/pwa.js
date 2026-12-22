// PWA：注册 Service Worker + 安装到桌面引导。仅 http(s) 下生效，file:// 离线单文件版不受影响。
const DISMISS_KEY = 'wrPwaDismissedAt'
const DISMISS_MS = 14 * 24 * 60 * 60 * 1000

export function initPwa() {
  if (!/^https?:$/.test(location.protocol)) return
  const base = location.pathname.replace(/[^/]*$/, '')

  if ('serviceWorker' in navigator) {
    const register = () => navigator.serviceWorker.register(base + 'sw.js', { scope: base }).catch(() => {})
    if (document.readyState === 'complete') register()
    else addEventListener('load', register)
  }

  const standalone =
    matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
  if (standalone) return
  const ua = navigator.userAgent
  if (/MicroMessenger/i.test(ua)) return // 微信内不能安装，不打扰
  const preview = new URLSearchParams(location.search).has('pwa-preview')
  if (!preview && Date.now() - (+localStorage[DISMISS_KEY] || 0) < DISMISS_MS) return

  const isIos = /iPhone|iPad|iPod/i.test(ua)
  const isIosSafari = isIos && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua)
  let deferredPrompt = null

  const style = document.createElement('style')
  style.textContent = `
#wr-pwa{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(148px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;align-items:center;gap:4px;padding:6px 6px 6px 16px;border-radius:999px;background:rgba(7,27,48,.92);border:1px solid rgba(255,221,161,.45);box-shadow:0 10px 34px rgba(0,0,0,.45);color:#fff8e9;font:14px/1.4 'Microsoft YaHei',sans-serif;backdrop-filter:blur(8px);max-width:calc(100vw - 32px)}
#wr-pwa button{color:#ffdda1;background:none;border:0;font:inherit;cursor:pointer;padding:6px 4px;white-space:nowrap}
#wr-pwa .wr-pwa-x{color:#c7e6ff;padding:6px 10px;font-size:16px;line-height:1}
#wr-pwa-tip{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(202px + env(safe-area-inset-bottom,0px));z-index:60;width:min(320px,calc(100vw - 40px));padding:14px 16px;border-radius:16px;background:rgba(7,27,48,.96);border:1px solid rgba(255,221,161,.45);color:#fff8e9;font:14px/1.7 'Microsoft YaHei',sans-serif;box-shadow:0 10px 34px rgba(0,0,0,.45)}
#wr-pwa-tip b{color:#ffdda1}`
  document.head.append(style)

  const bar = document.createElement('div')
  bar.id = 'wr-pwa'
  bar.hidden = true
  bar.innerHTML = `<span style="white-space:nowrap">✦ 冬日奇境</span><button type="button" id="wr-pwa-go">安装到桌面</button><button type="button" class="wr-pwa-x" aria-label="关闭">×</button>`
  document.body.append(bar)

  const tip = document.createElement('div')
  tip.id = 'wr-pwa-tip'
  tip.hidden = true
  tip.innerHTML = `点浏览器底部的<b>分享</b>按钮，再选<b>「添加到主屏幕」</b>，就能像 App 一样全屏打开冬日奇境。`
  document.body.append(tip)

  const dismiss = () => {
    bar.hidden = true
    tip.hidden = true
    try { localStorage[DISMISS_KEY] = Date.now() } catch {}
  }
  bar.querySelector('.wr-pwa-x').onclick = dismiss
  bar.querySelector('#wr-pwa-go').onclick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice.catch(() => ({ outcome: 'dismissed' }))
      deferredPrompt = null
      if (outcome === 'accepted') dismiss()
      else bar.hidden = true
    } else {
      tip.hidden = !tip.hidden
    }
  }

  const show = () => { bar.hidden = false }
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e
    setTimeout(show, 3500)
  })
  addEventListener('appinstalled', dismiss)
  if (isIosSafari || preview) setTimeout(show, preview ? 600 : 3500)
}
