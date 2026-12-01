import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { FALLBACK_IMG, productName } from '../i18n'

export default function Cart() {
  const { t, lang, cart, setQuantity, removeFromCart, cartTotal } = useStore()

  if (cart.length === 0) {
    return (
      <main>
        <h2>{t.yourCart}</h2>
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
          </div>
          <p>{t.cartEmpty}</p>
          <Link to="/" className="btn inline">{t.continueShopping}</Link>
        </div>
      </main>
    )
  }

  return (
    <main>
      <h2>{t.yourCart}</h2>
      <div className="cart-list">
        {cart.map(({ product, quantity }) => (
          <div key={product.id} className="cart-item">
            <img
              src={product.image_url || FALLBACK_IMG}
              alt={product.name_en}
              onError={(e) => { if (e.currentTarget.src !== FALLBACK_IMG) e.currentTarget.src = FALLBACK_IMG }}
            />
            <div className="cart-info">
              <strong>{productName(product, lang)}</strong>
              <span>৳{product.price.toLocaleString()}</span>
            </div>
            <div className="qty">
              <button onClick={() => setQuantity(product.id, quantity - 1)}>−</button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity(product.id, quantity + 1)}>+</button>
            </div>
            <strong>৳{(product.price * quantity).toLocaleString()}</strong>
            <button className="btn danger small" onClick={() => removeFromCart(product.id)}>
              {t.remove}
            </button>
          </div>
        ))}
      </div>
      <div className="summary">
        <div><span>{t.subtotal}</span><span>৳{cartTotal.toLocaleString()}</span></div>
        <div><span>{t.delivery}</span><span>{t.calculatedAtCheckout}</span></div>
        <div className="total"><span>{t.total}</span><span>৳{cartTotal.toLocaleString()}</span></div>
        <Link to="/checkout" className="btn">{t.checkout}</Link>
      </div>
    </main>
  )
}
