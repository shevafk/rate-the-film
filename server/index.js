import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import mysql from 'mysql2/promise'
import { mkdirSync } from 'node:fs'
import { unlink } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
})

mkdirSync('uploads', { recursive: true })
const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }
const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads',
    filename: (req, file, cb) => cb(null, randomUUID() + ext[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, Object.hasOwn(ext, file.mimetype)),
})

const app = express()
app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())
app.use('/uploads', express.static('uploads'))

const SECRET = process.env.JWT_SECRET
if (!SECRET || SECRET.length < 32) throw new Error('Isi JWT_SECRET di .env (minimal 32 karakter)')

const sesi = (u) => ({
  token: jwt.sign({ id: u.id }, SECRET, { expiresIn: '1d' }),
  user: { id: u.id, username: u.username, role: u.role },
})

// Peran selalu dibaca dari database, bukan dari kiriman browser
async function wajibLogin(req, res, next) {
  try {
    const { id } = jwt.verify((req.headers.authorization ?? '').replace('Bearer ', ''), SECRET)
    const [[user]] = await db.execute('SELECT id, username, role FROM users WHERE id = ?', [id])
    if (!user) throw new Error()
    req.user = user
    next()
  } catch {
    res.status(401).json({ error: 'Silakan login dulu.' })
  }
}
const wajibAdmin = [wajibLogin, (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Khusus admin.' })]
app.post('/api/daftar', async (req, res) => {
  const { username, password } = req.body ?? {}
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  if (!/^\w{3,40}$/.test(username ?? '') || typeof password !== 'string' || password.length < 8 || password.length > 72) {
    return res.status(400).json({ error: 'Username 3-40 huruf/angka/_, password 8-72 karakter.' })
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Email wajib diisi dengan format yang benar.' })
  }
  try {
    const [h] = await db.execute(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, await bcrypt.hash(password, 10)],
    )
    res.status(201).json(sesi({ id: h.insertId, username, role: 'user' }))
  } catch (err) {
    if (err.code !== 'ER_DUP_ENTRY') throw err
    res.status(409).json({ error: 'Username atau email sudah dipakai.' })
  }
})

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body ?? {}
  const [[u]] = await db.execute('SELECT * FROM users WHERE username = ?', [String(username ?? '')])
  if (!u || !(await bcrypt.compare(String(password ?? ''), u.password_hash))) {
    return res.status(401).json({ error: 'Username atau password salah.' })
  }
  res.json(sesi(u))
})

app.get('/api/film', async (req, res) => {
  const [films] = await db.query('SELECT * FROM film ORDER BY id DESC')
  // Nilai admin dihitung sebagai "kritikus", nilai user sebagai "penonton"
  const [ulasan] = await db.query(`SELECT u.id, u.film_id, u.nilai, u.komentar, us.username AS nama,
    IF(us.role = 'admin', 'kritikus', 'penonton') AS tipe
    FROM ulasan u JOIN users us ON us.id = u.user_id ORDER BY u.id DESC`)
  res.json(films.map((f) => ({ ...f, ulasan: ulasan.filter((u) => u.film_id === f.id) })))
})

const hapusFoto = (nama) => nama && unlink(`uploads/${nama}`).catch(() => {})

async function simpanFilm(req, res) {
  const { judul, tahun, genre, sinopsis } = req.body ?? {}
  const id = req.params.id
  const baru = req.file?.filename
  try {
    const [[lama]] = id ? await db.execute('SELECT foto FROM film WHERE id = ?', [id]) : [[null]]
    if (!judul || !tahun || !genre || !sinopsis || (id ? !lama : !baru)) {
      await hapusFoto(baru)
      return res.status(400).json({ error: 'Lengkapi data film dan foto.' })
    }
    const data = [judul, Number(tahun), genre, sinopsis, baru ?? lama.foto]
    if (id) {
      await db.execute('UPDATE film SET judul=?, tahun=?, genre=?, sinopsis=?, foto=? WHERE id=?', [...data, id])
      if (baru) await hapusFoto(lama.foto)
      return res.json({ id: Number(id) })
    }
    const [h] = await db.execute('INSERT INTO film (judul, tahun, genre, sinopsis, foto) VALUES (?, ?, ?, ?, ?)', data)
    res.status(201).json({ id: h.insertId })
  } catch (err) {
    await hapusFoto(baru)
    throw err
  }
}
app.post('/api/film', wajibAdmin, upload.single('foto'), simpanFilm)
app.put('/api/film/:id', wajibAdmin, upload.single('foto'), simpanFilm)

app.delete('/api/film/:id', wajibAdmin, async (req, res) => {
  const [[film]] = await db.execute('SELECT foto FROM film WHERE id = ?', [req.params.id])
  await db.execute('DELETE FROM film WHERE id = ?', [req.params.id])
  await hapusFoto(film?.foto)
  res.json({ ok: true })
})

app.post('/api/film/:id/ulasan', wajibLogin, async (req, res) => {
  const n = Number(req.body?.nilai)
  const komentar = String(req.body?.komentar ?? '').slice(0, 1000)
  if (!Number.isInteger(n) || n < 1 || n > 10) return res.status(400).json({ error: 'Nilai harus 1-10.' })
  await db.execute(
    `INSERT INTO ulasan (film_id, user_id, nilai, komentar) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE nilai = VALUES(nilai), komentar = VALUES(komentar)`,
    [req.params.id, req.user.id, n, komentar],
  )
  res.json({ ok: true })
})

app.delete('/api/ulasan/:id', wajibAdmin, async (req, res) => {
  await db.execute('DELETE FROM ulasan WHERE id = ?', [req.params.id])
  res.json({ ok: true })
})

app.use((err, req, res, next) => {
  console.error(err)
  const besar = err.code === 'LIMIT_FILE_SIZE'
  res.status(besar ? 400 : 500).json({ error: besar ? 'Ukuran foto maksimal 2 MB.' : 'Server bermasalah, cek terminal.' })
})

app.listen(4000, () => console.log('API jalan di http://localhost:4000'))
