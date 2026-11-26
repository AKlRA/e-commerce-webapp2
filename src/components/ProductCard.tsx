import { Link } from 'react-router-dom'
import type { Product } from '../data/products'
import { inr } from '../data/products'
import Photo from './Photo'

export default function ProductCard({ p }: { p: Product }) {
  return (
    <Link to={`/product/${p.slug}`} className="card">
      <span className="card-img">
        <Photo src={p.image} alt={p.name} focus={p.focus} />
        {p.stamp && <span className="stamp">{p.stamp}</span>}
        {p.stock <= 4 && <span className="card-flag">Only {p.stock} left</span>}
      </span>
      <span className="card-name">{p.name}</span>
      <span className="card-price">{inr(p.price)}</span>
    </Link>
  )
}
