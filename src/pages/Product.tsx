import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Photo from '../components/Photo'
import ProductCard from '../components/ProductCard'
import { useStore } from '../context/StoreContext'
import { categoryName, getProduct, inr, products } from '../data/products'
import NotFound from './NotFound'

export default function Product() {
  const { slug = '' } = useParams()
  const p = getProduct(slug)
  // keyed so glaze and quantity reset when moving between products
  return p ? <ProductView key={p.slug} slug={p.slug} /> : <NotFound />
}

function ProductView({ slug }: { slug: string }) {
  const p = getProduct(slug)!
  const { addToCart, notify, cart } = useStore()
  const [glaze, setGlaze] = useState(p.glazes[0].label)
  const [qty, setQty] = useState(1)
  const g = p.glazes.find((x) => x.label === glaze)!
  const inBasket = cart.filter((l) => l.slug === p.slug).reduce((n, l) => n + l.qty, 0)
  const maxQty = Math.max(0, p.stock - inBasket)
  const related = products.filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, 4)

  return (
    <>
      <div className="wrap product">
        <div className="product-photo">
          <Photo src={p.image} alt={`${p.name} in ${glaze} glaze`} focus={p.focus} eager />
          {p.stamp && <span className="stamp big-stamp">{p.stamp}</span>}
        </div>
        <div className="product-info">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/shop">Shop</Link> <span aria-hidden="true">/</span>{' '}
            <Link to={`/shop/${p.category}`}>{categoryName(p.category)}</Link>
          </nav>
          <h1 className="big product-name">{p.name}</h1>
          <p className="product-price">{inr(p.price + (g.delta ?? 0))}</p>
          <p className="muted">{p.line}</p>
          <p className="lead product-desc">{p.description}</p>

          <fieldset className="glazes">
            <legend>
              Glaze: <b>{glaze}</b>
            </legend>
            <div className="glaze-row">
              {p.glazes.map((x) => (
                <label key={x.label} className={`glaze ${x.label === glaze ? 'on' : ''}`}>
                  <input type="radio" name="glaze" value={x.label} checked={x.label === glaze} onChange={() => setGlaze(x.label)} />
                  <span className="swatch" style={{ background: x.swatch }} aria-hidden="true" />
                  {x.label}
                  {x.delta ? <span className="muted"> +{inr(x.delta)}</span> : null}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="buy-row">
            <div className="stepper" role="group" aria-label="Quantity">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
                −
              </button>
              <span aria-live="polite">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} aria-label="Increase quantity">
                +
              </button>
            </div>
            <button
              className="btn btn-grow"
              disabled={maxQty === 0}
              onClick={() => {
                addToCart(p.slug, glaze, qty)
                notify(`${p.name} added`)
                setQty(1)
              }}
            >
              {maxQty === 0 ? 'All in your basket' : `Add to basket · ${inr((p.price + (g.delta ?? 0)) * qty)}`}
            </button>
          </div>
          <p className="stock-note">
            {p.stock <= 4 ? `Only ${p.stock} left from this firing.` : `${p.stock} in stock from this firing.`} Ships in 2–3 days.
          </p>

          <dl className="details">
            {p.details.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="muted small">
            Handmade means small differences in size, glaze and colour from the photo. That is the point.{' '}
            <Link to="/care" className="u">How to care for it</Link>
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="wrap latest" aria-labelledby="related-title">
          <div className="section-head">
            <h2 id="related-title" className="label">More {categoryName(p.category).toLowerCase()}</h2>
          </div>
          <div className="grid">
            {related.map((x) => (
              <ProductCard key={x.slug} p={x} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
