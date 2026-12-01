import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { StoreProvider, useStore } from './context/StoreContext'
import Header from './components/Header'
import Footer from './components/Footer'

// Pages load on demand (route-level code splitting), so the first visit
// only downloads the code for the page being opened.
const Home = lazy(() => import('./pages/Home'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Admin = lazy(() => import('./pages/Admin'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Profile = lazy(() => import('./pages/Profile'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const Services = lazy(() => import('./pages/Services'))

function PageLoader() {
  return (
    <main aria-hidden="true">
      <div className="skl skl-line" style={{ width: '45%', height: 28 }} />
      <div className="skl skl-line" />
      <div className="skl skl-line" />
      <div className="skl skl-line short" />
    </main>
  )
}

function Toasts() {
  const { toast } = useStore()
  if (!toast) return null
  return (
    <div className="toast" role="status">
      {toast}
    </div>
  )
}

function Shell() {
  const { pathname } = useLocation()
  const { t } = useStore()
  // The admin panel is a separate workspace (like a seller centre): it has
  // its own sidebar layout, so the public shop header/footer — with their
  // Login/Register buttons — are not shown there.
  const isAdmin = pathname === '/admin'

  // A proper browser-tab title for every page
  useEffect(() => {
    const titles = {
      '/': t.shopName,
      '/cart': `${t.cart} · ${t.shopName}`,
      '/checkout': `${t.checkout} · ${t.shopName}`,
      '/login': `${t.login} · ${t.shopName}`,
      '/register': `${t.register} · ${t.shopName}`,
      '/profile': `${t.myProfile} · ${t.shopName}`,
      '/wishlist': `${t.wishlist} · ${t.shopName}`,
      '/services': `${t.services} · ${t.shopName}`,
      '/admin': `${t.admin} · ${t.shopName}`,
    }
    if (titles[pathname]) document.title = titles[pathname]
  }, [pathname, t])

  return (
    <>
      {!isAdmin && <Header />}
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/services" element={<Services />} />
        </Routes>
      </Suspense>
      {!isAdmin && <Footer />}
      <Toasts />
    </>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </StoreProvider>
  )
}
