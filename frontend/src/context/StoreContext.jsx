import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { translations } from '../i18n'

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  // English is the default language
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'en')
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || null
    } catch {
      return null
    }
  })

  function saveUser(token, userData) {
    localStorage.setItem('user_token', token)
    localStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)
  }

  function logoutUser() {
    localStorage.removeItem('user_token')
    localStorage.removeItem('user')
    setUser(null)
  }

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cart')) || []
    } catch {
      return []
    }
  })

  useEffect(() => localStorage.setItem('lang', lang), [lang])
  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart])

  const t = translations[lang]

  function addToCart(product, quantity = 1) {
    // Never let the cart hold more than the available stock — otherwise
    // the order only fails at the very end of checkout.
    const cap = typeof product.stock === 'number' && product.stock > 0 ? product.stock : quantity
    setCart((prev) => {
      const found = prev.find((i) => i.product.id === product.id)
      if (found) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(cap, i.quantity + quantity) }
            : i
        )
      }
      return [...prev, { product, quantity: Math.min(cap, quantity) }]
    })
  }

  function removeFromCart(productId) {
    setCart((prev) => prev.filter((i) => i.product.id !== productId))
  }

  function setQuantity(productId, quantity) {
    if (quantity < 1) return removeFromCart(productId)
    setCart((prev) =>
      prev.map((i) => {
        if (i.product.id !== productId) return i
        const cap = typeof i.product.stock === 'number' && i.product.stock > 0 ? i.product.stock : quantity
        return { ...i, quantity: Math.min(cap, quantity) }
      })
    )
  }

  function clearCart() {
    setCart([])
  }

  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('wishlist')) || []
    } catch {
      return []
    }
  })

  useEffect(() => localStorage.setItem('wishlist', JSON.stringify(wishlist)), [wishlist])

  function toggleWishlist(product) {
    setWishlist((prev) =>
      prev.some((p) => p.id === product.id)
        ? prev.filter((p) => p.id !== product.id)
        : [...prev, product]
    )
  }

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0)
  const cartTotal = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0)

  // Small toast confirmation (e.g. "Added to cart"), auto-dismissing
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)
  function showToast(message) {
    setToast(message)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2400)
  }

  return (
    <StoreContext.Provider
      value={{ lang, setLang, t, cart, addToCart, removeFromCart, setQuantity, clearCart, cartCount, cartTotal, user, saveUser, logoutUser, wishlist, toggleWishlist, toast, showToast }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  return useContext(StoreContext)
}
