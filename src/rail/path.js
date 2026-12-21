import {Vector3 as V, CatmullRomCurve3, Quaternion, Matrix4, MathUtils} from 'three'
const {sin,cos,PI,hypot}=Math
export const clamp=MathUtils.clamp
export const start=[0,0.19,0],end=[1,.19,0]
export function example(n=0) {
 const k=(n%7)*.06
 return [start,[.08,.24,0],[.207,.78-k,-.13],[.28,.67-k,-.08],[.36,.24,.14],[.47,.21,.28],[.555,.50,.14],[.51,.755,.04],[.448,.59,-.13],[.49,.31,-.19],[.64,.18,-.1],[.8,.61+k*.44,.11],[.934,.25,0],end].map(p=>[...p])
}
export function randomPath(){
 let arr=[start],n=3+Math.floor(Math.random()*4)
 for(let i=0;i<n;i++){let x=(i+.48)/n,y=.53+Math.random()*.39
 if(i>0&&Math.random()<.42){arr.push([x+.05,.44,.2],[x,y,.09],[x-.05,.53,-.17],[x,.24,-.23])}else arr.push([x,y,Math.random()*.64-.32])
 if(i<n-1)arr.push([(i+1)/n,.08+Math.random()*.2,Math.random()*.5-.25])}
 return [...arr,end].map(a=>[...a])
}
// Ramer–Douglas–Peucker 保留手绘拐点，不假设横坐标单调。以纸面纵横比衡量误差。
const flat=([x,y])=>new V(x,y*.5,0)
function simplify(points,tol){
 let a=flat(points[0]),ab=flat(points.at(-1)).sub(a),i=0,m=tol
 for(let j=1;j<points.length-1;j++){
 let q=flat(points[j]).sub(a),d=q.addScaledVector(ab,-clamp(q.dot(ab)/(ab.lengthSq()||1),0,1)).length()
 if(d>m){m=d;i=j}}
 if(!i)return [points[0],points.at(-1)]
 return [...simplify(points.slice(0,i+1),tol).slice(0,-1),...simplify(points.slice(i),tol)]
}
export function finish(stroke){
 let pts=stroke.map(([x,y,z=0])=>[clamp(x,0,1),clamp(y,.016,.984),clamp(z,-1,1)])
 if(!pts.length)return example()
 if(flat(pts[0]).distanceTo(flat(start))<.038)pts.shift()
 if(pts.length&&flat(pts.at(-1)).distanceTo(flat(end))<.034)pts.pop()
 pts=[start,...pts,end]
 let tol=.005,keys=simplify(pts,tol)
 while(keys.length>76){tol*=1.3;keys=simplify(pts,tol)}
 return keys.map(p=>[...p])
}
export function validate(points){
 return Array.isArray(points)&&points.length>=2&&points.length<=96&&points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=1&&p[1]>=0&&p[1]<=1&&Math.abs(p[2])<=1)
}
const up=new V(0,1,0),X=new V(1,0,0)
const spline=pts=>{let c=new CatmullRomCurve3(pts,false,'centripetal');c.arcLengthDivisions=1400;return c}
// 先重新按长度采样，在交叉点周围扩散深度修正，保留侧视投影。
export function route(points){
 let path=spline(points.map(([x,y,z])=>new V((x-.5)*30,.54+13*y,z*6)))
 let a=path.getSpacedPoints(clamp(Math.ceil(path.getLength()/.33),64,520))
 let last=a.length-1
 a.forEach((p,i)=>p.z+=Math.sin(PI*i/last)*Math.sin(i/last*PI*3.5)*2.6)
 const step=path.getLength()/last
 for(let it=0;it<10;it++){
 let shift=new Float32Array(a.length),changed=false
 for(let i=0;i<a.length;i++)for(let j=i+Math.ceil(2.65/step);j<a.length;j++){
 let b=a[i],c=a[j],r=1.64,d=b.distanceTo(c)
 if(d>r)continue
 let delta=(r-d)*.55*(b.z>=c.z?1:-1);changed=true
 for(let k=-7;k<=7;k++){
 let s=delta*(.5+.5*cos(k*PI/8))
 if(Math.abs(shift[i+k])<Math.abs(s))shift[i+k]=s
 if(Math.abs(shift[j+k])<Math.abs(s))shift[j+k]=-s}}
 if(!changed)break
 a.forEach((p,i)=>p.z+=shift[i])
 }
 // 平滑极小手抖产生的局部尖角，保证双轨不在发卡弯折返穿插
 for(let pass=0;pass<5;pass++)a=a.map((p,i)=>!i||i===last?p:p.clone().lerp(a[i-1].clone().lerp(a[i+1],.5),.38))
 path=spline(a)
 let length=path.getLength(),n=clamp(Math.ceil(length/.09),300,2600),samples=path.getSpacedPoints(n)
 let tangents=samples.map((_,i)=>path.getTangentAt(i/n))
 const frames=[]
 let right=tangents[0].clone().cross(up)
 if(right.length()<.01)right=tangents[0].clone().cross(X)
 right.normalize()
 const turn=new Quaternion()
 for(let i=0;i<=n;i++){
 let t=tangents[i]
 if(i)right.applyQuaternion(turn.setFromUnitVectors(tangents[i-1],t))
 right.addScaledVector(t,-t.dot(right)).normalize()
 let change=tangents[Math.min(n,i+10)].clone().sub(tangents[Math.max(0,i-10)])
 let bank=clamp(-change.dot(right)*.67,-.7,.7),r=right.clone().applyAxisAngle(t,bank),u=r.clone().cross(t)
 // 局部 -Z 为行进方向。平行移动标架在回环顶端仍连续。
 frames.push({p:samples[i],r,u,t,q:new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(r,u,t.clone().negate())),bank})
 }
 function at(s){
 let f=clamp(s,0,1)*n,i=Math.min(n-1,Math.floor(f)),k=f-i,b=frames[i],c=frames[i+1]
 let q=b.q.clone().slerp(c.q,k)
 return {p:b.p.clone().lerp(c.p,k),q,u:up.clone().applyQuaternion(q),r:X.clone().applyQuaternion(q),t:new V(0,0,-1).applyQuaternion(q)}
 }
 return {length,n,at,frames,points,path}
}
// 时间步长限制为 1/120，重力、链牵引、阻力与站台制动都随当前轨道变化。
export function advance(train,track,dt){
 while(dt>1e-6&&train.s<1){
 let h=Math.min(dt,1/120),t=track.frames[Math.round(train.s*track.n)].t
 let a=-9.81*t.y-.011*train.v**2-.18
 if(train.v<5.6)a+=Math.max(0,5.6-train.v)*4.9+Math.max(0,t.y)*9.81
 if(train.s>.965)a-=train.v**2*.22
 train.v=clamp(train.v+h*a,2.65,23);train.s=Math.min(1,train.s+h*train.v/track.length);dt-=h
 }
 return train
}

