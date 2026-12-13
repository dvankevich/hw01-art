// Entry point for `npm start`: makes the production server (server.js) listen.
// Kept separate so that importing server.js (e.g. in tests) never starts a server.
import { createAppServer, DIST_DIR } from './server.js'

const PORT = Number(process.env.PORT) || 3000

createAppServer().listen(PORT, () => {
  console.log(`Serving ${DIST_DIR} on http://localhost:${PORT}`)
})
