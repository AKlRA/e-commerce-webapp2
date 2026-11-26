import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Photo from '../components/Photo'
import { BRAND, STUDIO_TOWN, WELCOME_CODE } from '../brand'
import type { ShipMethod } from '../context/StoreContext'
import { useStore } from '../context/StoreContext'
import { getProduct, inr } from '../data/products'

const STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal', 'Other',
]
type Pay = 'upi' | 'card' | 'cod'
type Form = Record<'email' | 'name' | 'phone' | 'address' | 'city' | 'pin' | 'state' | 'upi' | 'card' | 'exp' | 'cvc', string>

const METHOD_LABEL: Record<ShipMethod, string> = {
  standard: 'Standard, 4–6 days',
  express: 'Express, 1–2 days',
  pickup: `Pickup from the studio, ${STUDIO_TOWN}`,
}

export default function Checkout() {
  const { cart, subtotal, discount, discountCode, applyCode, removeCode, shippingFor, placeOrder } = useStore()
  const navigate = useNavigate()
  const [method, setMethod] = useState<ShipMethod>('standard')
  const [pay, setPay] = useState<Pay>('upi')
  const [code, setCode] = useState('')
  const [codeMsg, setCodeMsg] = useState('')
  const [errors, setErrors] = useState<Partial<Form>>({})
  const [f, setF] = useState<Form>({
    email: '', name: '', phone: '', address: '', city: '', pin: '', state: 'Uttar Pradesh', upi: '', card: '', exp: '', cvc: '',
  })

  const shipping = shippingFor(method)
  const codFee = pay === 'cod' ? 49 : 0
  const total = subtotal - discount + shipping + codFee
  const gst = Math.round(total - total / 1.12)

  if (cart.length === 0) {
    return (
      <div className="wrap narrow empty">
        <h1 className="big">Your basket is empty</h1>
        <p className="lead">Pieces are made in small firings and go quickly.</p>
        <Link to="/shop" className="btn">Go to the shop</Link>
      </div>
    )
  }

  const validate = () => {
    const e: Partial<Form> = {}
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter an email like you@example.com'
    if (!f.name.trim()) e.name = 'Enter your full name'
    if (!/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, '').slice(-10))) e.phone = 'Enter a 10-digit mobile number'
    if (method !== 'pickup') {
      if (!f.address.trim()) e.address = 'Enter your street address'
      if (!f.city.trim()) e.city = 'Enter your city'
      if (!/^\d{6}$/.test(f.pin)) e.pin = 'PIN codes have 6 digits'
    }
    if (pay === 'upi' && !/^[\w.-]+@[\w]+$/.test(f.upi)) e.upi = 'Enter a UPI ID like name@bank'
    if (pay === 'card') {
      if (f.card.replace(/\s/g, '').length < 15) e.card = 'Enter the full card number'
      if (!/^\d{2}\s?\/\s?\d{2}$/.test(f.exp)) e.exp = 'Use MM / YY'
      if (!/^\d{3,4}$/.test(f.cvc)) e.cvc = '3 or 4 digits'
    }
    setErrors(e)
    return e
  }

  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    const e = validate()
    const first = Object.keys(e)[0]
    if (first) {
      document.getElementById(`f-${first}`)?.focus()
      return
    }
    placeOrder({ total, email: f.email, name: f.name, method: METHOD_LABEL[method] })
    navigate('/order-confirmed')
  }

  const field = (k: keyof Form, label: string, extra: { type?: string; inputMode?: 'numeric' | 'email' | 'tel'; autoComplete?: string; maxLength?: number; half?: boolean } = {}): ReactNode => {
    const { half, ...rest } = extra
    return (
      <div className={`field ${half ? 'half' : ''} ${errors[k] ? 'has-error' : ''}`}>
        <label htmlFor={`f-${k}`}>{label}</label>
        <input
          id={`f-${k}`}
          type={rest.type ?? 'text'}
          value={f[k]}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
          aria-invalid={!!errors[k]}
          aria-describedby={errors[k] ? `e-${k}` : undefined}
          {...rest}
        />
        {errors[k] && (
          <p className="field-error" id={`e-${k}`}>
            {errors[k]}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="wrap checkout">
      <form className="checkout-form" onSubmit={submit} noValidate>
        <h1 className="big">Checkout</h1>

        <fieldset>
          <legend>
            <span className="step">(01)</span> Contact
          </legend>
          <div className="fields">
            {field('email', 'Email', { type: 'email', inputMode: 'email', autoComplete: 'email' })}
            {field('name', 'Full name', { autoComplete: 'name', half: true })}
            {field('phone', 'Mobile number', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', half: true })}
          </div>
        </fieldset>

        <fieldset>
          <legend>
            <span className="step">(02)</span> Delivery
          </legend>
          <div className="options">
            {(['standard', 'express', 'pickup'] as const).map((m) => (
              <label key={m} className={`option ${method === m ? 'on' : ''}`}>
                <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} />
                <span>{METHOD_LABEL[m]}</span>
                <b>{shippingFor(m) === 0 ? 'Free' : inr(shippingFor(m))}</b>
              </label>
            ))}
          </div>
          {method !== 'pickup' && (
            <div className="fields">
              {field('address', 'Address', { autoComplete: 'street-address' })}
              {field('city', 'City', { autoComplete: 'address-level2', half: true })}
              {field('pin', 'PIN code', { inputMode: 'numeric', autoComplete: 'postal-code', maxLength: 6, half: true })}
              <div className="field">
                <label htmlFor="f-state">State</label>
                <select id="f-state" value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}>
                  {STATES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </fieldset>

        <fieldset>
          <legend>
            <span className="step">(03)</span> Payment
          </legend>
          <div className="options">
            {([
              ['upi', 'UPI', ''],
              ['card', 'Credit or debit card', ''],
              ['cod', 'Cash on delivery', `+${inr(49)}`],
            ] as const).map(([m, label, fee]) => (
              <label key={m} className={`option ${pay === m ? 'on' : ''}`}>
                <input type="radio" name="pay" checked={pay === m} onChange={() => setPay(m)} />
                <span>{label}</span>
                <b>{fee}</b>
              </label>
            ))}
          </div>
          <div className="fields">
            {pay === 'upi' && field('upi', 'UPI ID', { autoComplete: 'off' })}
            {pay === 'card' && (
              <>
                {field('card', 'Card number', { inputMode: 'numeric', autoComplete: 'cc-number', maxLength: 19 })}
                {field('exp', 'Expiry (MM / YY)', { autoComplete: 'cc-exp', maxLength: 7, half: true })}
                {field('cvc', 'Security code', { inputMode: 'numeric', autoComplete: 'cc-csc', maxLength: 4, half: true })}
              </>
            )}
          </div>
        </fieldset>

        <button className="btn btn-block" type="submit">
          Place order · {inr(total)}
        </button>
        <p className="muted small">This is a demo store. No payment is taken.</p>
      </form>

      <aside className="summary" aria-label="Order summary">
        <ul className="summary-lines">
          {cart.map((l) => {
            const p = getProduct(l.slug)
            if (!p) return null
            return (
              <li key={l.key}>
                <span className="summary-thumb">
                  <Photo src={p.image} alt="" focus={p.focus} />
                </span>
                <span>
                  {p.name}
                  <span className="muted">
                    {l.glaze} · {l.qty} ×
                  </span>
                </span>
                <span>{inr(l.unitPrice * l.qty)}</span>
              </li>
            )
          })}
        </ul>
        {discountCode ? (
          <p className="row-between">
            <span>
              Code <b>{discountCode}</b> applied
            </span>
            <button className="text-btn u" onClick={removeCode}>
              Remove
            </button>
          </p>
        ) : (
          <form
            className="code-form"
            onSubmit={(e) => {
              e.preventDefault()
              setCodeMsg(applyCode(code) ? '' : `That code didn’t work. Try ${WELCOME_CODE}.`)
            }}
          >
            <label htmlFor="code" className="sr-only">
              Discount code
            </label>
            <input id="code" placeholder="Discount code" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn btn-ghost" disabled={!code.trim()}>
              Apply
            </button>
          </form>
        )}
        {codeMsg && (
          <p className="field-error" role="alert">
            {codeMsg}
          </p>
        )}
        <dl className="totals">
          <div>
            <dt>Subtotal</dt>
            <dd>{inr(subtotal)}</dd>
          </div>
          {discount > 0 && (
            <div>
              <dt>Discount</dt>
              <dd>−{inr(discount)}</dd>
            </div>
          )}
          <div>
            <dt>Delivery</dt>
            <dd>{shipping === 0 ? 'Free' : inr(shipping)}</dd>
          </div>
          {codFee > 0 && (
            <div>
              <dt>Cash handling</dt>
              <dd>{inr(codFee)}</dd>
            </div>
          )}
          <div className="grand">
            <dt>Total</dt>
            <dd>{inr(total)}</dd>
          </div>
        </dl>
        <p className="muted small">Includes {inr(gst)} GST. Every piece is wrapped in recycled paper and shipped by {BRAND}.</p>
      </aside>
    </div>
  )
}
