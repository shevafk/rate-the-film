import { useState } from 'react'

export default function Contact() {
  const [status, setStatus] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.target))
    console.log(data) // ganti dengan fetch() ke backend Anda
    setStatus('Form terisi. Sambungkan ke backend agar pesan benar-benar terkirim.')
  }

  return (
    <section>
      <h1>Kontak</h1>
      <form onSubmit={handleSubmit}>
        <label>Nama<input name="nama" required /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Pesan<textarea name="pesan" rows="5" required /></label>
        <button className="button">Kirim pesan</button>
        <p role="status">{status}</p>
      </form>
    </section>
  )
}
