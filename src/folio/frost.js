import { button as B, tip } from '../studio.js'
// 每次开启都在本地构造新的水雾层。只读取瞬时频谱，不录音、不保存。
export function frost(hud, source) {
  const frame = document.createElement('div')
  frame.className = 'mist-view'
  frame.innerHTML = `<canvas aria-label="用手指擦出图案"></canvas><div><span>沿玻璃擦出一条透明的线</span>${B('steam', 'Wind', '哈气')}${B('mic', 'Volume2', '开启麦克风')}${B('download', 'Camera', '', '保存窗画')}${B('close', 'X', '', '关窗')}</div>`
  hud.append(frame)
  const canvas = frame.querySelector('canvas'),
    ctx = canvas.getContext('2d', { willReadFrequently: true }),
    drops = []
  let prev = null,
    last = 0,
    raf = 0,
    live = true,
    stream,
    ac,
    analyser,
    level,
    toggle = false
  let W, H
  function resize() {
    const scale = Math.min(1.6, devicePixelRatio)
    W = canvas.width = canvas.clientWidth * scale
    H = canvas.height = canvas.clientHeight * scale
    drops.length = 0
    steam(0.75)
  }
  function steam(amount) {
    ctx.fillStyle = 'rgba(212,233,238,' + amount + ')'
    ctx.fillRect(0, 0, W, H)
    for (let i = 0; i < amount * 380; i++) {
      const x = Math.random() * W,
        y = Math.random() * H,
        r = ((1 + Math.random() ** 4 * 7) * Math.min(W, H)) / 920
      const fill = ctx.createRadialGradient(x - r * 0.25, y - r * 0.45, 0, x, y, r)
      fill.addColorStop(0, '#ffffffa6')
      fill.addColorStop(0.52, '#7a9cab5e')
      fill.addColorStop(1, '#fcfefff1')
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
      if (r > 3 && drops.length < 50) drops.push({ x, y, r, v: 0 })
    }
  }
  function rub(a, b, width, alpha = 1) {
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.globalAlpha = alpha
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(...a)
    ctx.lineTo(...b)
    ctx.stroke()
    ctx.restore()
  }
  function swipe(e) {
    const rect = canvas.getBoundingClientRect(),
      next = [((e.clientX - rect.left) * W) / rect.width, ((e.clientY - rect.top) * H) / rect.height]
    rub(prev || next, next, Math.max(15, Math.min(W, H) * 0.039))
    prev = next
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    swipe(e)
  }
  canvas.onpointermove = (e) => {
    if (prev && canvas.hasPointerCapture(e.pointerId)) swipe(e)
  }
  canvas.onpointercancel = canvas.onpointerup = () => (prev = null)
  const mic = frame.querySelector('[data-do=mic]')
  function stop() {
    toggle = false
    stream?.getTracks().forEach((a) => a.stop())
    ac?.close().catch(() => {})
    ac = stream = analyser = null
    mic.innerHTML = '开启麦克风'
  }
  async function listen() {
    if (toggle) return stop()
    toggle = true
    mic.textContent = '取消启用'
    try {
      const input = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!live || !toggle) {
        input.getTracks().forEach((a) => a.stop())
        return
      }
      stream = input
      ac = new AudioContext()
      analyser = ac.createAnalyser()
      analyser.fftSize = 512
      level = new Uint8Array(analyser.frequencyBinCount)
      ac.createMediaStreamSource(input).connect(analyser)
      mic.textContent = '关闭麦克风'
      tip('轻吹麦克风可以增添雾气，其他声音也可能触发。')
    } catch {
      stop()
      tip('麦克风不可用，可点「哈气」添雾。')
    }
  }
  function close() {
    live = false
    stop()
    cancelAnimationFrame(raf)
    frame.remove()
    removeEventListener('resize', resize)
    removeEventListener('pagehide', close)
  }
  frame.onclick = (e) => {
    e.stopPropagation()
    const id = e.target.closest('button')?.dataset.do
    if (id === 'steam') steam(0.49)
    if (id === 'mic') listen()
    if (id === 'close') close()
    if (id === 'download') {
      let combined = document.createElement('canvas')
      combined.width = W
      combined.height = H
      let c = combined.getContext('2d')
      c.drawImage(source, 0, 0, W, H)
      c.drawImage(canvas, 0, 0)
      const a = document.createElement('a')
      a.href = combined.toDataURL()
      a.download = '冬夜窗画.png'
      a.click()
    }
  }
  function tick(now) {
    raf = requestAnimationFrame(tick)
    if (now - last < 70) return
    last = now
    if (analyser) {
      analyser.getByteFrequencyData(level)
      const high = level.slice(18, 120).reduce((a, b) => a + b, 0) / 102
      if (high > 22) steam(Math.min(0.067, high * 0.0006))
    }
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = 'rgba(0,0,0,.0025)'
    ctx.fillRect(0, 0, W, H)
    ctx.restore()
    for (const d of drops) {
      d.v = Math.min(d.v + 0.016 * d.r, 1.24)
      rub([d.x, d.y], [d.x, (d.y += d.v)], d.r * 0.74, 0.19)
    }
  }
  resize()
  addEventListener('resize', resize)
  addEventListener('pagehide', close)
  raf = requestAnimationFrame(tick)
  return close
}
