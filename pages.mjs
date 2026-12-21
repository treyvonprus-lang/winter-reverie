import {build} from 'vite'
import {readFile,writeFile,copyFile} from 'node:fs/promises'
await build({base:'./',build:{outDir:'pages'}})
const file='pages/index.html'
await writeFile(file,(await readFile(file,'utf8')).replace('<head>','<head><script>window.winterStatic=true</script>'))
await writeFile('pages/.nojekyll','')

// Provide the file-protocol entry in every Pages export.
await import('./make-portable.mjs')
await copyFile('Winter-Reverie.html','pages/Winter-Reverie.html')
const html=await readFile(file,'utf8')
const guarded=html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g,(_,url)=>'<script type="module">if(location.protocol!=="file:") import('+JSON.stringify(url)+')</script>').replace('for(const url of window.snowAssets','if(location.protocol!=="file:")for(const url of window.snowAssets')
await writeFile(file,guarded)
