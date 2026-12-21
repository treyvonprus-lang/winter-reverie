import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { createServer as vite, preview } from 'vite'
import { rooms } from './rooms.mjs'
const port = Number(process.env.PORT || 5173),
  prod = process.argv.includes('--prod')
let app, server
if (prod) {
  app = await preview({ preview: { port, host: true, strictPort: true } })
  server = app.httpServer
} else {
  server = createServer((req, res) => app.middlewares(req, res))
  app = await vite({ server: { middlewareMode: true, hmr: { server } } })
}
rooms(new Server(server, { maxHttpBufferSize: 786432 }))
if (!prod) server.listen(port, '0.0.0.0')
console.log('Noël  http://localhost:' + port)
