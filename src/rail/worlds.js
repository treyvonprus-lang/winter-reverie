import * as T from 'three'
import {group,gold,cube,ball,cyl,line,ring,glow,shade,mesh,mat,texture,batch} from '../models.js'
import {sky,points,PI,tau,V,random,clamp,sunlight} from '../studio.js'
import {cetacean,rayFish,fishSchool,turtle} from './wildlife.js'
import {desk,volume,books} from './desk.js'
export const titles=['午后书桌','云端梦境','深海海洋馆','星灯乐园','银河航道','童话山谷']
export function world(stage,i,route){
 stage.scene.fog=null;stage.renderer.toneMappingExposure=1.12
 if(i>=3)return festival(stage,i)
 if(i===0){
 let set=desk(stage),door=group(set.root),frame=route.at(.045)
 // 按当前位置确定隧道门洞，以整段预采样排除和高坡冲突
 let a=route.frames.filter(f=>Math.abs(f.p.x-frame.p.x)<1.8)
 let min=Math.min(...a.map(f=>f.p.z))-1.7,max=Math.max(...a.map(f=>f.p.z))+1.7,roof=Math.max(...a.map(f=>f.p.y))+2.28
 if(roof<14&&max-min<8){
 let n=Math.ceil(roof/1.33)
 for(let s of [-1,1]){let t=books(door,frame.p.x,s<0?min-1.76:max+1.76,n,1,PI/2);t.scale.set(.32,1,.37)}
 let t=books(door,frame.p.x,(min+max)/2,1,1,PI/2);t.position.y=n*1.33;t.scale.set((max-min+4)*.1,.43,.47)}
 return set}
 return i===1?dream(stage):aquarium(stage,route)
}
export function balloon(root,x,y,z,scale){
 let g=group(root,x,y,z);g.scale.setScalar(scale)
 let geo=new T.SphereGeometry(1,120,40),p=geo.attributes.position,cols=[]
 for(let i=0;i<p.count;i++){
 let a=(i%121)/120*tau,b=p.getY(i),k=(.92+.12*b+.038*Math.cos(12*a))
 p.setXYZ(i,p.getX(i)*k,b*1.14,p.getZ(i)*k)
 let col=new T.Color(Math.cos(a*6)>.0?'#c55b49':'#ffceb0')
 if(Math.abs(b+.65)<.045||Math.abs(b+.36)<.03)col.set('#a74833')
 cols.push(...col.toArray())}
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();mesh(g,geo,mat('white',{vertexColors:true}))
 for(let s of [-1,1])line(g,'#8d5b47',[[.23*s,-1.05,0],[.139*s,-1.44,0]],.011)
 cyl(g,'#ae6135',0,-1.58,0,.212,.17,.291,14);ring(g,'#6e3824',.206,-1.46,.024);glow(g,0,-1.16,.02,.82)
 return g
}
export function castle(root,x,y,z,s){
 let g=group(root,x,y,z);g.scale.setScalar(s)
 const rnd=random(39)
 for(let j=0;j<11;j++){
 let a=tau*j/10,r=j===10?0:3.6,t=group(g,r*Math.cos(a),0,r*Math.sin(a)),h=j===10?9.2:2.2+rnd()*4,w=j===10?1.4:.68
 cyl(t,'#ffe4b8',0,h/2,0,w,w*1.1,h,16)
 for(let i=0;i<6;i++){let q=group(t);q.rotation.y=i*PI/3
 cube(q,'#713853',0,h-.95,w,.245,.69,.103,.051);ball(q,'#ffc174',0,h-.82,w+.051,.077,.17,.027)}
 ring(t,'#e0a270',w,h-.31,.09);cyl(t,j%2?'#a04151':'#266680',0,h+1.6*w,0,.027,w*1.29,w*3.22,18)
 ball(t,'#ffd78b',0,h+3.27*w,0,.13)
 }
 batch(g);return g
}
function dream({scene}){
 let root=group(scene),rnd=random(342),clouds=[],islands=[],birds=[]
 scene.fog=new T.FogExp2('#ffceb2',.016);sky(root,'#4261a0','#ffd3a6')
 sunlight(root,'#ffba87',28,22,-6,3.1,36);root.add(new T.HemisphereLight('#ffebee','#816dba',1.51))
 // 多层云团的朝光边缘与散射色，近景云沿车辆气流侧移。
 let cloudGeo=new T.SphereGeometry(1,26,17),cloudMat=new T.ShaderMaterial({uniforms:{warm:{value:new T.Color('#fff0ce')},cool:{value:new T.Color('#ae86b5')}},vertexShader:`varying vec3 n;varying vec3 w;void main(){vec3 pos=position*(1.+.05*sin(position.y*8.)*cos(position.z*7.)+.035*cos(position.x*12.));n=normal;w=(modelMatrix*vec4(pos,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`varying vec3 n;varying vec3 w;uniform vec3 warm,cool;void main(){float k=dot(normalize(n),normalize(vec3(.68,.55,-.2)));float edge=1.-abs(dot(normalize(cameraPosition-w),normalize(n)));vec3 col=mix(cool,warm,smoothstep(-.9,.84,k));col+=warm*.45*edge*edge;gl_FragColor=vec4(mix(col,vec3(1.,.62,.53),smoothstep(15.,90.,distance(cameraPosition,w))*.78),1.);
#include <colorspace_fragment>
}`})
 let cl=new T.InstancedMesh(cloudGeo,cloudMat,408),dummy=new T.Object3D()
 for(let i=0;i<408;i++){
 let a=rnd()*tau,r=9+rnd()*68,x=r*Math.cos(a),z=r*Math.sin(a),high=Math.abs(x)<21&&Math.abs(z)<10?-9:-6+rnd()*12
 let q=2+rnd()*7;dummy.position.set(x,high,z);dummy.scale.set(q,2+q*.51,q);dummy.updateMatrix();cl.setMatrixAt(i,dummy.matrix)}
 root.add(cl)
 for(let i=0;i<17;i++){
 let a=group(root,-17+i*2,1+rnd()*5,(i%2?1:-1)*(3+rnd()*4))
 for(let k=0;k<3;k++)ball(a,cloudMat,rnd(),rnd(),rnd(),1.83,1.27,1.78)
 clouds.push([a,a.position.clone()])}
 let mist=points(root,600,[60,25,44],'#ffebd0',.053);mist.position.y=6
 let bow=group(root,17,1,-31);bow.rotation.y=-.54
 ;['#ff8388','#ffbc7d','#ffffa3','#8ff2ce','#919ede'].forEach((c,i)=>{
 let pipe=mesh(bow,new T.TorusGeometry(23-i*.65,.346,10,120,PI),new T.MeshBasicMaterial({transparent:true,opacity:.48,color:c,depthWrite:false}));pipe.castShadow=false})
 for(let i=0;i<12;i++){
 let a=i*tau/12,r=24+rnd()*13,g=group(root,Math.cos(a)*r,2+rnd()*8,Math.sin(a)*r),k=1+rnd()*.43
 let profile=[[0,-7],[1,-4.1],[3.2,-2.48],[4.31,-.45],[3.68,0],[0,.07]]
 let geo=new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),24)
 let p=geo.attributes.position
 for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)+Math.sin(j*11)*.22);geo.computeVertexNormals()
 mesh(g,geo,mat('#945c7c',{side:T.DoubleSide}))
 ball(g,'#99ba7f',0,.01,0,4.1,.59,4.05)
 if(i%3===0)castle(g,0,.35,0,.63)
 for(let j=0;j<6;j++){let q=tau*j/6;ball(g,j%2?'#ec9a90':'#7da686',Math.cos(q)*3,.83,Math.sin(q)*3,.49,.86+rnd(),.51)}
 if(i%2===0){
 let fall=mesh(g,new T.PlaneGeometry(1.28,13,4,24),mat('#abe2f5',{side:T.DoubleSide,transparent:true,opacity:.69}),0,-6.1,4)
 fall.rotation.x=-.07;g.rotation.y=-a-PI/2;islands.push(fall)}
 g.scale.setScalar(k)}
 let b=[balloon(root,8,12,-14,2.4),balloon(root,-18,10,10,3.5),balloon(root,18,15,7,1.75)]
 let whale=cetacean(root);whale.g.scale.setScalar(8.4)
 for(let j=0;j<12;j++){let g=group(root);for(let i of [-1,1])line(g,'#585078',[[0,0,0],[i*.35,.25,0],[i*.75,.28,.25]],.034);birds.push(g)}
 return {root,update(t,car){
 whale.g.position.set(6+Math.sin(t*.18)*10,16.4+Math.sin(t*.8),-6-7*Math.sin(t*.31));whale.g.rotation.y=Math.sin(t*.44)*.36;whale.update(t)
 b.forEach((a,j)=>a.position.y=11+j*1.7+Math.sin(t*.56+j)*1.8)
 clouds.forEach(([g,p],i)=>{let d=car.distanceTo(p);g.position.z=lerp(g.position.z,p.z+Math.sign(p.z)*Math.max(0,5-d),.11);g.position.y=p.y+.26*Math.sin(i+t*.57)})
 islands.forEach(a=>{let b=a.geometry.attributes.position;for(let i=0;i<b.count;i++)b.setZ(i,.09*Math.sin(t*4+b.getY(i)*2+i*.022));b.needsUpdate=true})
 birds.forEach((g,i)=>{let a=t*.24+i*.21;g.position.set(15*Math.cos(a),12+i*.45,15*Math.sin(a));g.rotation.y=-a;g.scale.y=Math.sin(t*4+i)})
 }}
}
const lerp=T.MathUtils.lerp
function aquarium({scene},route){
 let root=group(scene),rnd=random(811),corals=group(root),jellies=[]
 scene.background=new T.Color('#00496a');scene.fog=new T.FogExp2('#006489',.047)
 let key=sunlight(root,'#a7faff',7,39,5,3)
 root.add(new T.HemisphereLight('#a5e4ff','#00364c',1.75))
 const caustic=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:0}},vertexShader:`varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:`varying vec3 P;uniform float t;
void main(){vec2 u=P.xz*.48;for(int i=0;i<4;i++){u+=.48*vec2(sin(u.y*1.9+t*.46),cos(u.x*1.7-t*.33));}float f=abs(sin(u.x*2.)+cos(u.y*2.));float k=.052/(f+.079);vec3 col=mix(vec3(.015,.20,.25),vec3(.12,.64,.81),step(2.,P.y));col+=vec3(.25,.75,.96)*k;gl_FragColor=vec4(mix(col,vec3(.0,.13,.24),smoothstep(9.,38.,distance(cameraPosition,P))),1.);
#include <colorspace_fragment>
}`})
 for(let y of [-1.48,23]){let ocean=mesh(root,new T.PlaneGeometry(140,140),caustic,0,y,0);ocean.castShadow=false;ocean.rotation.x=-PI/2}
 for(let i=0;i<14;i++)volume(root,new V(4+rnd()*16,22,rnd()*32-16),new V(-18+rnd()*20,-6,rnd()*40-20),1+rnd()*4,'#65dbff',.21)
 const bubbles=points(root,1400,[56,28,33],'#b6fcff',.06,.65)
 const school=fishSchool(root,172),whale=cetacean(root,true),ray=rayFish(root),shell=turtle(root)
 whale.g.scale.setScalar(8.4);ray.g.scale.setScalar(3.3);shell.scale.setScalar(1.13)
 // 在弯曲幅度较小的首段包住轨道，玻璃侧壁随标架变化
 let n=Math.max(8,Math.floor(route.n*.125)),idx=[],verts=[]
 for(let i=0;i<=n;i++){
 let f=route.frames[i],mid=f.p.clone().addScaledVector(f.u,.58)
 if(i%14===0){let arch=mesh(root,new T.TorusGeometry(1.73,.047,9,56),mat('#6395aa',{metalness:.5}));arch.position.copy(mid);arch.quaternion.copy(f.q)}
 for(let j=0;j<=32;j++){
 let a=tau*j/32,p=mid.clone().addScaledVector(f.u,1.72*Math.sin(a)).addScaledVector(f.r,1.72*Math.cos(a));verts.push(...p.toArray())
 let k=i*33+j;if(j<32&&i<n)idx.push(k,k+33,k+1,k+1,k+33,k+34)
 }}
 let tube=new T.BufferGeometry();tube.setAttribute('position',new T.Float32BufferAttribute(verts,3));tube.setIndex(idx);tube.computeVertexNormals()
 mesh(root,tube,new T.MeshPhysicalMaterial({color:'#8adfff',transparent:true,opacity:.15,roughness:.11,side:T.DoubleSide,depthWrite:false,metalness:.42}))
 for(let j=0;j<47;j++){
 let g=group(corals,rnd()*48-24,-1.55,(j%2?1:-1)*(7+rnd()*9))
 let m=['#ff755f','#cc809e','#ff964f','#f7767b'][j%4]
 for(let s of [-1,1]){let h=1+rnd()*2;line(g,m,[[0,0,0],[s*.27,h*.41,0],[s*.64,h*.72,.1],[s*.63,h,0]],.097)
 for(let i=0;i<3;i++)line(g,m,[[s*.43,h*.56,.03],[s*(.22+i*.41),h*.67,.28],[s*(.31+i*.43),h*(.78+i*.025),.1]],.06)}
 ball(g,'#426473',0,0,0,1.36,.67,1.46)
 }
 batch(corals)
 for(let i=0;i<11;i++){
 let g=group(root,-16+i*3,2+rnd()*8,i%2?-9:10)
 let dome=mesh(g,new T.SphereGeometry(.69,24,14,0,tau,0,1.79),mat('#ffa2dd',{transparent:true,opacity:.72,side:T.DoubleSide,emissive:'#ab447e'}))
 glow(g,0,0,0,2.7,'#ff93e6');for(let j=0;j<9;j++){let a=tau*j/9
 line(g,'#d9a1da',[[Math.sin(a)*.58,0,Math.cos(a)*.58],[Math.sin(a)*.52,-.57,Math.cos(a)*.51],[Math.sin(a)*.62,-1.23,Math.cos(a)*.63],[Math.sin(a)*.52,-1.51-rnd()*.5,Math.cos(a)*.5]],.014)}
 jellies.push([g,g.position.y,dome])}
 for(let i=0;i<10;i++){let a=group(root,20,-1.5,i*2-9);cyl(a,'#709891',0,3,0,.54,.78,6,14);cyl(a,'#6c8e89',0,6,0,.87,.87,.41,14)}
 let wreck=group(root,0,-.62,-14);wreck.rotation.z=-.16;wreck.rotation.x=-.25
 let hull=ball(wreck,'#683f34',0,0,0,6.4,1.44,1.94)
 for(let x of [-2.54,1.29]){cyl(wreck,'#39291e',x,3,0,.062,.145,7.3);cube(wreck,'#8f7650',x,5.44,0,3,.1,.14);line(wreck,'#69513f',[[x,6.2,0],[x+1.74,3,.09],[x+2.6,.8,0]],.03)}
 return {root,update(t,car){
 caustic.uniforms.t.value=t;bubbles.position.y=7+t%5
 whale.g.position.set(Math.cos(t*.27)*10,14.78+Math.cos(t*.56),Math.sin(t*.27)*7);whale.g.rotation.y=PI/2-t*.27;whale.update(t)
 key.intensity=1.1+2*Math.min(1,Math.hypot(car.x-whale.g.position.x,car.z-whale.g.position.z)/7)
 ray.g.position.set(-7+Math.sin(t*.4)*5,11,Math.cos(t*.4)*10);ray.g.rotation.y=PI/2+t*.4;ray.update(t)
 shell.position.set(7+3*Math.sin(t*.48),6,Math.cos(t*.48)*8);shell.rotation.y=PI/2+t*.48
 school(t,car);jellies.forEach(([g,y,d],i)=>{g.position.y=y+Math.sin(t*.68+i);d.scale.y=1+Math.cos(t*1.36+i)*.2})
 }}
}


