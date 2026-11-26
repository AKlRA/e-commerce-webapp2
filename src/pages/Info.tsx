import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PotterFigure, StackFigure, Wob } from '../components/Art'
import Photo from '../components/Photo'
import { BRAND, BRAND_EMAIL, STUDIO_TOWN } from '../brand'
import { useStore } from '../context/StoreContext'
import { FREE_SHIPPING_OVER, getProduct, inr } from '../data/products'

function TextPage({ title, children, figure }: { title: string; children: ReactNode; figure?: ReactNode }) {
  return (
    <div className="wrap text-page">
      <div className="page-head">
        <h1 className="big">
          <Wob>{title}</Wob>
        </h1>
        {figure}
      </div>
      <div className="prose">{children}</div>
    </div>
  )
}

export function About() {
  return (
    <>
      <div className="wrap page-head">
        <h1 className="big">
          <Wob>{'The st{u}dio'}</Wob>
        </h1>
        <StackFigure className="page-figure tall" />
      </div>
      <section className="split">
        <div className="split-text">
          <h2 className="big stagger-2">
            <span><Wob>{'Six p{o}tters,'}</Wob></span>
            <span><Wob>{'one k{i}ln'}</Wob></span>
          </h2>
          <p className="lead">
            {BRAND} started in 2019 in {STUDIO_TOWN}, a town that has made pottery for more than five hundred years. We work
            with the same red clay as our neighbours, and a grey stoneware body for pieces that need to be tougher.
          </p>
        </div>
        <div className="split-photo">
          <Photo src="images/process-drying.webp" alt="Bottles and lamps drying in rows before firing" />
        </div>
      </section>
      <div className="wrap prose about-prose">
        <h2 className="label">What we believe</h2>
        <p className="lead">
          Things made by hand are better to live with. They carry a little of the person who made them, and they ask to be
          used rather than kept in a cupboard.
        </p>
        <ol className="numbered">
          <li>
            <span>(01)</span>
            <div>
              <h3>Small firings</h3>
              <p>We fire about two hundred pieces a week. When a firing sells out, it is gone until the next one.</p>
            </div>
          </li>
          <li>
            <span>(02)</span>
            <div>
              <h3>Fair pay</h3>
              <p>Every potter is salaried, with paid time off in the monsoon when clay dries slowly and work slows down.</p>
            </div>
          </li>
          <li>
            <span>(03)</span>
            <div>
              <h3>Nothing wasted</h3>
              <p>Trimmings go back into the clay. Seconds are sold at the studio door. Broken shards line our garden paths.</p>
            </div>
          </li>
        </ol>
        <Link to="/shop" className="btn">Shop the latest firing</Link>
      </div>
    </>
  )
}

export function Delivery() {
  return (
    <TextPage title={'Deliv{e}ry & returns'} figure={<PotterFigure className="page-figure" />}>
      <h2>Delivery</h2>
      <p>
        We ship across India. Delivery is free on orders over {inr(FREE_SHIPPING_OVER)}; below that, standard delivery costs{' '}
        {inr(150)} and takes 4–6 working days. Express costs {inr(290)} and takes 1–2 working days to most cities.
      </p>
      <p>You can also collect your order from the studio in {STUDIO_TOWN}, Monday to Saturday, 10am to 6pm.</p>
      <h2>Packing</h2>
      <p>Each piece is wrapped in recycled paper and packed in a double-walled box. No plastic bubble wrap.</p>
      <h2>Breakages</h2>
      <p>
        If something arrives broken, send a photo to <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a> within 48 hours and we
        will send a new one or refund you in full. You do not need to send the pieces back.
      </p>
      <h2>Returns</h2>
      <p>Changed your mind? Return unused pieces within 14 days for a refund. Return postage is paid by you.</p>
    </TextPage>
  )
}

