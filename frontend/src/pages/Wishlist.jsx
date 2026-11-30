import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import ProductCard from '../components/ProductCard'

export default function Wishlist() {
  const { t, wishlist } = useStore()

  return (
    <main>
      <h2>{t.wishlist}</h2>
      {wishlist.length === 0 ? (
        <p className="center">
          {t.wishlistEmpty} <Link to="/" className="link">{t.continueShopping}</Link>
        </p>
      ) : (
        <div className="grid">
          {wishlist.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  )
}
