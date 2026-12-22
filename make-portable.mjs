// 离线版将模块、字体、插画和原版游园会打进同一个 HTML。只在浏览器本地读取文件。
import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
const data = async (path) => (await readFile(path)).toString('base64')
const result = await build({
  entryPoints: ['src/entry.js'],
  bundle: true,
  outfile: 'app.js',
  write: false,
  format: 'iife',
  target: 'es2022',
  minify: true,
  charset: 'utf8',
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.woff2': 'dataurl', '.woff': 'dataurl' },
  external: ['/night.png'],
  plugins: [
    {
      name: 'local-controls',
      setup(b) {
        b.onResolve({ filter: /^\.\/hands$/ }, () => ({ path: 'none', namespace: 'offline' }))
        b.onLoad({ filter: /.*/, namespace: 'offline' }, () => ({
          contents: 'export const hands=()=>{throw Error("请用完整版开启手势")}',
        }))
      },
    },
  ],
})
let js = result.outputFiles.find((f) => f.path.endsWith('.js')).text
let css = result.outputFiles.find((f) => f.path.endsWith('.css')).text
// 文件页使用内嵌资源，避免 file:// 的跨域限制与 CSS 资源请求。
const bootstrap = `
function asset(b64,type){return URL.createObjectURL(new Blob([Uint8Array.from(atob(b64),x=>x.charCodeAt(0))],{type}))}
window.winterNight=asset('${await data('public/night.png')}','image/png')
if(new URLSearchParams(location.search).get('scene')==='game'||new URLSearchParams(location.search).has('room')){window.portraits=${JSON.stringify(Object.fromEntries(await Promise.all(JSON.parse(await readFile('src/detective/studies.json','utf8')).map(async c=>[c.illustration,"data:image/webp;base64,"+await data('public'+c.illustration)]))))}
window.inkAssets={${(await Promise.all(['folk', 'people', 'story', 'pals'].map(async (key) => key + ":asset('" + (await data('public/detective/' + key + '.png')) + "','image/png')"))).join(',')}}
}if(new URLSearchParams(location.search).get('scene')==='park')window.winterClassic=new TextDecoder().decode(Uint8Array.from(atob('${await data('public/classic.html')}'),x=>x.charCodeAt(0)))
document.body.style.backgroundImage='url('+window.winterNight+')'
`
css = css.replaceAll('/night.png', 'data:,')
let html = (await readFile('index.html', 'utf8'))
  .replace(/<script id="local-view">[\s\S]*?<\/script>/, '')
  .replace(/\s*<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>/g, '')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script type="module" id="online-app">[\s\S]*?<\/script>/,
    () => '<script>' + bootstrap + '\n;' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
const file = resolve('Winter-Reverie.html')
await writeFile(file, html)
console.log(file, Math.ceil(Buffer.byteLength(html) / 1024) + ' KiB')
