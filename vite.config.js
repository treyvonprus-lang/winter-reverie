export default {
  plugins:[{
    name:'winter-route-hints',
    transformIndexHtml(html,ctx){
      if(!ctx.bundle)return html
      const files=Object.values(ctx.bundle)
      const assets={}
      for(const [page,name] of Object.entries({book:'book',ride:'ride',globe:'main',gift:'main',game:'App'})){
        const found=new Set()
        function add(c){
          if(!c||found.has(c.fileName))return
          found.add(c.fileName)
          for(const css of c.viteMetadata?.importedCss||[])found.add(css)
          for(const dep of c.imports||[])add(ctx.bundle[dep])
        }
        add(files.find(c=>c.type==='chunk'&&c.name===name))
        assets[page]=[...found].map(s=>'./'+s)
      }
      const boot='window.snowAssets='+JSON.stringify(assets)+';for(const url of window.snowAssets[new URLSearchParams(location.search).get("scene")||"book"]||[]){if(!url.endsWith(".js"))continue;const hint=document.createElement("link");hint.rel="modulepreload";hint.href=url;document.head.append(hint)}'
      return html.replace('</head>','<script>'+boot+'</script></head>')
    }
  }],
  server: { fs: { deny: ['**/*.sqlite*', '**/.env*', '**/.git/**', '**/*.pem', '**/*.key'] } },
  optimizeDeps: {
    include: [
      '@dimforge/rapier3d-compat',
      '@mediapipe/tasks-vision',
      'react',
      'react-dom/client',
      'socket.io-client',
      'konva',
      'react/jsx-runtime',
    ],
  },
  build: { chunkSizeWarningLimit: 2700 },
}
