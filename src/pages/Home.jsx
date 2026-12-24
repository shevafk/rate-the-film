import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { API, useFilms, skor, getSesi, keluar } from './db.js'
import Score from './Score.jsx'
import MovieDetail from './MovieDetail.jsx'
import FilmForm from './FilmForm.jsx'
import Auth from './Auth.jsx'
import './pages.css'

export default function Home() {
  const [params] = useSearchParams()
  const user = getSesi()?.user
  const id = Number(params.get('film'))
  const admin = user?.role === 'admin'

  let isi = <FilmList />
  if (params.has('masuk')) isi = <Auth />
  else if (admin && params.has('tambah')) isi = <FilmForm />
  else if (admin && params.has('edit')) isi = <FilmForm key={params.get('edit')} id={Number(params.get('edit'))} />
  else if (id) isi = <MovieDetail key={id} id={id} />

  return (
    <>
      <div className="filters">
        {user ? (
          <>
            <span>Halo, {user.username} ({user.role})</span>
            <button className="button" onClick={keluar}>Keluar</button>
          </>
        ) : <Link to="/?masuk=1">Login / Daftar</Link>}
        {admin && <Link to="/?tambah=1">Tambah film</Link>}
      </div>
      {isi}
    </>
  )
}

function FilmList() {
  const { films, error } = useFilms()
  const [cari, setCari] = useState('')
  const [genre, setGenre] = useState('Semua')
  const [urut, setUrut] = useState('terbaru')

  if (error) return <p role="alert">{error}</p>
  if (!films) return <p>Memuat...</p>

  const genres = ['Semua', ...new Set(films.map((f) => f.genre))]
  const hasil = films
    .filter((f) => f.judul.toLowerCase().includes(cari.toLowerCase()))
    .filter((f) => genre === 'Semua' || f.genre === genre)
    .sort((a, b) =>
      urut === 'terbaru' ? b.tahun - a.tahun : (skor(b, 'kritikus') ?? -1) - (skor(a, 'kritikus') ?? -1),
    )

  return (
    <section>
      <h1>Film apa yang layak ditonton?</h1>
      <div className="filters">
        <input aria-label="Cari judul" placeholder="Cari judul film" value={cari} onChange={(e) => setCari(e.target.value)} />
        <select aria-label="Genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
          {genres.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select aria-label="Urutkan" value={urut} onChange={(e) => setUrut(e.target.value)}>
          <option value="terbaru">Terbaru</option>
          <option value="skor">Skor tertinggi</option>
        </select>
      </div>
      {!hasil.length && <p>Belum ada film yang cocok.</p>}
      <div className="grid">
        {hasil.map((f) => (
          <Link key={f.id} to={`/?film=${f.id}`} className="card">
            <img className="poster" src={`${API}/uploads/${f.foto}`} alt={`Poster ${f.judul}`} />
            <h2>{f.judul}</h2>
            <p>{f.genre}, {f.tahun}</p>
            <div className="scores">
              <Score film={f} tipe="kritikus" />
              <Score film={f} tipe="penonton" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
