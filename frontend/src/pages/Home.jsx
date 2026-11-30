import { useEffect, useState } from 'react'
import { api } from '../api'
import { useStore } from '../context/StoreContext'
import ProductCard from '../components/ProductCard'

export default function Home() {
  const { t } = useStore()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [suggestion, setSuggestion] = useState('')
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => {
      api
        .getProducts(search, category)
        .then(setProducts)
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false))
      // "Did you mean ...?" — for spelling mistakes in the search box
      if (search.trim().length >= 3) {
        api
          .getSuggestion(search)
          .then((r) => setSuggestion(r.suggestion || ''))
          .catch(() => setSuggestion(''))
      } else {
        setSuggestion('')
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [search, category])

  return (
    <main>
      <section className="hero">
        <h1>{t.heroTitle}</h1>
        <p>{t.heroText}</p>
      </section>

      <section className="service-strip">
        <span>{t.homeDelivery}</span>
        <span>{t.codAvailable}</span>
        <span>{t.returnPolicy}</span>
        <span>{t.warrantyIncluded}</span>
      </section>

      <div className="toolbar">
        <input
          className="search"
          placeholder={t.searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="chips">
          <button
            className={`chip ${category === '' ? 'active' : ''}`}
            onClick={() => setCategory('')}
          >
            {t.allCategories}
          </button>
          {categories.map((c) => (
            <button
              key={c}
              className={`chip ${category === c ? 'active' : ''}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {suggestion && suggestion.toLowerCase() !== search.trim().toLowerCase() && (
        <p className="suggestion">
          {t.didYouMean}:{' '}
          <button className="suggestion-btn" onClick={() => setSearch(suggestion)}>
            {suggestion}
          </button>
          ?
        </p>
      )}

      {error && <p className="error">{t.loadError}</p>}
      {loading ? (
        <p className="center">{t.loading}</p>
      ) : products.length === 0 ? (
        <p className="center">{t.noProducts}</p>
      ) : (
        <div className="grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  )
}
