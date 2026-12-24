import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { API, useFilms, addReview, getSesi, deleteFilm, deleteReview } from './db.js'
import Score from './Score.jsx'

export default function MovieDetail({ id }) {
  const { films, error, muat } = useFilms()
  const [pesan, setPesan] = useState('')
  const navigate = useNavigate()
  const user = getSesi()?.user
  const admin = user?.role === 'admin'

  if (error) return <p role="alert">{error}</p>
  if (!films) return <p>Memuat...</p>
  const film = films.find((f) => f.id === id)
  if (!film) return <p>Film tidak ditemukan. <Link to="/">Kembali ke daftar</Link></p>

  async function hapus(aksi, tanya) {
    if (!window.confirm(tanya)) return false
    try {
      await aksi()
      return true
    } catch (err) {
      setPesan(err.message)
      return false
    }
  }

  async function kirim(e) {
    e.preventDefault()
    const form = e.target
    try {
      await addReview(id, Object.fromEntries(new FormData(form)))
      form.reset()
      setPesan('Rating tersimpan.')
      muat()
    } catch (err) {
      setPesan(err.message)
    }
  }

  return (
    <section>
      <Link to="/">Kembali ke daftar</Link>
      <h1>{film.judul}</h1>
      <img className="poster detail" src={`${API}/uploads/${film.foto}`} alt={`Poster ${film.judul}`} />
      <p>{film.genre}, {film.tahun}. {film.sinopsis}</p>
      <div className="scores">
        <Score film={film} tipe="kritikus" />
        <Score film={film} tipe="penonton" />
      </div>

      {admin && (
        <p>
          <Link to={`/?edit=${id}`}>Edit film</Link>{' '}
          <button onClick={async () => (await hapus(() => deleteFilm(id), 'Hapus film ini?')) && navigate('/')}>Hapus film</button>
        </p>
      )}

      <h2>Beri rating</h2>
      {user ? (
        <form onSubmit={kirim}>
          <label>Nilai (1-10)<input name="nilai" type="number" min="1" max="10" required /></label>
          <label>Komentar (opsional)<textarea name="komentar" rows="3" maxLength="1000" /></label>
          <button className="button">Simpan rating</button>
        </form>
      ) : <p><Link to="/?masuk=1">Login</Link> untuk memberi rating.</p>}
      <p role="status">{pesan}</p>

      <h2>Ulasan ({film.ulasan.length})</h2>
      {film.ulasan.map((u) => (
        <article key={u.id} className="review">
          <strong>{u.nama}</strong> ({u.tipe}), {u.nilai}/10
          <p>{u.komentar}</p>
          {admin && <button onClick={async () => (await hapus(() => deleteReview(u.id), 'Hapus ulasan ini?')) && muat()}>Hapus ulasan</button>}
        </article>
      ))}
    </section>
  )
}