import {fir,house,mountain} from '../folio/paper.js'
function festival(stage,id){
 const root=group(stage.scene),night=id===4,park=id===3,rand=random(79)
 sky(root,night?'#03051d':park?'#18245a':'#5d99c6',night?'#18234d':park?'#ad5360':'#ffe2bb')
 root.add(new T.HemisphereLight('#fff2df','#7c7296',1.55))
 sunlight(root,night?'#a3cdff':'#ffd894',12,23,9,2,32)
 const stars=points(root,night?3300:700,[125,92,125],'#fff8cd',night?.16:.093)
 const moving=[]
 if(night){
  const dust=points(root,5500,[100,5,100],'#b2aaff',.121);dust.rotation.z=.62;dust.position.y=17
  const outpost=group(root,0,-.25,0)
  cyl(outpost,'#142133',0,0,0,18,17,.46,64)
  for(let n=2;n<19;n+=3)ring(outpost,n%2?'#70b7dc':'#e5a363',n,.24,.025)
  for(let j=0;j<15;j++){
   const a=j*tau/15,r=3+rand()*6,p=group(root,Math.cos(a)*46,rand()*24-3,Math.sin(a)*39)
   const map=texture(512,256,(c,w,h)=>{for(let i=0;i<h;i++){c.fillStyle=`hsl(${(j*47+i*.13)%360},48%,${52+Math.sin(i*.25)*5+rand()*6}%)`;c.fillRect(0,i,w,1)}})
   ball(p,mat('#ffffff',{map}),0,0,0,r)
   if(j%2===0)mesh(p,new T.RingGeometry(r*1.29,r*1.78,90),mat('#fff3c9',{transparent:true,opacity:.66,side:T.DoubleSide})).rotation.x=1.2
   p.rotation.z=rand()-.5;moving.push(t=>p.rotation.y=t*.08)
  }
 }else{
  cube(root,park?'#253858':'#6aa482',0,-.45,0,150,.83,150)
  for(let j=0;j<30;j++){
   const a=j*tau/30,x=Math.cos(a)*42,z=Math.sin(a)*32
   const h=house(root,x,0,z,2.4+rand()*2.21,['#be4534','#246b78','#c59235'][j%3])
   h.rotation.y=-a-PI/2;batch(h)
   fir(root,x*.85,0,z*.86,3+rand()*7)
   if(!park)mountain(root,x*1.19,z*1.34,10,12+rand()*14,'#617d99').rotation.y=-a-PI/2
  }
  // Make the park and the highlands readable even from the front seat.
  if(!park){
    const castle=group(root,0,0,-23)
    for(const [x,z,height,radius] of [[0,0,15,3.5],[-6,1,10,2.05],[6,1,10,2.05],[-3.2,4,7.4,1.48],[3.2,4,7.4,1.48]]){
      const tower=group(castle,x,0,z)
      cyl(tower,'#ffe9bd',0,height/2,0,radius*.82,radius,height,16)
      for(const y of [.18,.84,.99])cyl(tower,'#e9ac79',0,height*y,0,radius*1.05,radius*1.05,.22,16)
      cyl(tower,x?'#476291':'#b94761',0,height+radius*.87,0,.07,radius*1.25,radius*2,16)
      for(let j=0;j<8;j++){
        let win=group(tower);win.rotation.y=j*PI/4
        cube(win,'#a96240',0,height*.69,radius*.89,.63,1.46,.08,.04)
        cube(win,'#ffda76',0,height*.69,radius*.906,.45,1.14,.12)
      }
      cyl(tower,gold,0,height+radius*2.1,0,.038,.038,1.8)
      cube(tower,'#bd3e2a',.6,height+radius*2.1+.43,0,1.25,.66,.08)
    }
    cube(castle,'#f6d89e',0,3.3,2,11,6.5,4.3,.25)
    cube(castle,'#894537',0,1.8,4.2,2.55,3.65,.3,.12)
    batch(castle)
    for(let k=0;k<25;k++){
      const m=group(root,k%2?19+rand()*5:-19-rand()*5,0,rand()*38-19)
      cyl(m,'#ffefca',0,.61,0,.24,.38,1.19)
      ball(m,k%3?'#df5b47':'#b579ad',0,1.3,0,.98,.67,.98)
      for(let j=0;j<7;j++)ball(m,'#fff8cf',Math.sin(j*.9)*.68,1.76,Math.cos(j*.9)*.68,.12)
      batch(m)
    }
  }else{
    for(let d of [-1,1]){
      const booths=group(root,d*22,0,0)
      for(let j=0;j<6;j++){
        const g=group(booths,0,0,j*5-13)
        cyl(g,j%2?'#d43940':'#336d78',0,1.4,0,2.1,2.1,2.8,12)
        for(let l=0;l<12;l++){
          const cone=mesh(g,new T.CylinderGeometry(.05,2.5,2.95,3,1,true,l*PI/6,PI/6),mat(l%2?'#fff0cb':'#c03742',{side:T.DoubleSide}))
          cone.position.y=4.18
          ball(g,'#ffc370',2.4*Math.sin(l*PI/6),2.75,2.4*Math.cos(l*PI/6),.105)
        }
        ball(g,gold,0,5.7,0,.22)
      }
      batch(booths)
      const lamps=group(root)
      for(let k=0;k<5;k++){
        const z=-14+k*7
        line(lamps,'#674245',[[d*17,8,z],[d*17,6.6,z+3.5],[d*17,8,z+7]],.036)
        for(let j=0;j<8;j++){
          const y=8-1.4*Math.sin(PI*j/8)
          ball(lamps,j%2?'#ffcd71':'#f67e51',d*17,y-.18,z+j*.875,.226)
          glow(lamps,d*17,y-.25,z+j*.875,1.65,'#ffab42',.85)
        }
      }
    }
  }
  if(park){
   for(let side of [-1,1]){
    const pivot=group(root,side*11,10,side*21),wheel=group(pivot)
    for(let k of [-1,1])line(pivot,'#ffcf67',[[k*4,-10,.73],[0,0,.73],[k*4,-10,-.73]],.22)
    ring(wheel,'#ffb244',8,0,.21).rotation.x=0
    for(let j=0;j<16;j++){
     const a=j*tau/16,x=8*Math.sin(a),y=8*Math.cos(a)
     line(wheel,'#f5cb99',[[0,0,0],[x,y,0]],.071)
     const gondola=group(wheel,x,y,0)
     cube(gondola,j%2?'#c63245':'#28717e',0,-.57,0,1.4,1,1.22,.19)
     glow(gondola,0,0,.7,2.1,'#ffc655')
     moving.push(t=>gondola.rotation.z=-t*.27)
    }
    moving.push(t=>wheel.rotation.z=t*.27)
   }
  }else for(let i=0;i<7;i++)balloon(root,i*10-30,12+rand()*17,i%2?-24:25,2)
 }
 return {root,update(t){stars.rotation.y=t*.014;moving.forEach(fn=>fn(t))}}
}
