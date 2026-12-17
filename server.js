import express from 'express'
import { readFileSync } from 'node:fs'
import { randomBytes, createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import * as bd from './bd.js'
import { render, validaNota } from './public/vistes.js'

const partits = JSON.parse(readFileSync(new URL('./data/partits.json', import.meta.url)))
const plantilla = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
const existeix = id => partits.some(p => p.id === id)
const app = express()
app.disable('x-powered-by')
app.use((req, res, next) => {
  res.set('Content-Security-Policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'")
  res.set('X-Content-Type-Options', 'nosniff')
  next()
})
app.use(express.static(fileURLToPath(new URL('./public', import.meta.url))))
app.get('/salut', async (req, res) => {
  await bd.llegeix('salut')
  const commit = process.env.RAILWAY_GIT_COMMIT_SHA || null
  res.set('Cache-Control', 'no-store').json({ ok: true, commit })
})

// Una galeta aleatòria identifica el navegador. A la BD només en desem el resum.
app.use((req, res, next) => {
  res.set('Cache-Control', 'private, no-store')
  let clau = req.headers.cookie?.match(/(?:^|; *)blab=([a-f0-9]{64})(?:;|$)/)?.[1]
  if (!clau) {
    clau = randomBytes(32).toString('hex')
    res.cookie('blab', clau, { httpOnly: true, sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production', maxAge: 90 * 86400000 })
  }
  req.usuari = createHash('sha256').update(clau).digest('hex')
  next()
})

app.get('/', async (req, res) => {
  const dades = { partits, ...await bd.llegeix(req.usuari) }
  const params = new URL(req.originalUrl, 'http://localhost').searchParams
  const html = render(dades, params)
  const json = JSON.stringify(dades).replaceAll('<', '\\u003c')
  res.send(plantilla.replace('<!--DADES-->', () => json).replace('<!--VISTA-->', () => html))
})

app.use('/api', express.json({ limit: '4kb' }), (req, res, next) => {
  if (req.method !== 'GET' && (!req.is('application/json') || req.get('Sec-Fetch-Site') === 'cross-site'))
    return res.sendStatus(403)
  next()
})
const resposta = async (req, res) => res.json(await bd.llegeix(req.usuari))
app.get('/api/quadern', resposta)

app.put('/api/favorits/:partit', async (req, res) => {
  const partit = Number(req.params.partit)
  if (!existeix(partit) || typeof req.body?.actiu !== 'boolean') return res.sendStatus(400)
  await bd.favorit(req.usuari, partit, req.body.actiu)
  await resposta(req, res)
})

app.post('/api/notes', async (req, res) => {
  const { partit, text } = req.body ?? {}
  if (!existeix(partit) || !validaNota(text)) return res.sendStatus(400)
  const resultat = await bd.crea(req.usuari, partit, text.trim())
  if (!resultat.rowCount) return res.sendStatus(409)
  await resposta(req, res)
})

app.put('/api/notes/:id', async (req, res) => {
  if (!validaNota(req.body?.text)) return res.sendStatus(400)
  const resultat = await bd.edita(req.usuari, req.params.id, req.body.text.trim())
  if (!resultat.rowCount) return res.sendStatus(404)
  await resposta(req, res)
})

app.delete('/api/notes/:id', async (req, res) => {
  const resultat = await bd.elimina(req.usuari, req.params.id)
  if (!resultat.rowCount) return res.sendStatus(404)
  await resposta(req, res)
})
app.use((error, req, res, next) => {
  if (error.status === 400 || ['22P02','22003','22021'].includes(error.code)) return res.sendStatus(400)
  if (error.status === 413) return res.sendStatus(413)
  console.error('Error de servidor', error.code)
  res.status(500).send('No s’ha pogut completar la petició.')
})

await bd.preparaBD()
const servidor = app.listen(process.env.PORT || 3000, process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1', () => console.log('Blaugrana Lab en marxa'))
process.on('SIGTERM', () => servidor.close(() => bd.tancaBD()))
