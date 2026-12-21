import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {createElement,BookOpen,Undo2,Redo2,RotateCcw,Shuffle,Pencil,MousePointer2,Play,Pause,Camera,Volume2,VolumeX,Save,Share2,Expand,Settings2,ArrowLeft,ArrowRight,Move3d,Trash2,Check,Eye,FileUp,FolderOpen,Download,ChevronRight,ChevronLeft,X,Menu,Hand,Home,Music,Plus,Minus,Maximize,Compass,SlidersHorizontal,Orbit,ZoomIn,ZoomOut,Mail,Gift,Star,ArrowUpRight,Cloud,Moon,Fish,Sun,Wind,Feather,Heart} from 'lucide'
import {group,mesh,mat,texture} from './models.js'
const icons={BookOpen,Undo2,Redo2,RotateCcw,Shuffle,Pencil,MousePointer2,Play,Pause,Camera,Volume2,VolumeX,Save,Share2,Expand,Settings2,ArrowLeft,ArrowRight,Move3d,Trash2,Check,Eye,FileUp,FolderOpen,Download,ChevronRight,ChevronLeft,X,Menu,Hand,Home,Music,Plus,Minus,Maximize,Compass,SlidersHorizontal,Orbit,ZoomIn,ZoomOut,Mail,Gift,Star,ArrowUpRight,Cloud,Moon,Fish,Sun,Wind,Feather,Heart}
export const $=s=>document.querySelector(s),icon=k=>k?createElement(icons[k]).outerHTML:''
export const button=(id,k,label,hint=label,cls='')=>`<button class="wr-btn ${cls}" data-do="${id}" title="${hint}" aria-label="${hint}">${icon(k)}${label?`<span>${label}</span>`:''}</button>`
export const escapeHtml=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const V=T.Vector3, PI=Math.PI, tau=PI*2,clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp
export const reduce=()=>localStorage.winterMotion==='off'||(localStorage.winterMotion==null&&matchMedia('(prefers-reduced-motion)').matches)
export function random(seed=891){return ()=> (seed=seed*16807%2147483647)/2147483647}
export function download(data,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
let notice
export function tip(s){let el=$('#wr-tip');el.textContent=s;el.hidden=false;clearTimeout(notice);notice=setTimeout(()=>el.hidden=true,2400)}
export function clean(root){
 let set=new Set()
 root.traverse(a=>{if(a.geometry)set.add(a.geometry)
 for(let m of a.material?[].concat(a.material):[]){set.add(m);for(let k in m)if(m[k]?.isTexture)set.add(m[k])}
 if(a.isLight)a.shadow?.dispose()})
 for(let k of set)k.dispose()
 root.removeFromParent()
}
export function stage(){
 let level=Number(localStorage.winterQuality||((innerWidth<800||navigator.hardwareConcurrency<=4)?1:2))
 let canvas=$('#atelier'),scene=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.035,330)
 const renderer=new T.WebGLRenderer({canvas,antialias:level>=1,powerPreference:'high-performance',preserveDrawingBuffer:true})
 const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 let env=pm.fromScene(room,.022,.1,100,{size:level>=3?256:128});scene.environment=env.texture;scene.environmentIntensity=.32;pm.dispose();room.dispose()
 renderer.shadowMap.enabled=level>0;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1
 const ray=new T.Raycaster()
 function hit(e,objects){
 const b=canvas.getBoundingClientRect()
 cam.updateMatrixWorld()
 ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),cam)
 return ray.intersectObjects(objects,true).filter(i=>i.object.visible)
 }
 function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 let ratio=Math.min(devicePixelRatio,[.86,1.08,1.6,2.15][level],Math.sqrt([800000,1450000,2500000,4500000][level]/(w*h)))
 renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 resize()
 let time=performance.now(),observer=new ResizeObserver(resize)
 observer.observe(canvas)
 function play(draw){
 let frames=0,clock=time
 renderer.setAnimationLoop(now=>{
 const dt=Math.min(.09,(now-time)*.001);time=now
 if(document.hidden)return
 draw(dt,now*.001);renderer.render(scene,cam)
 if(++frames>35){canvas.dataset.fps=(frames*1000/(now-clock)).toFixed(1);frames=0;clock=now}
 })
 }
 addEventListener('pagehide',e=>{if(e.persisted)return;observer.disconnect();renderer.setAnimationLoop(null);clean(scene);env.dispose();renderer.dispose()})
 return {scene,cam,canvas,renderer,level,hit,play,ray}
}
export function sunlight(root,color,x,y,z,intensity=2.8,bounds=24){
 const key=new T.DirectionalLight(color,intensity)
 root.add(key,key.target);key.position.set(x,y,z)
 key.castShadow=true;let quality=Number(localStorage.winterQuality||2)
 let size=[512,768,1536,2048][quality];key.shadow.mapSize.set(size,size);key.shadow.bias=-.00024;key.shadow.normalBias=.011
 Object.assign(key.shadow.camera,{left:-bounds,right:bounds,top:bounds,bottom:-bounds,near:.2,far:125});key.shadow.camera.updateProjectionMatrix()
 return key
}
export function cloth(color,scale=1,amplitude=.08){
 const map=texture(512,512,c=>{
 let data=c.createImageData(512,512)
 for(let i=0;i<data.data.length;i+=4){
 let d=240-Math.random()*24+6*Math.sin(i/4*2.1)+3*Math.cos(i/2048*PI)
 data.data.set([d,d,d,255],i)}
 c.putImageData(data,0,0)})
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.setScalar(scale)
 return mat(color,{map,bumpMap:map,bumpScale:amplitude})
}
export function stamp(g,w,h,x,y,z,fn,flat=true,res=768){
 let tex=texture(res,Math.round(res*h/w),fn)
 let a=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}),x,y,z)
 if(flat)a.rotation.x=-PI/2;return a
}
export function sky(root,top,low,glint='#ffdd96'){
 let g=mesh(root,new T.SphereGeometry(165,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{hi:{value:new T.Color(top)},lo:{value:new T.Color(low)},sun:{value:new T.Color(glint)}},vertexShader:`varying vec3 eye;void main(){eye=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 eye;uniform vec3 hi,lo,sun;void main(){vec3 d=normalize(eye);float k=smoothstep(-.18,.72,d.y);float f=max(dot(d,normalize(vec3(.82,.28,-.35))),0.);gl_FragColor=vec4(mix(lo,hi,k)+sun*(pow(f,23.)*.62+pow(f,430.)*1.7),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));g.castShadow=g.receiveShadow=false;return g
}
export function points(root,count,range,color,size,opacity=.7){
 let geo=new T.BufferGeometry(),buf=new Float32Array(3*count)
 for(let i=0;i<buf.length;i++)buf[i]=(Math.random()-.5)*range[i%3]
 geo.setAttribute('position',new T.BufferAttribute(buf,3))
 let a=new T.Points(geo,new T.PointsMaterial({size,color,transparent:true,depthWrite:false,opacity,map:texture(32,32,c=>{c.fillStyle='white';c.beginPath();c.arc(16,16,14,0,tau);c.fill()})}))
 root.add(a);return a
}
