import { useEffect, useState } from 'react'

export const API = 'http://localhost:4000'

export const getSesi = () => JSON.parse(localStorage.getItem('sesi') ?? 'null')
export const simpanSesi = (sesi) => localStorage.setItem('sesi', JSON.stringify(sesi))
export function keluar() {
  localStorage.removeItem('sesi')
  window.location.assign('/')
}

async function minta(path, opsi = {}) {
  const token = getSesi()?.token
  const headers = { ...opsi.headers, ...(token && { Authorization: `Bearer ${token}` }) }
  const res = await fetch(API + path, { ...opsi, headers })
  const data = await res.json()
  if (res.status === 401 && token) localStorage.removeItem('sesi')
  if (!res.ok) throw new Error(data.error ?? 'Permintaan gagal')
  return data
}

const json = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export function useFilms() {
  const [films, setFilms] = useState(null)
  const [error, setError] = useState('')
  const muat = () => minta('/api/film').then(setFilms).catch(() => setError('Tidak bisa memuat data. Pastikan server dan MySQL sudah jalan.'))
  useEffect(() => { muat() }, [])
  return { films, error, muat }
}

export const auth = (mode, data) => minta(`/api/${mode}`, json(data))
export const saveFilm = (id, body) => minta(id ? `/api/film/${id}` : '/api/film', { method: id ? 'PUT' : 'POST', body })
export const deleteFilm = (id) => minta(`/api/film/${id}`, { method: 'DELETE' })
export const addReview = (id, data) => minta(`/api/film/${id}/ulasan`, json(data))
export const deleteReview = (id) => minta(`/api/ulasan/${id}`, { method: 'DELETE' })

export function skor(film, tipe) {
  const list = film.ulasan.filter((u) => u.tipe === tipe)
  if (!list.length) return null
  return Math.round((list.filter((u) => u.nilai >= 6).length / list.length) * 100)
}
