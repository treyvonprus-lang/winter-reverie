import './ride.css'
import * as T from 'three'
import {stage,clamp,reduce,clean,button as B,tip,escapeHtml,download,PI,V,$,lerp} from '../studio.js'
import {desk} from './desk.js'
import {notebook} from './notebook.js'
import {tracks,body} from './steel.js'
import {world,titles} from './worlds.js'
import {finish,validate,example,randomPath,advance,route} from './path.js'
import {note,rustle} from '../audio.js'
const cameras=['前排视角','跟车视角','自由环绕','高空俯瞰','电影运镜','双人座位']
const smooth=t=>t*t*(3-2*t),v3=(x,y,z)=>new V(x,y,z)
function audioBus(){
 let ctx,wind,rumble,master,filter,amb,sceneIndex=0,active=false
 function volume(){if(master)master.gain.setTargetAtTime((document.hidden?0:1)*Number(localStorage.winterVolume??.72)*Number(localStorage.winterFx??.85),ctx.currentTime,.03)}
 function begin(){
 if(ctx){ctx.resume();return}
 ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);volume()
 let data=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 let a=data.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 function voice(f,mode){
 let src=ctx.createBufferSource(),node=ctx.createBiquadFilter(),gain=ctx.createGain()
 src.buffer=data;src.loop=true;node.type=mode;node.frequency.value=f;src.connect(node).connect(gain).connect(master);gain.gain.value=0;src.start();return [gain,node]}
 ;[wind,filter]=voice(330,'lowpass');[rumble]=voice(116,'bandpass');[amb]=voice(491,'lowpass')
 }
 addEventListener('volumechange',volume);document.addEventListener('visibilitychange',volume)
 return {begin,volume,mix(v,d,idx){if(!ctx)return;let n=ctx.currentTime
 filter.frequency.setTargetAtTime(250+Math.min(900,v*39),n,.15);wind.gain.setTargetAtTime(Math.min(.09,v*.005),n,.27);rumble.gain.setTargetAtTime(Math.min(.14,v*.009)*(1+.27*Math.sin(d*16)),n,.13)
 amb.gain.setTargetAtTime(v?[.012,.026,.048,.03,.02,.035][idx]:0,n,.15)
 },dispose(){ctx?.close()}}
}
function drawMini(canvas,r,s){
 if(!canvas)return
 let ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 ctx.clearRect(0,0,w,h)
 ctx.strokeStyle='#9fbcc866';ctx.lineWidth=1;ctx.beginPath()
 for(let i=0;i<w;i+=21){ctx.moveTo(i,0);ctx.lineTo(i,h);ctx.moveTo(0,i);ctx.lineTo(w,i)}ctx.stroke()
 const xy=p=>[w*.5+p.x*(w-24)/30,h-8-(p.y-.54)*(h-16)/13]
 for(let pass=0;pass<2;pass++){
 ctx.strokeStyle=pass?'#b43829':'#18505b';ctx.lineWidth=pass?6:4
 ctx.beginPath();for(let j=0;j<=r.n*(pass?s:1);j+=2)ctx.lineTo(...xy(r.frames[j].p))
 ctx.stroke()}
 let [x,y]=xy(r.at(s).p);ctx.beginPath();ctx.arc(x,y,10,0,2*PI);ctx.fillStyle='#df3722';ctx.fill();ctx.strokeStyle='#fff8e6';ctx.lineWidth=3;ctx.stroke()
}
export async function mount(progress){
 const runtime=stage(),{scene,cam,canvas,hit,play,renderer}=runtime,book=notebook(),car=body(),audio=audioBus()
 let keys=example(),worldId=0,label='我的过山车',seed=null
 try{seed=JSON.parse(localStorage.railDraft||'null')}catch{}
 if(seed&&validate(seed.points)){keys=seed.points;worldId=titles[seed.scene]?seed.scene:0;label=seed.name}
 let fileKey=new URLSearchParams(location.search).get('line')
 if(fileKey)try{
 let data=JSON.parse(decodeURIComponent(escape(atob(fileKey))))
 if(validate(data.points)){keys=data.points;worldId=titles[data.scene]?data.scene:0;label=String(data.name||'收到的轨道')}
 }catch{tip('无法解析分享链接')}
 let r=route(keys),env=desk(runtime,true),mesh,mode='draw',tool='draw',selected=-1,grab=null,history=[],future=[],stroke=[],elapsed=0,train={s:0,v:5},camera=0,speed=1,comfort=reduce(),orbit={a:.12,h:.37,d:42},lastPaper,open=false,changing=false,tipText='',sceneryTime=0
 const controls=$('#controls')
 const data=()=>({version:1,name:label,scene:worldId,points:keys})
 const save=()=>localStorage.railDraft=JSON.stringify(data())
 const snapshot=()=>{history.push(structuredClone(keys));if(history.length>45)history.shift();future=[]}
 function paper(){book.draw(keys,r,tool==='edit'?Math.max(0,selected):-1)}
 function refresh(){r=route(keys);paper();save();display()}
 function undo(a,b){if(!a.length)return tip('没有更多修改');b.push(keys);keys=a.pop();selected=-1;refresh()}
 dispatchEvent(new CustomEvent('soundscape',{detail:worldId}));scene.add(book.root,car);car.visible=false;paper()
 function build(){
 if(mesh)clean(mesh.root)
 mesh=tracks(r,worldId===2?-1.4:0);scene.add(mesh.root)
 }
 function changeScene(index){
 worldId=index;save();dispatchEvent(new CustomEvent('soundscape',{detail:index}))
 if(mode!=='draw'){
 clean(env.root);env=world(runtime,index,r)
 if(mesh)build()
 }
 }
 function returnToDraw(){
 if(mode!=='draw'){clean(env.root);env=desk(runtime,true);if(mesh){clean(mesh.root);mesh=null}}
 mode='draw';car.visible=false;book.root.visible=true;selected=-1;tool='draw';train.s=0;open=false
 paper();display()
 }
 function ride(viewOnly=false){
 if(mode==='draw'){
 build();mesh.grow(0);lastPaper={p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov}
 mode='build';elapsed=0;changing=viewOnly;open=false
 if(!reduce())note(491,.52)
 }else mode=viewOnly?'preview':'ride'
 if(!viewOnly){camera=0;audio.begin()}
 train={s:0,v:4.8};orbit={a:.09,h:.39,d:43};display()
 }
 function finishBuild(){
 mode=changing?'preview':'ride'
 if(changing)camera=2
 book.root.visible=false;clean(env.root);env=world(runtime,worldId,r);mesh.grow(1)
 mesh.root.position.set(0,0,0);mesh.root.rotation.set(0,0,0);mesh.root.scale.set(1,1,1)
 car.visible=true;display()
 }
 function files(){
 let files=JSON.parse(localStorage.railShelf||'[]')
 return `<div class="rail-file"><div class="row between"><b>轨道手册</b>${B('files','X','','关闭')}</div><input id="line-name" maxlength="24" value="${escapeHtml(label)}"><div class="row">${B('store','Save','保存')+(location.protocol==='file:'?'':B('share','Share2','复制链接'))}</div>
 <div class="row">${B('download','Download','导出')}<label class="wr-btn">导入路线<input hidden type="file" id="rail-import" accept=".json"></label></div>
 ${files.length?'<small>点名称载入 · 同名保存会覆盖</small>':''}${files.map((v,j)=>B('file'+j,'FolderOpen',escapeHtml(v.name),'打开轨道')).join('')}</div>`
 }
 const active=(id,on)=>controls.querySelector('[data-do="'+id+'"]')?.setAttribute('aria-pressed',String(on))
 function display(){
 let drawing=mode==='draw',build=mode==='build',showMap=['ride','paused','done'].includes(mode)
 let scenes=`<div class="rail-scenes">${titles.map((a,i)=>B('scene'+i,['Sun','Cloud','Fish','Star','Moon','BookOpen'][i],a)).join('')}</div>`
 let head=`<div class="rail-nav">${B('files','FolderOpen','轨道手册')+B('snap','Camera','','照片')}</div>`
 let bar=drawing?
 B('draw','Pencil','画线')+B('edit','MousePointer2','调节点')+'<i class="split"></i>'+B('undo','Undo2','','撤销')+B('redo','Redo2','','重做')+B('clear','RotateCcw','','重新绘制')+B('random','Shuffle','随机')+'<i class="split"></i>'+B('preview','Orbit','预览')+B('ride','Play','乘坐','乘坐','cta'):
 build?B('skip','ChevronRight','跳过生成'):
 B('back','ArrowLeft','改轨道')+`<select class="rail-select" id="angle" aria-label="乘坐视角">${cameras.map((a,i)=>`<option value="${i}" ${camera===i?'selected':''}>${a}</option>`).join('')}</select>`+
 B('comfort','Eye',comfort?'舒适':'刺激','切换舒适和刺激模式')+
 (mode==='preview'?B('ride','Play','乘坐','乘坐','cta'):B('speed',null,speed+'×')+B('ride','RotateCcw','','重新乘坐')+(mode==='done'?B('preview','Orbit','看全景'):B('pause',mode==='ride'?'Pause':'Play',mode==='ride'?'暂停':'继续','','accent')))
 let text=drawing?(tool==='edit'?'拖动圆点调整路线，或点选后修改高度、坡度与纵深':'从绿旗出发，画出起伏或回环。松手自动接到终点。'):mode==='preview'?'拖动环绕 · 滚轮或双指缩放 · 试试切换场景':mode==='done'?'已到站 · '+r.length.toFixed(1)+' 米':build?'正在把笔迹铺成钢轨…':''
 let meter=`<div class="rail-meter"><canvas width="420" height="156" id="map"></canvas><div><span id="percent">0%</span><span id="velocity"></span></div><select id="lineScene" aria-label="切换世界" class="rail-select">${titles.map((s,i)=>`<option value="${i}" ${i===worldId?'selected':''}>${s}</option>`).join('')}</select></div>`
 let edit=''
 if(drawing&&selected>0&&tool==='edit'){
 let a=keys[selected]
 const range=(k,t,min,max,val)=>`<label>${t}<input id="${k}" type="range" min="${min}" max="${max}" step=".01" value="${val}"></label>`
 edit=`<div class="rail-edit">${range('height','高度',.01,.99,a[1])+range('depth','纵深',-1,1,a[2])+range('slope','坡度',-1,1,0)+B('remove','Trash2','移除节点')}</div>`}
 controls.innerHTML=(showMap?meter:scenes)+head+(text&&!edit?`<div class="rail-hint">${text}</div>`:'')+`<div class="rail-bar">${bar}</div>`+edit+(open?files():'')
 active('scene'+worldId,true);active(tool,true)
 const chosen=controls.querySelector('[data-do=scene'+worldId+']')
 if(chosen)chosen.parentElement.scrollLeft=chosen.offsetLeft-(chosen.parentElement.clientWidth-chosen.clientWidth)/2
 for(let [id,list] of [['undo',history],['redo',future]])if(drawing)$('[data-do='+id+']').disabled=!list.length
 if($('#angle'))$('#angle').onchange=e=>{camera=+e.target.value;if(camera===2)orbit.d=38}
 if($('#lineScene'))$('#lineScene').onchange=e=>{changeScene(+e.target.value);display()}
 if(edit){
 let base=null
 for(let k of ['height','slope','depth']){
 let el=$('#'+k)
 el.oninput=()=>{if(!base){snapshot();base=structuredClone(keys)}
 if(k==='slope'){for(let i of [-1,1])if(selected+i>0&&selected+i<keys.length-1)keys[selected+i][1]=clamp(base[selected+i][1]+i*.34*el.value,.03,.97)}
 else keys[selected][k==='height'?1:2]=+el.value
 r=route(keys);paper()}
 el.onchange=()=>{base=null;refresh()}}
 }
 if(open){
 $('#line-name').oninput=e=>{label=e.target.value;save()}
 $('#rail-import').onchange=async e=>{try{const file=e.target.files[0];if(file.size>100000)throw 1;restore(JSON.parse(await file.text()))}catch{tip('未能读取这条轨道')}}}
 }
 function restore(d){if(!validate(d?.points))return tip('这条轨道数据不完整');snapshot();keys=d.points;label=String(d.name||'我的过山车');worldId=titles[d.scene]?d.scene:0;returnToDraw();refresh()}
 async function action(id){
 if(id.startsWith('scene')){if(mode==='build'){worldId=+id.slice(5);save();dispatchEvent(new CustomEvent('soundscape',{detail:worldId}));display();return}changeScene(+id.slice(5));display();if(mode==='draw')ride(true);return}
 switch(id){
 case 'snap':{let hidden=controls.hidden;controls.hidden=true;canvas.toBlob(b=>{if(b)download(b,'一笔过山车.png');controls.hidden=hidden});return}
 
 case 'files':open=!open;break
 case 'download':download(new Blob([JSON.stringify(data())]),'过山车.json');return
 case 'store':{label=label.trim()||'新轨道';let shelf=JSON.parse(localStorage.railShelf||'[]').filter(x=>x.name!==label);shelf.unshift(data());localStorage.railShelf=JSON.stringify(shelf);save();tip('已保存到轨道手册');break}
 case 'share':{if(location.protocol==='file:'){tip('单机版已导出可分享的轨道文件');return action('download')}let u=new URL(location.origin);u.searchParams.set('scene','ride');u.searchParams.set('line',btoa(unescape(encodeURIComponent(JSON.stringify(data())))))
 try{await navigator.clipboard.writeText(u.href);tip('已复制路线链接')}catch{let input=$('#line-name');input.value=u.href;input.select();tip('复制选中的路线链接')}return}
 case 'edit':case 'draw':tool=id;selected=-1;paper();break
 case 'undo':undo(history,future);return
 case 'redo':undo(future,history);return
 case 'random':case 'clear':snapshot();keys=id==='clear'?finish([[.43,.19,0]]):randomPath();selected=-1;tool='draw';refresh();return
 case 'remove':snapshot();keys.splice(selected,1);selected=-1;refresh();return
 case 'preview':ride(true);camera=2;break
 case 'ride':ride();return
 case 'pause':mode=mode==='ride'?'paused':'ride';break
 case 'comfort':comfort=!comfort;break
 case 'speed':speed=speed===1?1.6:speed===1.6?.5:1;break
 case 'skip':finishBuild();return
 case 'back':returnToDraw();return
 default:if(/^file\d+$/.test(id))return restore(JSON.parse(localStorage.railShelf)[+id.slice(4)])
 }
 display()
 }
 controls.onclick=e=>{let id=e.target.closest('[data-do]')?.dataset.do;if(id)action(id)}
 const touches=new Map()
 let gap=0
 function dist(){let [a,b]=touches.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 const distance=(a,b)=>Math.hypot((a[0]-b[0])*2,a[1]-b[1])
 canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)
 if(touches.size===2){gap=dist();return}
 if(mode==='draw'){
 let q=book.pick(hit,e);if(!q)return;open=false
 if(tool==='edit'){
 let candidates=keys.map((p,i)=>[distance(q,p),i]).slice(1,-1).sort((a,b)=>a[0]-b[0])
 if(!candidates.length||candidates[0][0]>.13){
 let i=r.frames.reduce((j,f,n)=>distance([(f.p.x+15)/30,(f.p.y-.54)/13],q)<distance([(r.frames[j].p.x+15)/30,(r.frames[j].p.y-.54)/13],q)?n:j,0)
 snapshot();selected=clamp(Math.round(i/r.n*(keys.length-1)),1,keys.length-1);keys.splice(selected,0,q)
 }else{selected=candidates[0][1];snapshot()}
 grab={point:true};paper();display()
 }else{stroke=[[0,.19,0],q];grab={sketch:true};book.draw(stroke,null,-1,true);rustle(.25)}
 }else if(camera===2)grab={x:e.clientX,y:e.clientY,a:orbit.a,h:orbit.h}
 }
 canvas.onpointermove=e=>{
 if(!grab)return
 touches.set(e.pointerId,e)
 if(touches.size>1){let d=dist();orbit.d=clamp(orbit.d*gap/Math.max(1,d),8,115);gap=d;return}
 if(grab.sketch||grab.point){
 let q=book.pick(hit,e);if(!q)return
 if(grab.sketch){if(distance(q,stroke.at(-1))<.01)return
 if(stroke.length<1400)stroke.push(q);book.draw(stroke,null,-1,true)
 if(stroke.length%6===0)rustle(.078,1,.035)}
 else {q[2]=keys[selected][2];keys[selected]=q;r=route(keys);paper()}
 }else{orbit.a=grab.a-(e.clientX-grab.x)*.009;orbit.h=clamp(grab.h+(e.clientY-grab.y)*.009,.026,1.56)}
 }
 canvas.onpointerup=canvas.onpointercancel=e=>{
 touches.delete(e.pointerId);if(!grab)return
 if(grab.sketch){if(stroke.length>2){snapshot();keys=finish(stroke);note(680,.4,.04)}refresh()}
 if(grab.point)refresh()
 grab=null
 }
 canvas.onwheel=e=>{if(camera===2){e.preventDefault();orbit.d=clamp(orbit.d*Math.exp(e.deltaY*.001),8,115)}}
 addEventListener('keydown',e=>{
 if(e.target.matches('input,select'))return
 if(e.code==='Space'){e.preventDefault();if(['ride','paused'].includes(mode))action('pause');else if(mode!=='build')ride()}
 if(e.key==='Escape')open?(open=false,display()):returnToDraw()
 if(e.ctrlKey&&mode==='draw'){if(e.key==='z')action('undo');if(e.key==='y')action('redo')}
 })
 progress('铺设轨道',3);display()
 function look(pos,aim,up=new V(0,1,0),fov=48){
 cam.position.copy(pos);cam.up.copy(up);cam.lookAt(aim);cam.fov=fov;cam.updateProjectionMatrix()
 }
 function overhead(){
 let horizontal=cam.aspect,span=Math.max(27,41.5/horizontal)
 if(canvas.clientHeight<400)span*=1.18
 let h=span/(2*Math.tan(PI/10));look(v3(0,h,4),v3(0,.2,0),v3(0,0,-1),36)
 }
 function seats(dt,t,frame){
 let {p,t:fw,q,r:right,u}=frame
 car.position.copy(p);car.quaternion.copy(q)
 const first=camera===0||camera===5
 if(first){
 const sway=comfort?0:Math.sin(train.s*r.length*11)*.003
 let head=p.clone().addScaledVector(u,.96+sway).addScaledVector(fw,-.18).addScaledVector(right,camera===5?-.21:0)
 let c=new T.Quaternion().copy(q).multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),-.19))
 let fov=comfort?75:75+train.v*.58
 if(cam.aspect<1)fov+=13
 if(comfort){let next=r.at(Math.min(1,train.s+1.85/r.length)).p.addScaledVector(u,.78)
 let aim=next.sub(head);if(aim.length()<.2)aim=fw.clone();aim.y*=.37
 look(head,head.clone().add(aim),v3(0,1,0),fov)}
 else {cam.position.copy(head);cam.quaternion.copy(c);cam.fov=fov;cam.updateProjectionMatrix()}
 }else if(camera===1){
 let back=r.at(Math.max(0,train.s-2.5/r.length))
 let pos=back.p.clone().addScaledVector(back.u,1.57).addScaledVector(back.t,-Math.max(0,2.5-train.s*r.length))
 look(pos,p.clone().addScaledVector(u,.43),comfort?v3(0,1,0):back.u,70)
 }else if(camera===3){look(v3(0,Math.max(42,39/cam.aspect),1.4),v3(0,1,0),v3(0,0,-1))}
 else if(camera===4){let a=.83*t,dist=5.5+Math.sin(.46*t)*1.4
 look(p.clone().add(v3(dist*Math.sin(a),3+Math.cos(t),dist*Math.cos(a))),p.clone().addScaledVector(u,.53),v3(0,1,0),55)}
 else {let d=orbit.d*Math.max(1,1/cam.aspect),h=orbit.h
 look(v3(Math.sin(orbit.a)*d*Math.cos(h),6+d*Math.sin(h),Math.cos(orbit.a)*d*Math.cos(h)),v3(0,6,0),v3(0,1,0),48)}
 }
 overhead();play((dt,t)=>{
 if(mode!=='paused')sceneryTime+=dt
 const moving=mode==='ride'
 if(mode==='draw')overhead()
 else if(mode==='build'){
 elapsed+=dt;let f=clamp(elapsed/(reduce()?.08:2.35),0,1),k=smooth(clamp(f*1.38,0,1))
 mesh.root.rotation.x=-PI/2*(1-k);mesh.root.position.set(0,.608*(1-k),7.04*(1-k));mesh.root.scale.set(1,1,lerp(.003,1,k))
 mesh.grow(clamp(f*1.68,0,1))
 let angle=lerp(.02,1.32,smooth(f)),d=lerp(lastPaper.p.length(),Math.max(39,37/cam.aspect),f)
 look(new V(-8*f,d*Math.cos(angle)+4*f,d*Math.sin(angle)),v3(0,5*f,0),v3(0,1,0),36+f*12)
 if(f>=1)finishBuild()
 }else{
 if(moving){advance(train,r,dt*speed)
 if(train.s===1){mode='done';display();note(880,.53);localStorage.winterRide='done'}}
 let f=r.at(train.s);seats(dt,sceneryTime,f)
 if($('#map')){drawMini($('#map'),r,train.s);$('#velocity').textContent=Math.round(moving?train.v*3.6:0)+' km/h';$('#percent').textContent=Math.round(train.s*100)+'%'}
 }
 env.update(sceneryTime,car.position);audio.mix(moving?train.v:0,train.s*r.length,worldId)
 canvas.dataset.state=mode;canvas.dataset.distance=train.s;canvas.dataset.scene=titles[worldId]
 })
 addEventListener('pagehide',()=>audio.dispose())
}
