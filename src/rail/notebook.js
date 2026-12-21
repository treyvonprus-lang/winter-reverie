import * as T from 'three'
import {group,cube,ball,mat,mesh,cyl,ring,line,texture,batch,shade} from '../models.js'
import {PI,V,random,clamp} from '../studio.js'
import {start,end} from './path.js'
export const W=36,H=20,uv=([x,y])=>[3+30*x,16.5-13*y]
export function grid(c){
 const rnd=random()
 c.fillStyle='#fffae9';c.fillRect(0,0,W,H)
 for(let i=0;i<52000;i++){
 c.fillStyle=rnd()<.5?'#9b805612':'#7e54240b'
 c.fillRect(rnd()*W,rnd()*H,.012+rnd()*.07,.019)}
 for(let i=1;i<72;i++){
 c.lineWidth=i%4?.011:.019;c.strokeStyle=i%4?'#718d991f':'#53778734'
 let x=i*.5;c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.moveTo(0,x);c.lineTo(W,x);c.stroke()}
 c.strokeStyle='#c2645c6b';c.lineWidth=.033;c.beginPath();c.moveTo(1.64,0);c.lineTo(1.64,H);c.stroke()
 c.fillStyle='#143f52';c.font='bold .72px SimSun,serif';c.fillText('一笔画过山车',2.62,1.98)
 c.font='italic .45px Georgia';c.fillStyle='#bc5432';c.fillText('The Little Coaster',8.18,1.92)
 c.font='.34px Georgia';c.textAlign='right';c.fillStyle='#63767c';c.fillText('WINTER REVERIE     /     01',33.55,1.87);c.textAlign='left'
 // 手绘的山脊、云朵和信号旗留在边缘，不遮挡轨迹线
 function doodle(x,y,r){
 c.save();c.translate(x,y);c.scale(r,r);c.lineWidth=.034;c.strokeStyle='#5c87998c'
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-.7,-.08,-.4,-.7,.13,-.58);c.bezierCurveTo(.34,-1.5,1.44,-1.47,1.54,-.57);c.bezierCurveTo(2,-.75,2.51,-.07,1.89,0);c.closePath();c.stroke();c.restore()}
 doodle(4,5,.97);doodle(26,4,.83);doodle(29,6,.55);doodle(17,5.6,.88);doodle(31,10,.76)
 c.lineWidth=.029;c.strokeStyle='#31586e88';c.beginPath()
 for(let i=0;i<130;i++){let x=2.4+i*.25,y=17.66-.61*Math.sin(i*.26)-.35*Math.sin(i*.51)-.2*rnd();c.lineTo(x,y)}
 c.stroke()
 for(let i=0;i<29;i++){
 let x=3+rnd()*30,y=18.83-rnd()*.49,h=.16+rnd()*.4;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-2*h);c.moveTo(x-h*.57,y-h*.36);c.lineTo(x,y-2*h);c.lineTo(x+h*.57,y-h*.36);c.closePath();c.stroke()}
}
function flags(c){
 for(let [x,y] of [uv(start),uv(end)]){
 let left=x<6
 c.save();c.translate(x,y);c.strokeStyle='#203942';c.lineWidth=.056;c.beginPath();c.moveTo(0,0);c.lineTo(0,-2.45);c.stroke()
 let red=left?'#148265':'#ca4931'
 c.fillStyle=red;c.beginPath();c.moveTo(0,-2.45);c.lineTo(1.05,-2.11);c.lineTo(0,-1.76);c.fill()
 c.fillStyle='white';c.beginPath();c.arc(0,0,.268,0,PI*2);c.fill();c.strokeStyle=red;c.lineWidth=.09;c.stroke()
 c.fillStyle=red;c.font='bold .49px Microsoft YaHei';c.textAlign='center';c.fillText(left?'起点':'终点',.03,.98)
 c.restore()}
}
export function notebook(){
 let root=group(),pad=group(root),binding=group(root)
 const leaf=mat('#f4dfb9'),ink=mat('#124250',{roughness:.82}),brass=mat('#977047',{metalness:.83,roughness:.36})
 cube(pad,ink,0,.104,.01,36.48,.2,20.46,.09)
 for(let j=0;j<8;j++)cube(pad,j%2?leaf:'#ecdaae',Math.sin(j)*.04,.21+j*.043,Math.sin(j*5)*.044,W,.043,H,.02)
 let map=texture(2160,1200,()=>{}),staticSheet=texture(2160,1200,c=>{c.scale(60,60);grid(c)})
 const paper=mesh(root,new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map,toneMapped:false}),0,.561,0);paper.rotation.x=-PI/2
 for(let i=0;i<22;i++)for(let offset of [0,.115]){
 let x=-16.8+i*1.6+offset;let a=ring(binding,brass,.587,.36,.053);a.position.set(x,.39,-9.82);a.rotation.set(0,PI/2,0)
 cyl(binding,'#392b23',x,.568,-9.27,.108,.108,.02,14)
 shade(binding,x+.076,-9.27,.43,.585)}
 batch(binding)
 cube(root,'#af382f',12,.178,10.74,.94,.064,2.93,.024).rotation.y=.09
 function draw(points,track,selected=-1,sketch=false){
 let ctx=map.image.getContext('2d');ctx.drawImage(staticSheet.image,0,0)
 ctx.save();ctx.scale(60,60);ctx.lineCap='round';ctx.lineJoin='round'
 let path=track&&!sketch?track.frames.map(f=>[18+f.p.x,17.04-f.p.y]):points.map(uv)
 if(path.length>1){
 for(let k=0;k<3;k++){
 ctx.lineWidth=k?.045:.13;ctx.strokeStyle=k?'#af352bc0':'#e6533eea'
 ctx.beginPath();for(let [i,p] of path.entries())ctx.lineTo(p[0],p[1]+k*Math.sin(i*.54)*.022);ctx.stroke()}
 if(sketch){
 const [x,y]=path.at(-1)
 ctx.save();ctx.setLineDash([.16,.15]);ctx.strokeStyle='#6f807d';ctx.lineWidth=.05
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(...uv(end));ctx.stroke();ctx.restore()
 ctx.save();ctx.translate(x,y);ctx.rotate(.5);ctx.fillStyle='#db4534'
 ctx.fillRect(-.122,-1.22,.244,.9);ctx.beginPath();ctx.moveTo(-.122,-.33);ctx.lineTo(.122,-.33);ctx.lineTo(0,0);ctx.fillStyle='#69462e';ctx.fill();ctx.restore()
 }
 if(!sketch&&selected<0){
 for(let i=3;i<path.length-4;i+=Math.max(3,Math.round(.43*track.n/track.length))){
 let [x,y]=path[i],[a,b]=path[i+1],angle=Math.atan2(b-y,a-x)
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.strokeStyle='#163847a6';ctx.lineWidth=.05;ctx.beginPath();ctx.moveTo(0,-.157);ctx.lineTo(0,.157);ctx.stroke();ctx.restore()}}}
 if(selected>=0)points.slice(1,-1).forEach((p,j)=>{let [x,y]=uv(p);ctx.fillStyle=j+1===selected?'#cc4f27':'#fff8de';ctx.beginPath();ctx.arc(x,y,.218,0,PI*2);ctx.fill();ctx.strokeStyle='#ab4830';ctx.stroke()})
 flags(ctx);ctx.restore();map.needsUpdate=true
 }
 function pick(hit,e){let intersection=hit(e,[paper])[0];if(!intersection)return null
 return [clamp((intersection.uv.x*W-3)/30,0,1),clamp((intersection.uv.y*H-3.5)/13,0,1),0]}
 return {root,draw,pick,paper,map}
}
export function pencil(root,x,z,len,angle,color='#e7a32e'){
 let g=group(root,x,.386,z);g.rotation.y=angle
 let body=group(g);body.rotation.z=-PI/2
 const gold=mat('#e3b967',{metalness:.7,roughness:.27})
 cyl(body,color,0,0,0,.335,.335,len,6)
 cyl(body,'#e4bd89',0,len*.5+.63,0,.062,.34,1.26,18)
 cyl(body,'#20232a',0,len*.5+1.41,0,.006,.062,.3,12)
 cyl(body,gold,0,-len*.5-.49,0,.35,.35,.99)
 for(let i of [0,1,2,3])ring(body,gold,.35,-len*.5-.16-i*.22,.022)
 cyl(body,'#e27765',0,-len*.5-1.38,0,.32,.32,.8,32)
 ball(body,'#e27765',0,-len*.5-1.78,0,.319,.071,.319)
 let print=texture(1024,86,(c,w,h)=>{c.fillStyle='#46290d';c.font='bold 58px Georgia';c.fillText('✦   REVERIE    •    DRAWING    HB',25,65)})
 let logo=mesh(g,new T.PlaneGeometry(7,.25),new T.MeshBasicMaterial({map:print,transparent:true}),-1,.345,0);logo.rotation.x=-PI/2
 shade(g,0,0,1,-.36).scale.set(len,.7,1);return g
}
