import * as T from 'three'
import {group,mesh,mat,cube,cyl,ball,line,texture,ring,glow,batch} from '../models.js'
import {PI,tau,V,random,clamp} from '../studio.js'
// 椭圆截面沿脊椎放样，顶点着色控制背腹分界。尾柄向后逐渐增加摆幅。
function foil(root,material,outline,thickness,offset){
 let interpolator=new T.CatmullRomCurve3(outline.map(p=>new V(...p)))
 let geo=new T.PlaneGeometry(1,1,18,32),pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){let a=i%19*tau/18,t=Math.floor(i/19)/32,p=interpolator.getPoint(t),k=Math.sin(t*PI)**.74
 pos.setXYZ(i,p.x+Math.cos(a)*thickness*k,p.y+Math.sin(a)*thickness*k*.18,p.z)}
 geo.computeVertexNormals();material.side=T.DoubleSide
 return mesh(root,geo,material,...offset)
}
export function cetacean(root,shark=false){
 let g=group(root),skin=mat('#ffffff',{vertexColors:true,side:T.DoubleSide,roughness:.49}),rnd=random(),fin=mat(shark?'#327184':'#dde8f1'),back=new T.Color(shark?'#276181':'#bdcde7'),belly=new T.Color('#fff7e8')
 let profile=shark?[[-1,.04,.23],[-.88,.175,.25],[-.51,.216,.246],[-.21,.201,.195],[.27,.128,.102],[.7,.036,.038],[.93,.028,.012],[1,.003,.005]]:[[-1,.043,.07],[-.91,.201,.215],[-.68,.302,.25],[-.32,.29,.22],[.11,.226,.179],[.62,.085,.087],[.94,.025,.041],[1,.003,.004]]
 let curve=new T.CatmullRomCurve3(profile.map(p=>new V(...p)))
 let geo=new T.PlaneGeometry(1,1,64,112),pos=geo.attributes.position,colors=[]
 for(let j=0;j<pos.count;j++){
 let a=j%65*tau/64,t=Math.floor(j/65)/112,{x,y,z}=curve.getPoint(t),b=Math.cos(a),c=Math.sin(a)
 pos.setXYZ(j,x,b*y+.036*Math.cos(x*PI),c*z)
 let color=back.clone().lerp(belly,clamp((-b-.12+Math.sin(x*7)*.08)*7,0,1))
 if(shark&&b>-.24){let spots=Math.sin(a*16+t*6)*Math.cos(t*133)
 if(spots>.53)color.lerp(belly,.79);if(Math.sin(t*65)>.965)color.lerp(belly,.27)}
 if(!shark&&b<-.27&&x<.17)color.multiplyScalar(.91+.095*Math.cos(a*29))
 colors.push(...color.toArray())
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 let body=mesh(g,geo,skin),base=pos.array.slice()
 let tail=group(g,.928,-.025,0)
 for(let s of [-1,1]){
 let y=shark?-.005:-.042
 ball(g,'#0e2934',shark?-.842:-.695,y-.02,s*(shark?.245:.246),.023,.021,.014)
 ball(g,'#ffffff',shark?-.846:-.7,y-.013,s*(shark?.258:.258),.0055)
 line(g,'#657683',[[-.973,-.064,0],[-.941,-.092,.154*s],[-.839,-.116,.211*s],[-.756,-.113,.23*s]],.0045)
 foil(g,fin,[[0,0,0],[.068,-.058,.13*s],[.22,-.14,.36*s],[.48,-.13,.54*s]],.115,[-.39,-.049,.136*s])
 let a=foil(tail,fin,[[0,0,0],[.057,0,.089*s],[.118,.039,.206*s],[.245,.081,.349*s]],.101,[0,0,0])
 if(shark)a.rotation.x=-PI/2
 }
 let top=foil(g,fin,[[0,0,0],[.047,0,.055],[.103,.01,shark?.225:.122]],.096,[.12,.168,0]);top.rotation.x=-PI/2
 function update(t){
 let swing=Math.sin(t*1.8)*.156
 for(let i=0;i<pos.count;i++){let x=base[i*3],a=Math.max(0,x+.24)**2*swing
 if(shark)pos.setZ(i,base[i*3+2]+a);else pos.setY(i,base[i*3+1]+a)}
 pos.needsUpdate=true
 if(shark){tail.position.z=swing*1.36;tail.rotation.y=-swing*1.84}else{tail.position.y=-.025+swing*1.36;tail.rotation.z=swing*1.84}}
 return {g,update}
}
export function fishSchool(root,n){
 let rnd=random(87),agents=[],skins=mat('#b1f9ff',{metalness:.5,roughness:.22})
 let body=new T.InstancedMesh(new T.SphereGeometry(1,12,7),skins,n),tails=new T.InstancedMesh(new T.ConeGeometry(.09,.2,4),skins,n)
 root.add(body,tails);body.frustumCulled=tails.frustumCulled=false
 const dummy=new T.Object3D()
 for(let i=0;i<n;i++)agents.push([rnd()*tau,rnd()*4,rnd()*3.6,rnd()*.57+.3])
 return (t,car)=>{
 for(let [i,[a,h,l,s]] of agents.entries()){
 let q=.26*t+.019*i+(i%3)*tau/3,r=7.7+l+Math.sin(a)*2.31
 dummy.position.set(Math.cos(q)*r,2+h+Math.cos(t*.35+a)+2.2*(i%3),Math.sin(q)*r+Math.sin(a))
 let d=dummy.position.clone().sub(car)
 if(d.length()<3.6)dummy.position.addScaledVector(d.normalize(),3.6-d.length())
 dummy.rotation.set(0,-q,0);dummy.scale.set(.039*s,.1*s,.342*s);dummy.updateMatrix();body.setMatrixAt(i,dummy.matrix)
 dummy.translateZ(-s*.335);dummy.rotateX(PI/2);dummy.rotateZ(Math.sin(t*9+i)*.4);dummy.scale.set(.39*s,1.31*s,1.42*s);dummy.updateMatrix();tails.setMatrixAt(i,dummy.matrix)
 }body.instanceMatrix.needsUpdate=tails.instanceMatrix.needsUpdate=true}
}
export function rayFish(root){
 let g=group(root)
 const wing=new T.PlaneGeometry(2,2,50,26),p=wing.attributes.position
 for(let i=0;i<p.count;i++){
 let u=p.getX(i),v=p.getY(i)
 p.setXYZ(i,u,Math.sin((v+1)*1.57)*.19*(1-Math.abs(u)),v*.68*(1-Math.abs(u)**.87)-Math.abs(u)*.4)}
 wing.computeVertexNormals();mesh(g,wing,mat('#295468',{side:T.DoubleSide}))
 line(g,'#37758a',[[0,0,-.62],[.08,.07,-1.1],[.25,-.09,-1.95]],.012)
 for(let i of [-1,1])line(g,'#83b4cb',[[.21*i,.02,.39],[.17*i,.047,.61],[.21*i,.11,.73]],.038)
 let save=p.array.slice()
 return {g,update(t){for(let i=0;i<p.count;i++)p.setY(i,save[3*i+1]+Math.sin(2*t-Math.abs(p.getX(i)))*p.getX(i)**2*.48);p.needsUpdate=true}}
}
export function turtle(root){
 let g=group(root)
 ball(g,'#536e46',0,0,0,.83,.344,1.17);ball(g,'#e9d890',0,-.109,0,.781,.235,1.1)
 for(let i=0;i<8;i++)ball(g,'#728243',.46*Math.cos(i*PI/4),.222,.68*Math.sin(i*PI/4),.196,.079,.245)
 ball(g,'#98a457',0,-.024,1.18,.242,.234,.354)
 for(let s of [-1,1]){
 ball(g,'#132024',.185*s,.046,1.337,.045)
 foil(g,mat('#849e66'),[[0,0,0],[.12,0,.41*s],[.57,-.21,1.09*s]],.258,[-.01,0,0]).rotation.y=-PI/2
 ball(g,'#95ad60',s*.64,-.094,-.817,.196,.089,.358).rotation.y=-.65*s}
 return g
}
