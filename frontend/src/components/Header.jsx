import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useStore } from '../context/StoreContext'

// Shop logo: the owner's RS monogram (green gradient, bag handle on the R),
// supplied by Rasel on 2026-11-26. The image is wide, so height drives the size.
export function LogoMark({ size = 36 }) {
  return (
    <img
      src="/logo-rs.png"
      alt="RaselShop"
      style={{ height: size, width: 'auto', display: 'block' }}
    />
  )
}

export default function Header() {
  const { t, lang, setLang, cartCount, user, logoutUser } = useStore()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const [badgePulse, setBadgePulse] = useState(false)
  const prevCount = useRef(cartCount)

  // A small pulse on the cart badge whenever something is added
  useEffect(() => {
    const increased = cartCount > prevCount.current
    prevCount.current = cartCount
    if (increased) {
      setBadgePulse(true)
      const timer = setTimeout(() => setBadgePulse(false), 320)
      return () => clearTimeout(timer)
    }
  }, [cartCount])

  // Close the profile menu on navigation, an outside click, or Escape
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])
  useEffect(() => {
    function onDocClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    function onKey(e) {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  function onLogoClick(e) {
    // Clicking the logo goes home — and refreshes the page if already home
    if (location.pathname === '/') {
      e.preventDefault()
      window.location.reload()
    }
  }

  return (
    <>
    <div className="topbar">
      <span>{t.topBarNote}</span>
      <span>{t.paymentHelp}</span>
    </div>
    <header className="header">
      <Link to="/" className="logo" onClick={onLogoClick}>
        <LogoMark />
        <span>{t.shopName}</span>
      </Link>
      <nav className="nav">
        <Link to="/">{t.home}</Link>
        <Link to="/services">{t.services}</Link>
        <Link to="/cart">
          {t.cart} {cartCount > 0 && <span className={`badge ${badgePulse ? 'pulse' : ''}`}>{cartCount}</span>}
        </Link>
        <Link to="/wishlist">{t.wishlist}</Link>
        {user ? (
          <div className="profile-menu" ref={menuRef}>
            <button
              className="profile-btn"
              onClick={() => setMenuOpen((open) => !open)}
              aria-haspopup="true"
              aria-expanded={menuOpen}
            >
              <span className="avatar-sm">{(user.name || '?').trim().charAt(0).toUpperCase()}</span>
              <span className="profile-btn-name">{user.name}</span>
              <span className="caret">▾</span>
            </button>
            {menuOpen && (
              <div className="profile-dropdown">
                <div className="dropdown-head">
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </div>
                <Link to="/profile">{t.myProfile}</Link>
                <Link to="/profile#my-orders">{t.myOrders}</Link>
                <Link to="/wishlist">{t.wishlist}</Link>
                <button onClick={logoutUser}>{t.logout}</button>
              </div>
            )}
          </div>
        ) : (
          <>
            <Link to="/login">{t.login}</Link>
            <Link to="/register">{t.register}</Link>
          </>
        )}
        <button className="lang-btn" onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}>
          {lang === 'en' ? 'বাংলা' : 'English'}
        </button>
      </nav>
    </header>
    </>
  )
}
