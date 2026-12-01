import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useStore } from '../context/StoreContext'
import { FALLBACK_IMG, productDescription, productName } from '../i18n'
import ProductCard from '../components/ProductCard'

// Daraz-style product details page:
// image left, title/rating/price/quantity/buttons in the middle,
// delivery options in a right-hand card, details + related products below.
export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t, lang, addToCart, showToast } = useStore()
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState('')

  useEffect(() => {
    setQuantity(1)
    api
      .getProduct(id)
      .then((p) => {
        setProduct(p)
        api
          .getProducts('', p.category)
          .then((all) => setRelated(all.filter((x) => x.id !== p.id).slice(0, 4)))
          .catch(() => {})
      })
      .catch((e) => setError(e.message))
  }, [id])

  // The tab title names the product being viewed
  useEffect(() => {
    if (product) document.title = `${productName(product, lang)} · ${t.shopName}`
  }, [product, lang, t])

  if (error) return <main><p className="error">{error}</p></main>
  if (!product) {
    return (
      <main aria-hidden="true">
        <div className="skl skl-line" style={{ width: '35%' }} />
        <div className="skl" style={{ height: 320, marginTop: 12 }} />
        <div className="skl skl-line" />
        <div className="skl skl-line short" />
      </main>
    )
  }

  const discount = product.old_price
    ? Math.round((1 - product.price / product.old_price) * 100)
    : 0

  function buyNow() {
    addToCart(product, quantity)
    navigate('/checkout')
  }

  function addWithToast() {
    addToCart(product, quantity)
    showToast(t.addedToCart)
  }

  return (
    <main>
      <p className="breadcrumb">
        <Link to="/">{t.home}</Link> / <span>{product.category}</span> /{' '}
        <strong>{productName(product, lang)}</strong>
      </p>

      <div className="detail-page">
        <div className="detail-image">
          <img
            src={product.image_url || FALLBACK_IMG}
            alt={product.name_en}
            onError={(e) => { if (e.currentTarget.src !== FALLBACK_IMG) e.currentTarget.src = FALLBACK_IMG }}
          />
          {discount > 0 && <span className="discount">-{discount}%</span>}
        </div>

        <div className="detail-info">
          <h1>{productName(product, lang)}</h1>
          <p className="brand-row">
            {t.category}: <strong>{product.category}</strong>
          </p>

          <div className="price-block">
            <span className="price-now">৳{product.price.toLocaleString()}</span>
            {product.old_price && (
              <span className="price-old">
                <s>৳{product.old_price.toLocaleString()}</s> -{discount}%
              </span>
            )}
          </div>

          <p className={product.stock > 0 ? 'stock-ok' : 'stock-out'}>
            {product.stock > 0 ? `${t.inStock} (${product.stock})` : t.outOfStock}
          </p>

          <div className="qty-row">
            <span>{t.quantity}</span>
            <div className="qty">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity(Math.min(product.stock || 1, quantity + 1))}>+</button>
            </div>
          </div>

          <div className="buy-row">
            <button className="btn buy-now" disabled={product.stock < 1} onClick={buyNow}>
              {t.buyNow}
            </button>
            <button
              className="btn add-cart"
              disabled={product.stock < 1}
              onClick={addWithToast}
            >
              {t.addToCart}
            </button>
          </div>
        </div>

        <aside className="delivery-card">
          <h4>{t.deliveryOptions}</h4>
          <p>{t.homeDelivery}</p>
          <p>{t.deliveryCharge}</p>
          <p>{t.codAvailable}</p>
          <p>{t.returnPolicy}</p>
          <p>{t.warranty}</p>
        </aside>
      </div>

      <section className="details-section">
        <h3>{t.productDetails}</h3>
        <p>{productDescription(product, lang)}</p>
      </section>

      {related.length > 0 && (
        <section>
          <h3>{t.relatedProducts}</h3>
          <div className="grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
