import * as T from 'three'
import {group,mesh,mat,ball,cube,cyl,line,ring,batch,texture} from '../models.js'
import {V,PI,clamp} from '../studio.js'
const steel=()=>mat('#bdd4da',{roughness:.22,metalness:.84}),blue=()=>mat('#10546a',{metalness:.48,roughness:.28}),brass=()=>mat('#ffb651',{metalness:.72,roughness:.26})
export function body(){
 const car=group(),detail=group(car),enamel=mat('#b6251f',{metalness:.27,roughness:.26}),leather=mat('#162837',{roughness:.62}),metal=steel(),gold=brass()
 cube(detail,enamel,0,.21,0,.98,.23,1.22,.095)
 cube(detail,enamel,0,.35,-.545,.99,.38,.36,.128)
 cube(detail,leather,0,.37,.12,.92,.13,.69,.06)
 cube(detail,leather,0,.62,.45,.92,.59,.124,.058).rotation.x=.14
 for(let sign of [-1,1]){
 let x=.432*sign
 cube(detail,enamel,x,.38,0,.116,.39,1.22,.054)
 cube(detail,gold,x,.567,0,.12,.032,1.13,.012)
 line(detail,metal,[[x,.41,.18],[x,.58,-.28],[x,.688,-.37],[x*.82,.71,-.4]],.023)
 for(let z of [-.36,.36]){let w=cyl(detail,leather,.33*sign,.093,z,.099,.099,.077,20);w.rotation.z=PI/2}
 for(let z of [-.48,.13,.465])ball(detail,metal,x,.588,z,.022)
 }
 line(detail,leather,[[-.365,.71,-.4],[0,.743,-.391],[.365,.71,-.4]],.047)
 line(detail,gold,[[-.38,.55,-.58],[0,.572,-.58],[.38,.55,-.58]],.012)
 for(let x of [-.28,.28]){let l=cyl(detail,gold,x,.397,-.724,.063,.071,.025,24);l.rotation.x=PI/2;ball(detail,'#fff0a9',x,.4,-.742,.052,.051,.012)}
 const plate=texture(512,86,(ctx,w,h)=>{ctx.fillStyle='#fff0c8';ctx.fillRect(0,0,w,h);ctx.fillStyle='#8d2a22';ctx.textAlign='center';ctx.font='bold 57px SimSun,serif';ctx.fillText('01   ·   头 等 座',w/2,63)})
 mesh(car,new T.PlaneGeometry(.52,.087),new T.MeshBasicMaterial({map:plate}),0,.55,-.52).rotation.x=-.53
 batch(detail);return car
}
export function tracks(route,floor=0){
 const root=group(),sides=[],metal=steel(),dark=blue(),gold=brass()
 const railN=route.n,edges=10
 // 沿平行移动的截面扫掠两根钢管，按索引更新绘制范围
 for(let x of [-.33,.33,0]){
 let vertices=[],normals=[],index=[]
 for(let [i,f] of route.frames.entries()){
 for(let j=0;j<edges;j++){
 let angle=j*2*PI/edges,u=f.r.clone().multiplyScalar(Math.cos(angle)).addScaledVector(f.u,Math.sin(angle))
 let v=f.p.clone().addScaledVector(f.r,x).addScaledVector(f.u,x?0:-.122).addScaledVector(u,x?.045:.077)
 vertices.push(...v.toArray());normals.push(...u.toArray())
 let k=i*edges+j,l=i*edges+(j+1)%edges;if(i<railN)index.push(k,k+edges,l,l,k+edges,l+edges)
 }}
 let geo=new T.BufferGeometry();geo.setIndex(index);geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 let m=mesh(root,geo,x?metal:dark);sides.push(m)
 }
 const dummy=new T.Object3D()
 function inst(geo,m,n){let a=new T.InstancedMesh(geo,m,n);a.castShadow=a.receiveShadow=true;a.frustumCulled=false;root.add(a);return a}
 const count=Math.ceil(route.length/.39),tie=inst(new T.BoxGeometry(.91,.069,.138),dark,count),nuts=inst(new T.CylinderGeometry(.024,.028,.026,6),gold,count*2)
 let legs=[],indices=[]
 const cylinder=new T.CylinderGeometry(1,1,1,12)
 function set(m,i,p,q,w=1,h=1,d=1){dummy.position.copy(p);dummy.quaternion.copy(q);dummy.scale.set(w,h,d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)}
 for(let i=0;i<count;i++){
 let f=route.at(i/count),point=f.p.clone().addScaledVector(f.u,-.067);set(tie,i,point,f.q)
 for(let j=0;j<2;j++)set(nuts,i*2+j,point.clone().addScaledVector(f.r,j?.405:-.405).addScaledVector(f.u,.049),f.q)
 if(i%7===0&&f.u.y>.34){
 let p=f.p.clone().addScaledVector(f.u,-.145)
 if(p.y<floor+.18||route.frames.some((a,j)=>Math.abs(j/railN-i/count)*route.length>1.26&&a.p.y<p.y+.84&&Math.hypot(a.p.x-p.x,a.p.z-p.z)<1.06))continue
 legs.push(p);indices.push(i/count)
 }}
 const beams=inst(cylinder,mat('#357c8a',{metalness:.43}),legs.length),feet=inst(cylinder,gold,legs.length)
 function grow(f){
 for(let m of sides)m.geometry.setDrawRange(0,Math.floor(f*railN)*edges*6)
 tie.count=Math.floor(f*count);nuts.count=tie.count*2
 let visible=0
 for(let [i,p] of legs.entries()){
 const h=(p.y-floor)*clamp((f*1.15-indices[i])/.145,0,1)
 if(h<.001)break
 const q=new T.Quaternion()
 set(beams,i,new V(p.x,p.y-h/2,p.z),q,.077,h,.077);set(feet,i,new V(p.x,p.y-h+.047,p.z),q,.2,.09,.2)
 visible++}
 beams.count=feet.count=visible;beams.instanceMatrix.needsUpdate=feet.instanceMatrix.needsUpdate=true
 }
 grow(1);return {root,grow}
}
