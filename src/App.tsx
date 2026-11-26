import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { StoreProvider } from './context/StoreContext'
import Checkout from './pages/Checkout'
import Home from './pages/Home'
import { About, Care, Contact, Delivery, Legal, OrderConfirmed } from './pages/Info'
import NotFound from './pages/NotFound'
import Product from './pages/Product'
import Shop from './pages/Shop'

// The single-file preview (npm run build:artifact) can't use real URLs, so it keeps routes in memory.
const Router = import.meta.env.VITE_MEMORY_ROUTER ? MemoryRouter : BrowserRouter

export default function App() {
  return (
    <StoreProvider>
      <Router>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop />} />
            <Route path="shop/:category" element={<Shop />} />
            <Route path="product/:slug" element={<Product />} />
            <Route path="about" element={<About />} />
            <Route path="delivery" element={<Delivery />} />
            <Route path="care" element={<Care />} />
            <Route path="contact" element={<Contact />} />
            <Route path="terms" element={<Legal kind="terms" />} />
            <Route path="privacy" element={<Legal kind="privacy" />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="order-confirmed" element={<OrderConfirmed />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Router>
    </StoreProvider>
  )
}
