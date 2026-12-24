import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { API, useFilms, saveFilm } from './db.js'

export default function FilmForm({ id }) {
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const navigate = useNavigate()
  const { films, error: gagalMuat } = useFilms()
  const film = films?.find((f) => f.id === id)

  useEffect(() => () => URL.revokeObjectURL(preview), [preview])

  async function kirim(e) {
    e.preventDefault()
    setSibuk(true)
    try {
      const hasil = await saveFilm(id, new FormData(e.target))
      navigate(`/?film=${hasil.id}`)
    } catch (err) {
      setError(err.message)
      setSibuk(false)
    }
  }

  if (id && gagalMuat) return <p role="alert">{gagalMuat}</p>
  if (id && !film) return <p>{films ? 'Film tidak ditemukan.' : 'Memuat...'}</p>

  return (
    <section>
      <Link to="/">Kembali ke daftar</Link>
      <h1>{id ? 'Edit film' : 'Tambah film'}</h1>
      <form onSubmit={kirim}>
        <label>Judul<input name="judul" defaultValue={film?.judul} maxLength="150" required /></label>
        <label>Tahun<input name="tahun" defaultValue={film?.tahun} type="number" min="1900" max="2100" required /></label>
        <label>Genre<input name="genre" defaultValue={film?.genre} maxLength="50" required /></label>
        <label>Sinopsis<textarea name="sinopsis" defaultValue={film?.sinopsis} rows="4" required /></label>
        <label>Foto poster (JPG, PNG, WebP, maks. 2 MB)
          <input name="foto" type="file" accept="image/jpeg,image/png,image/webp" required={!id}
            onChange={(e) => setPreview(e.target.files[0] ? URL.createObjectURL(e.target.files[0]) : '')} />
        </label>
        {!preview && film && <img src={`${API}/uploads/${film.foto}`} alt="Poster saat ini" width="180" />}
        {preview && <img src={preview} alt="Pratinjau poster" width="180" />}
        {error && <p role="alert">{error}</p>}
        <button className="button" disabled={sibuk}>{sibuk ? 'Menyimpan...' : 'Simpan film'}</button>
      </form>
    </section>
  )
}
