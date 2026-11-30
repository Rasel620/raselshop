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
          {t.cart} {cartCount > 0 && <span className="badge">{cartCount}</span>}
        </Link>
        <Link to="/wishlist">{t.wishlist}</Link>
        {user ? (
          <>
            <Link to="/profile" className="user-name">{user.name}</Link>
            <button className="lang-btn" onClick={logoutUser}>{t.logout}</button>
          </>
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
