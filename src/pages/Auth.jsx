import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { auth, simpanSesi } from './db.js'

export default function Auth() {
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function kirim(e) {
    e.preventDefault()
    try {
      simpanSesi(await auth(mode, Object.fromEntries(new FormData(e.target))))
      navigate('/')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section>
      <h1>{mode === 'login' ? 'Login' : 'Daftar'}</h1>
      <form onSubmit={kirim}>
        <label>Username<input name="username" autoComplete="username" required /></label>
        <label>Email<input name="email" type="email" autoComplete="email" maxLength="254" required /></label>
        <label>Password<input name="password" type="password" minLength="8" maxLength="72" required /></label>
        {error && <p role="alert">{error}</p>}
        <button className="button">{mode === 'login' ? 'Login' : 'Daftar'}</button>
      </form>
      <button onClick={() => { setMode(mode === 'login' ? 'daftar' : 'login'); setError('') }}>
        {mode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Login'}
      </button>
    </section>
  )
}
