import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BRAND, WELCOME_CODE } from '../brand'
import { useStore } from '../context/StoreContext'
import { FREE_SHIPPING_OVER, getProduct, inr } from '../data/products'
import { Wordmark } from './Art'
import Photo from './Photo'

const YEAR = new Date().getFullYear()

const NAV = [
  { to: '/shop', label: 'Shop' },
  { to: '/about', label: 'Studio' },
  { to: '/delivery', label: 'Delivery' },
  { to: '/contact', label: 'Contact' },
]

export default function Layout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const [menuOpen, setMenuOpen] = useState(false)

  // close the mobile menu on navigation (adjusting state during render, not in an effect)
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setMenuOpen(false)
  }
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <div className="announce">
        Free delivery across India on orders over {inr(FREE_SHIPPING_OVER)}. <Link to="/shop">Shop now</Link>
      </div>
      <Header isHome={isHome} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <Toast />
    </>
  )
}

function Header({ isHome, menuOpen, setMenuOpen }: { isHome: boolean; menuOpen: boolean; setMenuOpen: (v: boolean) => void }) {
  const { count, setDrawerOpen } = useStore()
  return (
    <header className={`header ${isHome ? 'is-home' : ''}`}>
      <div className="wrap header-row">
        {!isHome && (
          <Link to="/" className="header-logo" aria-label={`${BRAND} home`}>
            <Wordmark />
          </Link>
        )}
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <button className="nav-toggle" aria-expanded={menuOpen} aria-controls="mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? 'Close' : 'Menu'}
        </button>
        <button className="basket-link" onClick={() => setDrawerOpen(true)} aria-label={`Basket, ${count} items`}>
          Basket <span className="count">({count})</span>
        </button>
      </div>
      {menuOpen && (
        <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to}>
              {n.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-main">
          <Link to="/" className="footer-logo" aria-label={`${BRAND} home`}>
            <Wordmark />
          </Link>
          <nav className="footer-nav" aria-label="Footer">
            <Link to="/shop">Shop</Link>
            <Link to="/about">Studio</Link>
            <Link to="/delivery">Delivery &amp; returns</Link>
            <Link to="/care">Care</Link>
            <Link to="/contact">Contact</Link>
          </nav>
        </div>
        <div className="footer-legal">
          <span>© {BRAND} Ceramics {YEAR}</span>
          <nav aria-label="Legal">
            <Link to="/terms">Terms</Link>
            <Link to="/privacy">Privacy policy</Link>
            <span className="footer-code">First order? Use <b>{WELCOME_CODE}</b> for 10% off</span>
          </nav>
        </div>
      </div>
    </footer>
  )
}

function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, setQty, remove, subtotal } = useStore()
  const navigate = useNavigate()
  const panel = useRef<HTMLDivElement>(null)
  const left = Math.max(0, FREE_SHIPPING_OVER - subtotal)

  useEffect(() => {
    if (!drawerOpen) return
    const prev = document.activeElement as HTMLElement | null
    panel.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus()
    }
  }, [drawerOpen, setDrawerOpen])

  return (
    <div className={`drawer ${drawerOpen ? 'open' : ''}`} aria-hidden={!drawerOpen}>
      <div className="drawer-scrim" onClick={() => setDrawerOpen(false)} />
      <div className="drawer-panel" role="dialog" aria-modal="true" aria-label="Basket" tabIndex={-1} ref={panel}>
        <div className="drawer-head">
          <h2>Basket</h2>
          <button className="text-btn" onClick={() => setDrawerOpen(false)}>
            Close
          </button>
        </div>
        {cart.length === 0 ? (
          <div className="drawer-empty">
            <p>Nothing here yet. Every piece is made in small firings, so have a look before they go.</p>
            <button
              className="btn"
              onClick={() => {
                setDrawerOpen(false)
                navigate('/shop')
              }}
            >
              Go to the shop
            </button>
          </div>
        ) : (
          <>
            <p className="ship-meter">
              {left > 0 ? (
                <>
                  Add <b>{inr(left)}</b> more for free delivery
                </>
              ) : (
                <>Your order ships free</>
              )}
              <span className="meter" aria-hidden="true">
                <span style={{ transform: `scaleX(${Math.min(1, subtotal / FREE_SHIPPING_OVER)})` }} />
              </span>
            </p>
            <ul className="drawer-lines">
              {cart.map((l) => {
                const p = getProduct(l.slug)
                if (!p) return null
                return (
                  <li key={l.key}>
                    <Link to={`/product/${p.slug}`} className="drawer-thumb" onClick={() => setDrawerOpen(false)}>
                      <Photo src={p.image} alt="" focus={p.focus} />
                    </Link>
                    <div className="drawer-info">
                      <Link to={`/product/${p.slug}`} onClick={() => setDrawerOpen(false)}>
                        {p.name}
                      </Link>
                      <span className="muted">{l.glaze}</span>
                      <div className="stepper small" role="group" aria-label={`Quantity of ${p.name}`}>
                        <button onClick={() => setQty(l.key, l.qty - 1)} aria-label="Decrease">
                          −
                        </button>
                        <span aria-live="polite">{l.qty}</span>
                        <button onClick={() => setQty(l.key, l.qty + 1)} disabled={l.qty >= p.stock} aria-label="Increase">
                          +
                        </button>
                      </div>
                    </div>
                    <div className="drawer-price">
                      <span>{inr(l.unitPrice * l.qty)}</span>
                      <button className="text-btn muted" onClick={() => remove(l.key)}>
                        Remove
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
            <div className="drawer-foot">
              <div className="row-between">
                <span>Subtotal</span>
                <b>{inr(subtotal)}</b>
              </div>
              <p className="muted small">Delivery and discount codes at checkout.</p>
              <button
                className="btn btn-block"
                onClick={() => {
                  setDrawerOpen(false)
                  navigate('/checkout')
                }}
              >
                Checkout
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Toast() {
  const { toast, setDrawerOpen, drawerOpen } = useStore()
  return (
    <div className={`toast ${toast && !drawerOpen ? "show" : ""}`} role="status" aria-live="polite">
      {toast && (
        <>
          <span>{toast}</span>
          <button className="text-btn" onClick={() => setDrawerOpen(true)}>
            View basket
          </button>
        </>
      )}
    </div>
  )
}
