import mysql from 'mysql2/promise'
import { mkdir, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

const { OMDB_API_KEY, DB_HOST, DB_USER, DB_PASSWORD, DB_NAME } = process.env
if (!OMDB_API_KEY) throw new Error('Isi OMDB_API_KEY di .env')

const daftar = process.argv.slice(2)
if (!daftar.length) throw new Error('Tulis minimal satu judul film')

const db = await mysql.createConnection({ host: DB_HOST, user: DB_USER, password: DB_PASSWORD, database: DB_NAME })
await mkdir('uploads', { recursive: true })

for (const cari of daftar) {
  const query = new URLSearchParams({ apikey: OMDB_API_KEY, t: cari, type: 'movie', plot: 'full' })
  const f = await (await fetch(`https://www.omdbapi.com/?${query}`)).json()
  if (f.Response !== 'True') {
    console.log(`Gagal "${cari}": ${f.Error}`)
    continue
  }

  const judul = f.Title.slice(0, 150)
  const tahun = parseInt(f.Year, 10)
  const [ada] = await db.execute('SELECT id FROM film WHERE judul = ? AND tahun = ?', [judul, tahun])
  if (ada.length) {
    console.log(`Sudah ada: ${judul}`)
    continue
  }

  const gambar = f.Poster !== 'N/A' ? await fetch(f.Poster) : null
  if (!gambar?.ok) {
    console.log(`Dilewati, poster tidak tersedia: ${judul}`)
    continue
  }
  const foto = `${randomUUID()}.jpg`
  await writeFile(`uploads/${foto}`, Buffer.from(await gambar.arrayBuffer()))

  await db.execute(
    'INSERT INTO film (judul, tahun, genre, sinopsis, foto) VALUES (?, ?, ?, ?, ?)',
    [judul, tahun, f.Genre.split(',')[0].slice(0, 50), f.Plot, foto],
  )
  console.log(`Masuk: ${judul} (${tahun})`)
}

await db.end()