export function Care() {
  return (
    <TextPage title={'C{a}re'}>
      <h2>Stoneware and porcelain</h2>
      <p>
        Mugs, bowls and plates in stoneware or porcelain are safe in the dishwasher and microwave. Avoid sudden temperature
        changes, like pouring boiling water into a cup straight from the fridge.
      </p>
      <h2>Terracotta</h2>
      <p>
        Unglazed red clay breathes. Wash by hand in warm water without soap, and let it dry fully before stacking. Kulhads get
        better and darker with use.
      </p>
      <h2>Crackle glazes</h2>
      <p>The fine lines in a crackle glaze can stain slowly over time. Many people like this. If you don’t, keep tea and coffee out.</p>
    </TextPage>
  )
}

export function Contact() {
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    if (!/^\S+@\S+\.\S+$/.test(String(data.get('email')))) return setErr('Enter an email like you@example.com')
    setErr('')
    setSent(true)
  }
  return (
    <TextPage title={'S{a}y hello'}>
      <p className="lead">
        Questions about a piece, a wedding list or a café order? Write to <a href={`mailto:${BRAND_EMAIL}`}>{BRAND_EMAIL}</a> or
        use the form. We reply within a working day.
      </p>
      {sent ? (
        <p className="notice" role="status">
          Thanks, your message is with us. We’ll be in touch soon.
        </p>
      ) : (
        <form className="fields contact-form" onSubmit={submit} noValidate>
          <div className="field half">
            <label htmlFor="c-name">Name</label>
            <input id="c-name" name="name" autoComplete="name" />
          </div>
          <div className={`field half ${err ? 'has-error' : ''}`}>
            <label htmlFor="c-email">Email</label>
            <input id="c-email" name="email" type="email" autoComplete="email" aria-invalid={!!err} aria-describedby={err ? 'c-err' : undefined} />
            {err && <p className="field-error" id="c-err">{err}</p>}
          </div>
          <div className="field">
            <label htmlFor="c-msg">Message</label>
            <textarea id="c-msg" name="message" rows={5} />
          </div>
          <button className="btn">Send message</button>
        </form>
      )}
      <h2>Studio</h2>
      <p>
        {BRAND} Ceramics, Pottery Lane, {STUDIO_TOWN}
        <br />
        Open Monday to Saturday, 10am to 6pm
      </p>
    </TextPage>
  )
}

export function Legal({ kind }: { kind: 'terms' | 'privacy' }) {
  return (
    <TextPage title={kind === 'terms' ? 'T{e}rms' : 'Priv{a}cy'}>
      <p className="lead">This is placeholder text for the template. Replace it with your own {kind === 'terms' ? 'terms of sale' : 'privacy policy'}.</p>
      {kind === 'privacy' ? (
        <p>
          This demo stores your basket and last order in your browser only (localStorage). Nothing is sent to a server.
        </p>
      ) : (
        <p>Prices are in Indian rupees and include GST. Orders are confirmed by email once payment is received.</p>
      )}
    </TextPage>
  )
}

export function OrderConfirmed() {
  const { lastOrder } = useStore()
  if (!lastOrder) {
    return (
      <div className="wrap narrow empty">
        <h1 className="big">No recent order</h1>
        <Link to="/shop" className="btn">Go to the shop</Link>
      </div>
    )
  }
  return (
    <div className="wrap narrow confirm">
      <StackFigure className="empty-figure" />
      <p className="label">Order {lastOrder.id}</p>
      <h1 className="big">
        <Wob>{`Th{a}nk you, ${lastOrder.name.split(' ')[0]}`}</Wob>
      </h1>
      <p className="lead">
        A confirmation is on its way to <b>{lastOrder.email}</b>. We’ll wrap your pieces and send tracking when they leave the
        studio.
      </p>
      <ul className="summary-lines">
        {lastOrder.lines.map((l) => {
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
      <dl className="totals">
        <div>
          <dt>Delivery</dt>
          <dd>{lastOrder.method}</dd>
        </div>
        <div className="grand">
          <dt>Total</dt>
          <dd>{inr(lastOrder.total)}</dd>
        </div>
      </dl>
      <Link to="/shop" className="btn">Keep browsing</Link>
    </div>
  )
}
