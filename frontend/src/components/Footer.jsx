import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { LogoMark } from './Header'

export default function Footer() {
  const { t } = useStore()

  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-col">
          <div className="logo footer-logo">
            <LogoMark size={32} />
            <span>{t.shopName}</span>
          </div>
          <p>{t.footerAbout}</p>
        </div>

        <div className="footer-col">
          <h4>{t.quickLinks}</h4>
          <Link to="/">{t.home}</Link>
          <Link to="/cart">{t.cart}</Link>
          <Link to="/wishlist">{t.wishlist}</Link>
          <Link to="/profile">{t.profile}</Link>
        </div>

        <div className="footer-col">
          <h4>{t.customerService}</h4>
          <Link to="/profile">{t.trackOrder}</Link>
          <Link to="/services">{t.services}</Link>
          <Link to="/services">{t.returnPolicy}</Link>
          <span>{t.paymentHelp}</span>
        </div>

        <div className="footer-col">
          <h4>{t.contact}</h4>
          <span>Email: support@raselshop.com</span>
        </div>
      </div>

      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} {t.shopName}. {t.rights}
        </span>
      </div>
    </footer>
  )
}
