import * as T from 'three'
import {mat,mesh,group,texture,cube,ball,cyl,ring,line,batch,shade,glow} from '../models.js'
import {PI,tau,V,random,sky,sunlight,points,stamp} from '../studio.js'
import {pencil} from './notebook.js'
export function table(root,w=88,d=61,night=false){
 const rnd=random(487)
 const wood=texture(2048,1536,(c,w,h)=>{
 const data=c.createImageData(w,h)
 for(let y=0;y<h;y++){
 let slat=Math.floor(y/168),tone=13*Math.sin(42*slat)
 for(let x=0;x<w;x++){
 let u=(x+slat*1700),a=y+9*Math.sin(u*.009+y*.014)+4*Math.sin(.019*u+y*.053)+Math.cos(u*.008+y*.13)*5
 let t=tone+Math.sin(2.35*a)*3+Math.sin(.31*a)*5+Math.cos(a*.73)*3+(rnd()-.5)*12
 if(y%168<3)t-=46
 let offset=(y*w+x)*4
 data.data[offset]=night?102+t:175+t;data.data[offset+1]=night?55+t*.73:101+t*.8;data.data[offset+2]=night?37+t*.53:55+t*.59;data.data[offset+3]=255
 }}
 c.putImageData(data,0,0)
 for(let i=0;i<3700;i++){
 c.strokeStyle=rnd()>.43?'#f4cc841d':'#36120a20';let x=rnd()*w,y=rnd()*h
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+40,y-2,x+80+70*rnd(),y+2*rnd());c.stroke()}
 })
 let top=mat('#fffdfa',{map:wood,roughness:.47,bumpMap:wood,bumpScale:.043})
 cube(root,top,0,-.78,0,w,1.56,d,.41)
}
export function mug(root,x,z,s=1,color='#236671'){
 let g=group(root,x,0,z);g.scale.setScalar(s)
 let enamel=mat(color,{roughness:.17}),glaze=mat('#fff4d9',{roughness:.22})
 let profile=[[0,.18],[1.7,.18],[1.95,.32],[2.21,.78],[2.29,1.71],[2.25,3.65],[2.18,3.72],[2.08,3.69],[2.05,1.7],[1.97,.95],[1.65,.54],[0,.48]]
 let geo=new T.LatheGeometry(new T.SplineCurve(profile.map(p=>new T.Vector2(...p))).getPoints(64),72)
 mesh(g,geo,enamel)
 ring(g,glaze,2.166,3.7,.07);ring(g,'#ebbc69',2.25,3.44,.032);ring(g,'#cf9b54',2.26,3.31,.022)
 line(g,enamel,[[2.14,2.82,0],[3.48,2.81,0],[3.57,1.52,0],[2.22,.88,0]],.239)
 cyl(g,glaze,0,.123,0,3.62,3.3,.205);ring(g,glaze,3.58,.237,.099);ring(g,'#d1a462',3.38,.234,.027)
 const art=texture(512,512,(c,w,h)=>{
 let grad=c.createRadialGradient(256,256,10,256,256,256);grad.addColorStop(0,'#aa5625');grad.addColorStop(.95,'#b46c38');grad.addColorStop(1,'#f8db98');c.fillStyle=grad;c.fillRect(0,0,w,h)
 c.translate(250,235);c.rotate(-.46)
 for(let i=0;i<9;i++){
 c.beginPath();let d=165-i*14,y=90-i*26
 c.moveTo(0,y+52);c.bezierCurveTo(-2*d,y-30,-d,y-110,0,y-12);c.bezierCurveTo(d,y-110,2*d,y-30,0,y+52);c.fillStyle=i%2?'#d58f51':'#fff4c9';c.fill()}
 c.lineWidth=11;c.strokeStyle='#fffbe4';c.beginPath();c.moveTo(0,-130);c.lineTo(0,153);c.stroke()})
 let coffee=mesh(g,new T.CircleGeometry(2.125,80),mat('#ffffff',{map:art,roughness:.34}),0,3.46,0);coffee.rotation.x=-PI/2
 shade(g,0,0,6,.015)
 return g
}
export function volume(g,from,to,r,color='#ffdf8c',opacity=.115){
 let len=from.distanceTo(to),geo=new T.CylinderGeometry(r*.16,r,len,32,1,true)
 let cone=mesh(g,geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{col:{value:new T.Color(color)},strength:{value:opacity}},vertexShader:`varying float h;varying float fall;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);fall=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));gl_Position=projectionMatrix*p;}`,fragmentShader:`uniform vec3 col;uniform float strength;varying float h;varying float fall;void main(){gl_FragColor=vec4(col,strength*fall*fall*smoothstep(0.,1.,h));}`}))
 cone.position.lerpVectors(from,to,.5);cone.quaternion.setFromUnitVectors(new V(0,1,0),from.clone().sub(to).normalize())
 return cone
}
export function books(g,x,z,n=3,size=1,r=0){
 const stack=group(g,x,0,z);stack.scale.setScalar(size);stack.rotation.y=r
 let colors=['#224b50','#953434','#c88c47','#354059','#654852']
 for(let j=0;j<n;j++){
 let a=group(stack,0,j*1.33,0);a.rotation.y=.064*Math.sin(j*7)
 const cover=colors[j%5]
 cube(a,'#eedcbd',0,.67,0,10,1.09,7.3,.1)
 for(let y of [.086,1.233])cube(a,cover,0,y,0,10.41,.16,7.65,.071)
 cube(a,cover,0,.659,3.69,10.4,1.33,.43,.197)
 for(let dx of [-4.8,-4.53,4.8,4.53])cube(a,'#ffcb70',dx,.677,3.91,.053,1.06,.022)
 stamp(a,7,.7,0,.67,3.921,(c,w,h)=>{c.font='italic 56px Georgia';c.fillStyle='#fbd18f';c.textAlign='center';c.fillText(['The Secret Garden','Midnight Tales','Winter Reverie'][j%3],w/2,56)},false)
 }
 shade(stack,0,0,8,.015);return stack
}
export function leaves(g,x,z,s=1){
 let a=group(g,x,.022,z);a.scale.setScalar(s)
 cyl(a,'#d19369',0,1.55,0,2.12,1.52,3.08)
 ring(a,'#e3af85',2.05,2.9,.237);cyl(a,'#412520',0,3.11,0,1.94,1.94,.07)
 let rnd=random(121)
 for(let i=0;i<24;i++){
 let l=group(a,0,3,0);l.rotation.y=i*2.4
 let len=3+rnd()*3.5,geo=new T.PlaneGeometry(1,1,6,22),p=geo.attributes.position
 for(let j=0;j<p.count;j++){let u=p.getX(j)*2,t=p.getY(j)+.5
 p.setXYZ(j,u*Math.sin(PI*t)**.7*1.02,len*t*(1.37-.98*t*(i/28+.43))+.17*Math.abs(u),.15+t*(1.04+i*.16))}
 geo.computeVertexNormals()
 mesh(l,geo,mat(['#1b5841','#528346','#307152','#497c54'][i%4],{side:T.DoubleSide}))
 }
 shade(a,0,0,3.8,.01)
}
export function deskLamp(root,x,z){
 let g=group(root,x,0,z),body=mat('#0f534b',{metalness:.37,roughness:.24}),metal=mat('#daaa60',{metalness:.81,roughness:.2})
 cyl(g,body,0,.35,0,3.21,3.39,.65);ring(g,metal,3.32,.24,.088)
 line(g,metal,[[0,.46,0],[0,7,0],[-.7,12,0],[-3.6,13.8,0],[-6,12,0]],.2)
 let cap=group(g,-6,11.55,0);cap.rotation.z=-.3
 let profile=[[.1,1.29],[1,1.19],[1.6,.27],[2.21,-.31],[3.23,-1.04],[3.4,-1.33]]
 mesh(cap,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),54),body)
 ring(cap,metal,3.4,-1.33,.089)
 cyl(cap,new T.MeshBasicMaterial({color:'#fff6c4'}),0,-1.32,0,3.35,3.35,.04)
 glow(cap,0,-1.45,0,7,'#ffc66d',.81)
 volume(g,new V(-6,11,0),new V(-10,0,0),6)
 let l=new T.PointLight('#ffce86',68,20);l.position.set(-7,9,0);g.add(l)
}
export function desk(stage,writing=false){
 let {scene}=stage,root=group(scene),room=group(root)
 scene.background=new T.Color('#f5d9b0');scene.fog=new T.FogExp2('#f6d5ab',.010)
 sky(root,'#689dd4','#ffdfb4')
 table(root,writing?85:69,54)
 const key=sunlight(root,'#ffdb9f',-16,32,-14,3.24,32)
 root.add(new T.HemisphereLight('#d9eaff','#ffb376',1.1))
 let cup=mug(room,-22,-7,1.2);cup.rotation.y=.91
 pencil(room,21,1,15,1.16)
 pencil(room,23,2.5,14,1.24,'#256e75')
 pencil(room,-19.99,4,10,-1.36,'#a33b29')
 books(room,-22,15,3,1.55,-.33)
 books(room,-5,-17,3,1.42,.11)
 leaves(room,16,-15,1.56)
 deskLamp(room,28,-18)
 let eraser=group(room,15,12.4,-.0);eraser.position.set(14,.67,13.7);eraser.rotation.y=-.29
 cube(eraser,'#f6dfbe',0,0,0,5.65,1.29,2.7,.16)
 cube(eraser,'#ad3633',-.54,0,0,3.69,1.33,2.77,.12)
 stamp(eraser,3.4,1.2,-.52,.676,0,(c,w,h)=>{c.font='bold 112px Georgia';c.fillStyle='#ffe9cd';c.fillText('ERASER',89,178)})
 let kb=group(room,-.5,0,19);kb.rotation.y=.035
 cube(kb,'#efdfc3',0,.48,0,26,.92,8,.37)
 for(let i=0;i<4;i++)for(let j=0;j<13;j++){
 if(i===3&&j>=5&&j<=8)continue
 let wide=i===3&&j===4
 cube(kb,i+j===0?'#b34823':j%4?'#fff1d6':'#e6c79f',wide?0:j*1.94-11.65,1.15,i*1.83-2.71,wide?9.54:1.74,.65,1.68,.115)}
 batch(kb)
 let glass=mat('#b0dadd',{metalness:.44,roughness:.15,transparent:true,opacity:.26,side:T.DoubleSide})
 let jar=cyl(room,glass,25,3,11,2.4,1.96,6);ring(room,glass,2.39,6,.097).material.opacity=.35
 for(let j=0;j<6;j++){let p=pencil(room,25,.5,11+j*.3,PI/2,['#236a62','#ed7740','#ffb23d'][j%3]);p.position.set(24.9,6,11);p.rotation.set(0,j*PI/3,1.37)}
 let wall=group(room,0,0,-31)
 for(let j=-3;j<=3;j++)cube(wall,'#ffebce',j*14,14,0,.68,33,.84)
 for(let j of [0,16,29])cube(wall,'#fff6da',0,j,0,90,.93,1.05)
 for(let s of [-1,1]){let geo=new T.PlaneGeometry(19,35,120,7),p=geo.attributes.position
 for(let j=0;j<p.count;j++)p.setZ(j,.83*Math.sin(p.getX(j)*2.42));geo.computeVertexNormals()
 mesh(wall,geo,mat('#fff1cf',{side:T.DoubleSide}),31*s,15,1)}
 for(let j=0;j<4;j++)volume(room,new V(-26+j*6,28,-29),new V(1+j*6,-1,9),5.5,'#ffce6e',.069)
 const dust=points(root,520,[60,26,46],'#fff8d7',.063);dust.position.y=10
 let steam=[]
 for(let i=0;i<10;i++){let s=glow(root,-22,5,-7,1.7,'#fffde6',.095);steam.push(s)}
 return {root,update(t){dust.rotation.y=t*.015;steam.forEach((s,i)=>{let q=(t*.4+i*.11)%1;s.position.set(-22+.64*Math.sin(t+6*q),4.26+q*5,-7+.36*Math.sin(i));s.scale.setScalar(1.5+q*1.69);s.material.opacity=.17*(1-q)})}}
}
