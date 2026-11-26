import { Link } from 'react-router-dom'
import { MugFigure, PotterFigure, Reveal, StackFigure, TeapotFigure, Wob, Wordmark } from '../components/Art'
import Photo from '../components/Photo'
import ProductCard from '../components/ProductCard'
import { BRAND, STUDIO_TOWN } from '../brand'
import { CATEGORIES, byCategory, products } from '../data/products'

const LATEST = ['brushstroke-mug', 'ring-vase', 'sunday-bowls', 'drop-planter']

export default function Home() {
  return (
    <>
      <section className="hero wrap">
        <h1 className="sr-only">{BRAND}: handmade ceramics from {STUDIO_TOWN}</h1>
        <Wordmark className="hero-mark" />
        <div className="hero-photo">
          <Photo src="images/process-stacks.webp" alt="Freshly fired terracotta pots stacked on the studio floor" eager focus="50% 45%" />
        </div>
      </section>

      <section className="mission wrap" aria-labelledby="mission-title">
        <p className="label">Mission</p>
        <h2 id="mission-title" className="mega stagger-2">
          <span><Wob>{'N{o} m{u}d —'}</Wob></span>
          <span><Wob>{'n{o} m{u}g'}</Wob></span>
        </h2>
        <p className="lead mission-copy">
          Clay remembers every hand that shapes it. We make everyday pieces to be used, chipped, loved and used again.
        </p>
        <StackFigure className="mission-figure" />
      </section>

      <section className="split" aria-labelledby="split-title">
        <div className="split-text">
          <h2 id="split-title" className="big stagger-2">
            <span><Wob>{'Thr{o}wn'}</Wob></span>
            <span><Wob>{'b{y} h{a}nd'}</Wob></span>
          </h2>
          <p className="lead">
            Every cup, bowl and vase is thrown, trimmed and glazed by one of six potters in our studio in {STUDIO_TOWN}.
          </p>
        </div>
        <div className="split-photo">
          <Photo src="images/drop-planters.webp" alt="Two teardrop hanging planters in butter yellow and blush" focus="50% 50%" />
        </div>
      </section>

      <section className="question wrap" aria-labelledby="q-title">
        <h2 id="q-title" className="sr-only">What will you fill?</h2>
        <p className="mega scatter" aria-hidden="true">
          <span className="w1">What</span>
          <span className="w2"><Wob>{'wi{l}l'}</Wob></span>
          <span className="w3">you</span>
          <span className="w4"><Wob>{'f{i}ll?'}</Wob></span>
        </p>
        <TeapotFigure className="question-figure" />
      </section>

      <section className="wrap categories" aria-labelledby="cat-title">
        <h2 id="cat-title" className="label">Categories</h2>
        <div className="tiles">
          {CATEGORIES.map((c, i) => (
            <Link key={c.slug} to={`/shop/${c.slug}`} className="tile">
              <Photo src={c.cover} alt="" focus={c.focus} />
              <span className="tile-head">
                <span className="tile-num">({String(i + 1).padStart(2, '0')})</span>
                <span className="tile-name">{c.name}</span>
              </span>
              <span className="tile-foot">
                Explore <span aria-hidden="true">→</span>
                <span className="tile-count">{byCategory(c.slug).length} pieces</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap latest" aria-labelledby="latest-title">
        <div className="section-head">
          <h2 id="latest-title" className="label">From the last firing</h2>
          <MugFigure className="latest-figure" />
          <Link to="/shop" className="arrow-link">
            See all {products.length} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="grid">
          {LATEST.map((s) => products.find((p) => p.slug === s)).map((p) => p && <ProductCard key={p.slug} p={p} />)}
        </div>
      </section>

      <section className="wrap how" aria-labelledby="how-title">
        <div className="how-a">
          <h2 id="how-title" className="label">How we do it</h2>
          <Reveal>
            <p className="lead">
              We dig, wedge, throw and fire. No moulds, no presses. Every curve on your shelf was pulled up by a pair of hands.
            </p>
          </Reveal>
          <PotterFigure className="how-figure" />
          <div className="how-small">
            <Photo src="images/process-clay.webp" alt="Balls of red clay, wedged and ready for the wheel" focus="40% 50%" />
          </div>
        </div>
        <div className="how-b">
          <Photo src="images/process-drying.webp" alt="Rows of pierced lamps and bottles drying before their first firing" />
        </div>
        <div className="how-c">
          <div className="how-tall">
            <Photo src="images/process-shelf.webp" alt="Terracotta pots on a wooden bench outside the studio door" />
          </div>
          <Reveal>
            <p className="lead">
              {BRAND} pieces are made from local red and grey clay, fired twice to 1240°C, and finished in glazes we mix ourselves.
            </p>
          </Reveal>
        </div>
      </section>
    </>
  )
}
