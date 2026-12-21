// 多次双击启动脚本时复用本站服务，端口被其他程序占用时才换端口。
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {networkInterfaces} from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
async function running(port){
  try{ const res=await fetch('http://127.0.0.1:'+port+'/',{signal:AbortSignal.timeout(1900)})
    return res.ok && (await res.text()).includes('name="app-id" content="winter-reverie"')
  }catch{return false}
}
function free(port){
 return new Promise(ok=>{
 let s=createServer()
 s.once('error',()=>ok(false))
 s.listen(port,'0.0.0.0',()=>s.close(()=>ok(true)))
 })
}
function show(port){
 const address='http://localhost:'+port+'/'
 console.log(address)
 for(const [k,rows] of Object.entries(networkInterfaces()))if(!/wsl|virtual|docker/i.test(k))for(const row of rows){
 if(!row.internal&&row.family==='IPv4')console.log('LAN   http://'+row.address+':'+port+'/')}
 if(!process.argv.includes('--check'))spawn('explorer.exe',[address],{windowsHide:true,detached:true,stdio:'ignore'}).unref()
}
const start=Number(process.env.PORT||5173)
let found=false
for(let port=start;port<start+12;port++){
 if(await running(port)){show(port);found=true;break}
 if(!await free(port))continue
 process.env.PORT=String(port)
 await import('./server.mjs')
 for(let i=0;i<36;i++){
   if(await running(port)){show(port);found=true;break}
   await delay(350)
 }
 break
}
if(!found)throw Error('Could not start Winter Reverie. Open Winter-Reverie.html for the offline edition.')
