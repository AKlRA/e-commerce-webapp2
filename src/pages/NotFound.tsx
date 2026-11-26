import { Link } from 'react-router-dom'
import { TeapotFigure, Wob } from '../components/Art'

export default function NotFound() {
  return (
    <div className="wrap narrow empty">
      <TeapotFigure className="empty-figure" />
      <h1 className="big">
        <Wob>{'Cr{a}cked.'}</Wob>
      </h1>
      <p className="lead">This page didn’t survive the kiln. The rest of the shop did.</p>
      <Link to="/shop" className="btn">Go to the shop</Link>
    </div>
  )
}
