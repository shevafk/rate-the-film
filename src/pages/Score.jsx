import { skor } from './db.js'

export default function Score({ film, tipe }) {
  const n = skor(film, tipe)
  const kelas = n === null ? '' : n >= 60 ? 'bagus' : 'jelek'
  return (
    <span className={`score ${kelas}`}>
      <strong>{n === null ? '-' : `${n}%`}</strong>
      {tipe === 'kritikus' ? 'Kritikus' : 'Penonton'}
    </span>
  )
}
