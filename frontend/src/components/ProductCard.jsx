import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { FALLBACK_IMG, productName } from '../i18n'

export default function ProductCard({ product }) {
  const { t, lang, addToCart, wishlist, toggleWishlist, showToast } = useStore()
  const discount = product.old_price
    ? Math.round((1 - product.price / product.old_price) * 100)
    : 0
  const wished = wishlist.some((p) => p.id === product.id)

  return (
    <div className="card">
      <Link to={`/product/${product.id}`}>
        <img
          src={product.image_url || FALLBACK_IMG}
          alt={product.name_en}
          loading="lazy"
          onError={(e) => { if (e.currentTarget.src !== FALLBACK_IMG) e.currentTarget.src = FALLBACK_IMG }}
        />
      </Link>
      {discount > 0 && <span className="discount">-{discount}%</span>}
      <button
        className={`heart ${wished ? 'active' : ''}`}
        onClick={() => toggleWishlist(product)}
        aria-label={t.wishlist}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill={wished ? '#e63946' : 'none'} stroke={wished ? '#e63946' : '#666'} strokeWidth="2">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
      </button>
      <div className="card-body">
        <span className="card-category">{product.category}</span>
        <Link to={`/product/${product.id}`} className="card-title">
          {productName(product, lang)}
        </Link>
        <div className="card-price">
          ৳{product.price.toLocaleString()}
          {product.old_price && <s>৳{product.old_price.toLocaleString()}</s>}
        </div>
        <button
          className="btn"
          disabled={product.stock < 1}
          onClick={() => {
            addToCart(product)
            showToast(t.addedToCart)
          }}
        >
          {product.stock < 1 ? t.outOfStock : t.addToCart}
        </button>
      </div>
    </div>
  )
}
