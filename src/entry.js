import './style.css'
import './winter.css'
import { initPwa } from './pwa.js'
import { initI18n, setLang, getLang, translateText } from './i18n.js'
initPwa()
initI18n()
import { createElement, BookOpen, Expand, Settings2, ChevronDown, X, Menu } from 'lucide'
const params = new URLSearchParams(location.search)
if(params.get('scene')==='album'){params.set('scene','book');try{history.replaceState(null,'','?'+params)}catch{}}
const pages = {
  book: '立体童话书',
  ride: '一笔过山车',
  game: '画像事务所',
  globe: '瓶中世界',
  gift: '礼物工坊',
  park: '圣诞游园会',

}
const page = params.has('room')
  ? 'game'
  : Object.hasOwn(pages, params.get('scene'))
    ? params.get('scene')
    : 'book'
const $ = (s) => document.querySelector(s)
const svg = (k) => createElement(k).outerHTML
document.body.dataset.page = page
document.title = translateText(pages[page] + ' · Winter Reverie 冬日奇境')
const short={book:'童话书',ride:'过山车',game:'画像',globe:'瓶中世界',gift:'礼物',park:'游园会'}
const entries = Object.entries(pages)
$('#winter').innerHTML =
  `<div id="mast"><button class="wr-brand" title="敲一敲书脊" aria-label="敲响冬夜钟声">${svg(BookOpen)} Winter Reverie</button>
<div class="wr-links">${entries.map(([k, label]) => `<a aria-label="${label}" data-short="${short[k]}" href="?scene=${k}" ${k === page ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</div>
<div class="wr-tools"><button id="wr-lang" title="切换到中文" aria-label="切换到中文">中文</button><button title="全屏" id="wr-full">${svg(Expand)}</button><button title="设置" id="wr-options">${svg(Settings2)}</button></div>
</div>
<aside id="preferences" hidden><div><b>体验设置</b><button id="wr-x" aria-label="关闭">${svg(X)}</button></div>
<label>画质<select id="quality">${['低', '中', '高', '极致'].map((v, i) => `<option value="${i}">${v}</option>`).join('')}</select></label>
<label>减少动态效果<input type="checkbox" id="motion"></label>
<label>触感反馈<input type="checkbox" id="buzz"></label>
<label>檐下飘雪<input type="checkbox" id="flurry"></label>
<details class="gesture"><summary>怎么操作这个场景</summary><p></p></details>
<small id="save-state" role="status">自动保存 · 画质在下次进入场景时生效</small></aside>`
$('#wr-lang').onclick = () => setLang(getLang() === 'en' ? 'zh' : 'en')
setLang(getLang())
$('#wr-options').onclick = $('#wr-x').onclick = () => ($('#preferences').hidden = !$('#preferences').hidden)
$('#wr-full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('#mast').classList.toggle('small')
  }
}
$('#quality').value =
  localStorage.winterQuality ?? (innerWidth < 800 || navigator.hardwareConcurrency <= 4 ? 1 : 2)
$('#motion').checked =
  localStorage.winterMotion === 'off' ||
  (localStorage.winterMotion == null && matchMedia('(prefers-reduced-motion)').matches)
const prefs=$('#preferences')
const toggle=()=>{$('#wr-options').setAttribute('aria-expanded',String(!prefs.hidden))}
$('#wr-options').onclick=$('#wr-x').onclick=()=>{prefs.hidden=!prefs.hidden;toggle()}
toggle()
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#preferences,#wr-options')){prefs.hidden=true;toggle()}},true)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!prefs.hidden){prefs.hidden=true;toggle();$('#wr-options').focus();e.stopImmediatePropagation()}},true)
$('#quality').onchange=e=>localStorage.winterQuality=e.target.value
$('#motion').onchange=e=>localStorage.winterMotion=e.target.checked?'off':'on'
$('#buzz').checked=localStorage.winterBuzz==='1'
$('#buzz').parentElement.hidden=!navigator.vibrate
$('#buzz').onchange=e=>{localStorage.winterBuzz=+e.target.checked;if(e.target.checked)navigator.vibrate?.(15)}
document.addEventListener('click',e=>{if(localStorage.winterBuzz==='1'&&e.target.closest('button,a'))navigator.vibrate?.(9)},true)
const help={book:'点左右箭头翻页，或按住书页边缘向内拖，再松手。轻点雪人、灯塔和礼物找惊喜。',ride:'在纸上按住起点向前画，松开生成轨道。选择乘坐后可切换视角。',globe:'在空白处拖动旋转，滚轮缩放。进入编辑后点选物件，再按住拖动。',gift:'点礼盒选款，按住包装纸边缘向外拉，露出盒盖后向上拖。',park:'轻点树上的挂饰找惊喜。进入小游戏后，按活动提示轻点或拖动。'}
$('.gesture p').textContent=help[page]||''
addEventListener('scenechange',()=>$('.gesture p').textContent=help[document.body.dataset.page]||'')
const flakes=document.createElement('div')
flakes.className='eaves';flakes.setAttribute('aria-hidden','true')
for(let i=0;i<31;i++){
 const flake=document.createElement('i')
 flake.style.cssText='left:'+((i*37)%100)+'%;animation-duration:'+(7+i%7)+'s;animation-delay:-'+(i*4.81)+'s;--drift:'+(i%2?23:-19)+'px'
 flakes.append(flake)
}
$('#mast').prepend(flakes)
$('#flurry').checked=localStorage.winterFlurry!=='off'
function snow(){flakes.hidden=!$('#flurry').checked||$('#motion').checked;document.body.classList.toggle('still', $('#motion').checked)}
$('#flurry').onchange=e=>{localStorage.winterFlurry=e.target.checked?'on':'off';snow()}
$('#motion').addEventListener('change',snow)
snow()
let knocks=0,then=0
$('.wr-brand').onclick=()=>{
 const t=performance.now()
 knocks=t-then<1600?knocks+1:1;then=t
 const count=knocks
 import('./audio.js').then(({note})=>note([392,493.88,587.33][count-1],1.15,.045))
 if(knocks===3){knocks=0;dispatchEvent(new CustomEvent('solstice',{detail:'屋檐上的星星醒了。'}))}
}
let fade
addEventListener('solstice',e=>{
 const tip=$('#wr-tip');tip.textContent=e.detail;tip.hidden=false
 clearTimeout(fade);fade=setTimeout(()=>tip.hidden=true,3100)
 import('./audio.js').then(({note})=>[659.25,587.33,493.88,392].forEach((f,i)=>setTimeout(()=>note(f,1.4,.036),310+i*295)))
 if($('#motion').checked)return
 const sky=document.createElement('div')
 sky.className='winter-trail';document.body.append(sky)
 for(let j=0;j<33;j++){
  const star=document.createElement('b');sky.append(star)
  star.style.left=(j*3.1)+'%';star.style.top=(10+Math.sin(j/6)*7)+'%'
  star.animate([{opacity:0,transform:'scale(.25)'},{opacity:1,offset:.28},{opacity:0,transform:'translateY(68px) rotate(80deg)'}],{duration:1800,delay:j*44,fill:'both'})
 }
 setTimeout(()=>sky.remove(),3500)
})
const warmed=new Set()
for(const a of document.querySelectorAll('.wr-links a')){
 const dest=new URL(a.href).searchParams.get('scene')
 a.onclick=e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
   if(dest===document.body.dataset.page){e.preventDefault();return}
   if(['globe','gift'].includes(page)&&['globe','gift'].includes(dest)&&!document.querySelector('#load')){
     e.preventDefault()
     dispatchEvent(new CustomEvent('workshop',{detail:dest}))
   }
 }
 const warm=()=>{
  if(warmed.has(dest)||navigator.connection?.saveData||location.protocol==='file:')return
  warmed.add(dest)
  for(const url of window.snowAssets?.[dest]||[]){
   const hint=document.createElement('link');hint.rel='prefetch';hint.href=url;document.head.append(hint)
  }
  if(dest==='park')fetch('./classic.html',{priority:'low'}).catch(()=>{})
 }
 let timer
 a.onpointerenter=()=>timer=setTimeout(warm,65)
 a.onpointerleave=()=>clearTimeout(timer)
 a.onpointerdown=warm
}
$('.wr-links a[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
const load = $('#load')
function progress(label, n) {
  load.querySelector('span').textContent = label
  load.querySelector('progress').value = n
}
async function start() {
  progress('准备画面', 1)
  if (page === 'book') {
    const { mount } = await import('./folio/book.js')
    progress('点亮冬夜', 2)
    await mount(progress)
  } else if (page === 'ride') {
    const { mount } = await import('./rail/ride.js')
    progress('装订绘图本', 2)
    await mount(progress)
  } else if (page === 'park') {
    const frame = document.createElement('iframe')
    frame.className = 'fair'
    frame.title = '原版互动圣诞树和圣诞游园会'
    await new Promise((ok) => {
      frame.onload = ok
      if (window.winterClassic)
        frame.srcdoc = window.winterClassic
      else frame.src = './classic.html'
      $('#space').replaceChildren(frame)
    })
  } else if (page === 'game') {
    const legacy = !window.winterStatic && (params.has('classic') || (params.has('room') && !params.has('scene')))
    if (!legacy) {
      document.title = '童年嫌疑人 · 画像事务所'
      $('#winter').hidden = true
      document.body.dataset.office = 'open'
    }
    const { mount } = legacy ? await import('./game.tsx') : await import('./detective/App.tsx')
    progress('翻开案卷', 2)
    $('#space').innerHTML = legacy
      ? '<section class="agency-page"><h1>画像事务所</h1><div id="game"></div></section>'
      : '<div id="game"></div>'
    mount(
      $('#game'),
      () => {
        let b = JSON.parse(localStorage.noelBook || '{"tasks":[],"owned":{},"likes":[],"tickets":2}')
        if (!b.tasks.includes('case')) {
          b.tasks.push('case')
          b.tickets++
          localStorage.noelBook = JSON.stringify(b)
        }
      },
      params.get('room') || '',
    )
  } else {
    const { showPage } = await import('./main.js')
    showPage(page)
  }
  progress('准备就绪', 4)
  load.remove()
}
import {installMusic} from './score.js'
if(page!=='game')installMusic(page)
start().catch((e) => {
  console.error(e)
  load.innerHTML =
    '<span>当前场景加载失败。请用 Chrome 或 Edge 打开并开启硬件加速。</span><button class="wr-btn" onclick="location.reload()">重新加载</button><a style="color:inherit" href="?scene=park">打开原版圣诞游园会</a>'
})
