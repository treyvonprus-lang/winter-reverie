import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
// 两手各自保留捏合状态，进、出阈值分离，降低手指抖动引起的误触。
export async function hands(down, move, up, stop) {
  const vision = await FilesetResolver.forVisionTasks('./wasm')
  const model = await HandLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: './hand.task' },
    numHands: 2,
    runningMode: 'VIDEO',
    minTrackingConfidence: 0.65,
  })
  let video = document.createElement('video')
  video.playsInline = true
  video.muted = true
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
    await video.play()
  } catch (e) {
    model.close()
    throw e
  }
  let nodes = [0, 1].map((i) => {
    let el = document.createElement('div')
    document.body.append(el)
    el.style.cssText =
      'position:fixed;z-index:30;border:3px solid #ffdf91;width:27px;height:27px;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%)'
    return { el, pointerId: 800 + i, held: false, count: 0 }
  })
  let quit = document.createElement('button')
  quit.className = 'primary'
  quit.textContent = '关闭手势'
  quit.style.cssText = 'position:fixed;bottom:6px;right:7px;z-index:40'
  quit.onclick = stop
  document.body.append(quit)
  let last = 0,
    loop = setInterval(() => {
      if (video.currentTime === last) return
      last = video.currentTime
      let data = model.detectForVideo(video, performance.now()),
        seen = new Set()
      data.landmarks.forEach((p, i) => {
        let id = data.handedness[i][0].index
        if (seen.has(id)) id = 1 - id
        seen.add(id)
        let a = nodes[id],
          d = (i, j) => Math.hypot(p[i].x - p[j].x, p[i].y - p[j].y),
          ratio = d(4, 8) / d(0, 9)
        let x = (1 - p[8].x) * innerWidth,
          y = p[8].y * innerHeight
        a.clientX = a.clientX == null ? x : a.clientX * 0.58 + x * 0.42
        a.clientY = a.clientY == null ? y : a.clientY * 0.58 + y * 0.42
        Object.assign(a.el.style, {
          left: a.clientX + 'px',
          top: a.clientY + 'px',
          display: 'block',
          background: a.held ? '#ffc25caa' : 'transparent',
        })
        let e = { clientX: a.clientX, clientY: a.clientY, pointerId: a.pointerId }
        if (!a.held && ratio < 0.32) {
          if (++a.count >= 3) {
            a.held = true
            down(e)
          }
        } else a.count = 0
        if (a.held && ratio > 0.57) {
          a.held = false
          up(e)
        } else if (a.held) move(e)
      })
      nodes.forEach((a, i) => {
        if (!seen.has(i)) {
          a.el.style.display = 'none'
          if (a.held) up(a)
          a.held = false
          a.count = 0
        }
      })
    }, 55)
  return () => {
    clearInterval(loop)
    nodes.forEach((a) => {
      if (a.held) up(a)
      a.el.remove()
    })
    video.srcObject.getTracks().forEach((t) => t.stop())
    model.close()
    quit.remove()
  }
}
