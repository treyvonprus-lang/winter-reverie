// 主旋律、过门和低音按拍调度。切换场景用同一总线收尾。
const pieces=[
 ['雪夜钢琴',410,'1358532523568653','5323512053653210','1465'],
 ['松林小调',510,'1568056423135020','3267210235152010','1524'],
 ['跳跃木琴',236,'3125356853213500','3586853243453100','1451'],
 ['黄昏八音盒',392,'5317632515123605','8586530032352100','1545'],
 ['薄荷雪',470,'8542313502356520','6185563223253100','4151'],
 ['飞车进行曲',244,'1357268413153568','6853253287653210','1354'],
 ['海蓝摇篮曲',576,'8615352361235320','5358653213102010','6241'],
 ['圣诞铃音',320,'5163531215368553','3550653035562100','1451'],
 ['冬青圆舞曲',340,'1353512464205135','8635352315123100','1251'],
 ['珊瑚风铃',446,'8532635215613200','5120365018532630','5124'],
 ['午夜天文台',395,'1063027503080650','8305106283051020','6215'],
 ['旋转木马',255,'1135356111263568','8653565232315300','1541'],
 ['糖霜饼干',289,'3513568305221360','1356358653512100','4165'],
 ['城堡清晨',332,'1568531253061350','3656865315235100','1451'],
 ['初雪慢板',542,'8035260310853260','6512305120356210','6145'],
 ['玻璃花房',364,'1526385286352130','2536846531202320','1425'],
 ['小鹿踏雪',226,'3130535065613580','8513653023563210','1545'],
 ['深海微光',620,'5020806030502010','6080503020135020','6251'],
 ['暖炉夜话',480,'3503120560352100','6305365080635100','4151'],
 ['纸船旅行',310,'1235053656810350','8565302163523100','1625'],
 ['流星雨',402,'8060503080602050','9030805060532010','6541'],
 ['姜糖舞会',268,'1513515035368530','8685365053212310','1465'],
 ['北方来信',525,'5230153060583050','8530653020153010','1564'],
 ['晨光列车',282,'1253125368356305','3568356806530210','1245'],
 ['雪落礼拜堂',665,'5030806003502010','8030650302051000','1645'],
 ['壁炉边的信',612,'1030502030056000','5030210305063000','1465'],
 ['远岸灯塔',720,'6030502080503000','8030605010302000','6415'],
 ['松枝上的铃',556,'3050803050603000','5030608050201000','1451']
]
const tones=[0,261.63,293.66,329.63,392,440,523.25,587.33,659.25,783.99]
export function installMusic(page){
 const panel=document.querySelector('#preferences')
 const label=document.createElement('label')
 label.innerHTML='背景乐<select aria-label="背景乐">'+['关闭','随场景',...pieces.map(p=>p[0])].map((k,i)=>'<option value="'+i+'">'+k+'</option>').join('')+'</select>'
 panel.children[0].after(label)
 const select=label.querySelector('select')
 select.value=localStorage.winterSong??'1'
const controls=document.createElement('section')
 controls.innerHTML='<div class="transport"><button aria-label="上一首">上一首</button><button>播放</button><button aria-label="下一首">下一首</button></div>'
 label.after(controls)
 const [prev,play,skip]=controls.querySelectorAll('button')
 for(const [key,name,initial] of [['winterVolume','总音量',72],['winterBgm','背景音乐',75],['winterFx','操作音效',85]]){
   const row=document.createElement('label')
   row.innerHTML=name+'<input aria-label="'+name+'" type="range" min="0" max="100"><output></output>'
   controls.append(row)
   const slider=row.querySelector('input'),out=row.querySelector('output')
   slider.value=localStorage[key]==null?initial:Math.round(localStorage[key]*100)
   out.textContent=slider.value+'%'
   slider.oninput=()=>{localStorage[key]=slider.value/100;out.textContent=slider.value+'%';dispatchEvent(new Event('volumechange'))}
 }
 const sync=()=>play.textContent=+select.value?'暂停':'播放'
 sync()
 const pick=i=>{select.value=String(i);select.onchange()}
 play.onclick=()=>pick(+select.value?0:Number(localStorage.lastSong||1))
 prev.onclick=()=>pick(+select.value<=2?pieces.length+1:+select.value-1)
 skip.onclick=()=>pick(+select.value<2||+select.value===pieces.length+1?2:+select.value+1)
 const tempo=document.createElement('label')
 tempo.innerHTML='演奏方式<select><option value="soft">轻柔慢奏</option><option value="normal">原速</option><option value="air">仅和声</option></select>'
 controls.after(tempo)
 const style=tempo.querySelector('select')
 style.value=localStorage.winterStyle||'soft'
 style.onchange=()=>{localStorage.winterStyle=style.value;change()}
 let ctx,bus,voice,muted=false,n=0,next=0,chapter=0,route=0
 const level=()=>muted||document.hidden||!+select.value?0:Number(localStorage.winterVolume??.72)*Number(localStorage.winterBgm??.75)
 function volume(){
   if(!ctx)return
   bus.gain.setTargetAtTime(level(),ctx.currentTime,.16)
 }
 function start(){
   if(!+select.value)return
   if(!ctx){
     ctx=new AudioContext()
     bus=ctx.createGain();bus.gain.value=0
     const filter=ctx.createBiquadFilter(),echo=ctx.createDelay(),tail=ctx.createGain()
     filter.frequency.value=page==='globe'?1100:1900;filter.Q.value=.15
     echo.delayTime.value=.326;tail.gain.value=.15
     bus.connect(filter).connect(ctx.destination)
     filter.connect(echo).connect(tail).connect(ctx.destination)
     voice=ctx.createGain();voice.connect(bus);volume()
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
 }
 function change(){
   n=0;next=0
   if(!ctx)return
   const old=voice
   old.gain.setTargetAtTime(0,ctx.currentTime,.09)
   setTimeout(()=>old.disconnect(),760)
   voice=ctx.createGain();voice.gain.value=0;voice.connect(bus)
   voice.gain.setTargetAtTime(1,ctx.currentTime,.21);volume()
 }
 select.onchange=()=>{localStorage.winterSong=select.value;if(+select.value)localStorage.lastSong=select.value;sync();start();change()}
 for(const evt of ['keydown','pointerdown'])addEventListener(evt,start)
 addEventListener('volumechange',volume)
 document.addEventListener('visibilitychange',volume)
 addEventListener('scenechange',()=>{if(page!==document.body.dataset.page){page=document.body.dataset.page;change()}})
 addEventListener('scorepause',e=>{muted=e.detail;chapter=e.chapter||0;change()})
 addEventListener('soundscape',e=>{route=e.detail;change()})
 addEventListener('message',e=>{
   if(e.source!==document.querySelector('.fair')?.contentWindow)return
   if(typeof e.data?.winterMusic==='boolean'){muted=e.data.winterMusic;volume()}
   if(e.data?.winterTouch)start()
 })
 function note(hz,t,d,gain,attack=.055){
   const source=ctx.createOscillator(),g=ctx.createGain()
   source.type='sine';source.frequency.value=hz
   g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(gain,t+attack)
   g.gain.exponentialRampToValueAtTime(.00001,t+d)
   source.connect(g);g.connect(voice);source.start(t);source.stop(t+d+.03)
 }
 setInterval(()=>{
   if(!ctx||ctx.state!=='running'||!level())return
   const idx=select.value==='1'?({book:[24,25,14,27,26,3,25][chapter],globe:26,park:27,ride:[14,25,26,18,24,27][route],gift:25}[page]??1):+select.value-2
   const [,ms,lead,bridge,bass]=pieces[idx]||pieces[0]
   if(next<ctx.currentTime)next=ctx.currentTime+.01
   while(next<ctx.currentTime+.1){
     const beat=n++%64,bar=beat>>4,step=beat%16
     const d=style.value==='normal'?ms/1000:Math.max(.49,ms*.0011)
     const pitch=Number((bar>=2?bridge:lead)[step])
     const low=tones[+bass[Math.floor(beat/4)%4]]*.5
     if(beat%4===0){
       note(low,next,d*7,.031,.34)
       note(low*1.5,next+.08,d*6,.016,.39)
       if(bar%2===1)note(low*2,next+.17,d*5,.008,.28)
     }
     if(pitch&&style.value!=='air'&&(style.value==='normal'||ms>530||step%2===0)){
       const hz=tones[pitch]*(page==='globe'?.5:1)
       const dyn=.028*(.79+.21*Math.cos(beat*.37))
       note(hz,next,d*3.7,dyn,.045)
       note(hz*2.002,next,d*1.97,dyn*.13,.025)
       if(beat%16===0)note(hz*3.01,next+.07,d*2.6,.0024)
     }
     next+=d
   }
 },44)
}
