import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { BRAND_KEY, ORDER_PREFIX } from '../brand'
import { DISCOUNT_CODES, FREE_SHIPPING_OVER, getProduct } from '../data/products'

export interface CartLine {
  key: string
  slug: string
  glaze: string
  qty: number
  unitPrice: number
}

export interface Order {
  id: string
  lines: CartLine[]
  total: number
  email: string
  name: string
  method: string
  placedAt: string
}

export type ShipMethod = 'standard' | 'express' | 'pickup'

interface Store {
  cart: CartLine[]
  addToCart: (slug: string, glaze: string, qty?: number) => void
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
  count: number
  subtotal: number
  discountCode: string | null
  discount: number
  applyCode: (code: string) => boolean
  removeCode: () => void
  shippingFor: (method: ShipMethod) => number
  drawerOpen: boolean
  setDrawerOpen: (v: boolean) => void
  toast: string | null
  notify: (msg: string) => void
  lastOrder: Order | null
  placeOrder: (o: Omit<Order, 'id' | 'placedAt' | 'lines'>) => Order
}

const Ctx = createContext<Store | null>(null)

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable: keep in memory only */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>(() => load(`${BRAND_KEY}.cart`, []))
  const [discountCode, setDiscountCode] = useState<string | null>(() => load(`${BRAND_KEY}.code`, null))
  const [lastOrder, setLastOrder] = useState<Order | null>(() => load(`${BRAND_KEY}.order`, null))
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    save(`${BRAND_KEY}.cart`, cart)
  }, [cart])
  useEffect(() => {
    save(`${BRAND_KEY}.code`, discountCode)
  }, [discountCode])
  useEffect(() => {
    save(`${BRAND_KEY}.order`, lastOrder)
  }, [lastOrder])

  const toastTimer = useRef<number | undefined>(undefined)
  const notify = useCallback((msg: string) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const value = useMemo<Store>(() => {
    const addToCart: Store['addToCart'] = (slug, glaze, qty = 1) => {
      const p = getProduct(slug)
      if (!p) return
      const g = p.glazes.find((x) => x.label === glaze) ?? p.glazes[0]
      const key = `${slug}|${g.label}`
      setCart((c) => {
        const existing = c.find((l) => l.key === key)
        if (existing) return c.map((l) => (l.key === key ? { ...l, qty: Math.min(p.stock, l.qty + qty) } : l))
        return [...c, { key, slug, glaze: g.label, qty: Math.min(p.stock, qty), unitPrice: p.price + (g.delta ?? 0) }]
      })
    }
    const count = cart.reduce((n, l) => n + l.qty, 0)
    const subtotal = cart.reduce((n, l) => n + l.qty * l.unitPrice, 0)
    const discount = discountCode ? Math.round(subtotal * (DISCOUNT_CODES[discountCode] ?? 0)) : 0
    return {
      cart,
      addToCart,
      setQty: (key, qty) =>
        setCart((c) => (qty <= 0 ? c.filter((l) => l.key !== key) : c.map((l) => (l.key === key ? { ...l, qty } : l)))),
      remove: (key) => setCart((c) => c.filter((l) => l.key !== key)),
      count,
      subtotal,
      discountCode,
      discount,
      applyCode: (code) => {
        const c = code.trim().toUpperCase()
        if (!DISCOUNT_CODES[c]) return false
        setDiscountCode(c)
        return true
      },
      removeCode: () => setDiscountCode(null),
      shippingFor: (method) => {
        if (method === 'pickup') return 0
        if (method === 'express') return 290
        return subtotal - discount >= FREE_SHIPPING_OVER ? 0 : 150
      },
      drawerOpen,
      setDrawerOpen,
      toast,
      notify,
      lastOrder,
      placeOrder: (o) => {
        const order: Order = {
          ...o,
          lines: cart,
          id: ORDER_PREFIX + Math.random().toString(36).slice(2, 8).toUpperCase(),
          placedAt: new Date().toISOString(),
        }
        setLastOrder(order)
        setCart([])
        setDiscountCode(null)
        return order
      },
    }
  }, [cart, discountCode, drawerOpen, toast, lastOrder, notify])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used within StoreProvider')
  return s
}
