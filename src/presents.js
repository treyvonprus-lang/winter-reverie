import * as T from 'three'
import {group,mat,mesh,cube,ball,texture,cyl,shade,glow,PI,V,ring,gold} from './models'
import {scene,view,cast} from './world'
import {gsap} from 'gsap'
import {note} from './audio'
export const styles=[
 ['冬青信箱','#155d4d','#ffe8a7',.9,6],['糖果铺','#ac2935','#ffda91',1,7],
 ['星图','#1c456c','#c9ebff',1.2,5],['焦糖饼干','#b86f35','#812737',1.16,2],
 ['莓果奶油','#c76b78','#f9edd4',.77,8],['森林列车','#467a75','#efbb6f',1.04,4]
]
// A band parameterised along the spine. Transverse folds, roll and stitched selvages.
export function satin(parent,tone,w,scale=1){
 const bow=group(parent),silk=new T.MeshPhysicalMaterial({color:tone,side:T.DoubleSide,roughness:.54,sheen:1,sheenRoughness:.46,sheenColor:new T.Color(tone).lerp(new T.Color('#fff4ed'),.45)})
 bow.scale.setScalar(scale)
 const edge=mat(new T.Color(tone).lerp(new T.Color('#fff5cb'),.29),{side:T.DoubleSide})
 function ribbon(points,tail,side){
   const path=new T.CatmullRomCurve3(points.map(q=>new V(...q)))
   const shape=new T.PlaneGeometry(1,1,12,48)
   for(let i=0;i<=48;i++){
     const t=i/48, center=path.getPointAt(t),tan=path.getTangentAt(t)
     const normal=new V(...(tail?[1,0,-side*.5]:[0,0,1]))
     normal.addScaledVector(tan,-tan.dot(normal)).normalize().applyAxisAngle(tan,side*(.56*Math.sin(t*PI*2)-.24))
     const bin=new V().crossVectors(tan,normal)
     for(let j=0;j<=12;j++){
       const u=j/6-1
       const v=center.clone().addScaledVector(normal,u*w*(.31+.41*Math.sin(t*PI*.86)))
       v.addScaledVector(bin,w*(.077*Math.sin(u*6+t)+.09*(1-u*u)))
       if(tail&&i>44)v.addScaledVector(tan,-(1-Math.abs(u))*.13*(i-44)/4)
       shape.attributes.position.setXYZ(13*i+j,v.x,v.y,v.z)
     }
   }
   shape.computeVertexNormals()
   const strip=mesh(bow,shape,silk);strip.userData.paper=true
   for(const j of [0,12]){
     const pts=Array.from({length:49},(_,i)=>new V().fromBufferAttribute(shape.attributes.position,13*i+j))
     mesh(bow,new T.TubeGeometry(new T.CatmullRomCurve3(pts),48,.006,4,false),edge)
   }
 }
 for(const s of [-1,1]){
   ribbon([[0,.09,0],[s*.43,.39,-.12],[s*.94,.48,.01],[s*1.04,.19,.03],[s*.7,.055,.08],[0,.1,0]],false,s)
   ribbon([[0,.1,0],[s*.21,.063,.31],[s*.55,.12,.58],[s*.74,.064,.96],[s*.92,.045,1.27]],true,s)
 }
 ball(bow,silk,0,.116,0,.192,.153,.215)
 return bow
}
export function showroom(select){
 const stage=group(scene),pile=group(stage),list=[]
 cyl(stage,mat('#183438'),0,-.19,0,3.8,3.91,.3,96)
 ring(stage,gold,3.81,-.12,.026)
 const baseAngle=.28
 let open=true,drag=null,speed=0
 const coords=[[-1.87,-.71,1.39,2.09,-.19],[0,-.94,1.91,2.48,.13],[1.94,-.72,1.59,1.77,.37],[-1.66,1,1.72,.84,.26],[.02,1.39,1.18,1.33,-.15],[1.61,1.08,1.66,.97,-.28]]
 for(let i=0;i<6;i++){
   const [x,z,w,h,rot]=coords[i],[name,paper,rib]=styles[i]
   const box=group(pile,x,0,z),r=mat(rib,{roughness:.55})
   box.rotation.y=rot
   const map=texture(512,512,c=>{
     c.fillStyle=paper;c.fillRect(0,0,512,512);c.fillStyle=rib+'99'
     for(let n=0;n<100;n++){c.save();c.translate(n%10*51+12+(Math.floor(n/10)%2)*23,Math.floor(n/10)*51+20);c.rotate(i*.37)
      c.font='21px Georgia';c.fillText(['✳','✧','✦','◆','•','❄'][i],0,0);c.restore()}
   })
   const fabric=mat('#ffffff',{map})
   shade(box,0,0,w*1.53,.005)
   cube(box,fabric,0,h/2,0,w,h,w*.84,.036)
   cube(box,fabric,0,h-.126,0,w+.063,.25,w*.84+.06,.026)
   for(const d of [-1,1]){
     cube(box,r,0,h/2,d*(w*.42+.04),w*.149,h,.015)
     cube(box,r,d*(w/2+.04),h/2,0,.012,h,w*.149)
   }
   cube(box,r,0,h+.015,0,w+.07,.026,w*.149)
   cube(box,r,0,h+.018,0,w*.149,.029,w*.84+.07)
   satin(group(box,0,h+.03,0),rib,.33,w*.42)
   list.push(box)
   gsap.from(box.position,{y:-.68,duration:.56,delay:i*.06,ease:'back.out(1.5)'})
 }
 for(let j=0;j<52;j++){
   const a=j*PI*2/52
   glow(stage,3.62*Math.sin(a),.05,3.62*Math.cos(a),.26,'#ffcf73',.86)
 }
 const locate=e=>{
   const hit=cast(e,list)[0]?.object
   return hit?list.findIndex(b=>b.getObjectById(hit.id)):-1
 }
 function pick(i){
   if(i<0||!open)return
   open=false;note(620)
   list.forEach((o,j)=>{
     if(i===j){gsap.to(o.position,{x:0,y:.43,z:1.16,duration:.45,ease:'power2.out'});gsap.to(o.rotation,{y:0,duration:.48})}
     else gsap.to(o.scale,{x:.001,y:.001,z:.001,duration:.38,ease:'power2.in'})
   })
   gsap.delayedCall(.49,()=>{if(stage.parent)select(i)})
 }
 return {pick,down(e){drag={x:e.clientX,start:pile.rotation.y,i:locate(e)};speed=0},
 move(e){if(!open)return
 if(drag){const a=drag.start+(e.clientX-drag.x)*.009;speed=(a-pile.rotation.y)*10;pile.rotation.y=a}
 else {const i=locate(e);list.forEach((o,j)=>gsap.to(o.position,{y:j===i?.13:0,duration:.21,overwrite:true}))}},
 up(e){if(drag&&e.type!=='pointercancel'&&Math.abs(e.clientX-drag.x)<9)pick(drag.i);drag=null},
 tick(dt){if(!drag&&open){pile.rotation.y+=speed*dt;speed*=Math.exp(-5*dt)}},
 dispose(){stage.removeFromParent();stage.traverse(o=>{if(o.isMesh){if(!['SphereGeometry','BoxGeometry'].includes(o.geometry.type))o.geometry.dispose();o.material.map?.dispose()}})}}
}
