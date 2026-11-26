import { useMemo, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { MugFigure, Wob } from '../components/Art'
import ProductCard from '../components/ProductCard'
import { CATEGORIES, byCategory, categoryName, products } from '../data/products'
import NotFound from './NotFound'

type Sort = 'featured' | 'low' | 'high'

export default function Shop() {
  const { category } = useParams()
  const [sort, setSort] = useState<Sort>('featured')
  const valid = !category || CATEGORIES.some((c) => c.slug === category)

  const list = useMemo(() => {
    const base = category ? products.filter((p) => p.category === category) : products
    if (sort === 'low') return [...base].sort((a, b) => a.price - b.price)
    if (sort === 'high') return [...base].sort((a, b) => b.price - a.price)
    return base
  }, [category, sort])

  if (!valid) return <NotFound />

  return (
    <div className="wrap shop">
      <div className="page-head">
        <h1 className="big">{category ? categoryName(category) : <Wob>{'Cat{a}logue'}</Wob>}</h1>
        <MugFigure className="page-figure" />
      </div>
      <div className="shop-body">
        <nav className="cat-nav" aria-label="Categories">
          <NavLink to="/shop" end>
            All <span className="muted">{products.length}</span>
          </NavLink>
          {CATEGORIES.map((c) => (
            <NavLink key={c.slug} to={`/shop/${c.slug}`}>
              {c.name} <span className="muted">{byCategory(c.slug).length}</span>
            </NavLink>
          ))}
        </nav>
        <div>
          <div className="shop-tools">
            <p className="muted" aria-live="polite">
              {list.length} {list.length === 1 ? 'piece' : 'pieces'}
            </p>
            <label className="sort">
              <span>Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="featured">Featured</option>
                <option value="low">Price, low to high</option>
                <option value="high">Price, high to low</option>
              </select>
            </label>
          </div>
          <div className="grid grid-3">
            {list.map((p) => (
              <ProductCard key={p.slug} p={p} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
