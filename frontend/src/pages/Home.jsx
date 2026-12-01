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
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {})
  }, [])

  // If loading takes a while, the free server is probably waking up —
  // say so instead of leaving a silent skeleton on screen.
  useEffect(() => {
    if (!loading) {
      setSlow(false)
      return
    }
    const timer = setTimeout(() => setSlow(true), 6000)
    return () => clearTimeout(timer)
  }, [loading])

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => {
      api
        .getProducts(search, category)
        .then((p) => {
          setProducts(p)
          setError('')
        })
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
        <img className="hero-logo" src="/logo-rs.png" alt="" aria-hidden="true" />
        <h1>{t.heroTitle}</h1>
        <p>{t.heroText}</p>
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
      {loading && slow && <p className="note center">{t.wakingNote}</p>}
      {loading ? (
        <div className="grid" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <div className="skl-card" key={i}>
              <div className="skl skl-img" />
              <div className="skl skl-line" />
              <div className="skl skl-line short" />
            </div>
          ))}
        </div>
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
