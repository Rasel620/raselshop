import { useEffect, useState } from 'react'
import { api } from '../api'
import { useStore } from '../context/StoreContext'

const emptyProduct = {
  name_en: '', name_bn: '', description_en: '', description_bn: '',
  price: '', old_price: '', category: 'General', keywords: '', image_url: '', stock: '',
}
const STATUSES = ['pending', 'confirmed', 'delivered', 'cancelled']

export default function Admin() {
  const { t } = useStore()
  const [token, setToken] = useState(localStorage.getItem('admin_token') || '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [step, setStep] = useState('login') // login -> code (email verification)
  const [code, setCode] = useState('')
  const [devCode, setDevCode] = useState('')
  const [error, setError] = useState('')
  const [tab, setTab] = useState('products')
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [form, setForm] = useState(emptyProduct)
  const [editingId, setEditingId] = useState(null)
  const [profile, setProfile] = useState(null)

  async function loadAll() {
    try {
      setProducts(await api.getProducts())
      setOrders(await api.getOrders())
      setProfile(await api.adminProfile())
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => {
    if (token) loadAll()
  }, [token])

  async function login(e) {
    e.preventDefault()
    setError('')
    try {
      // Step 1: email + password — a 6-digit code is sent to the admin email
      const res = await api.adminLogin(email, password)
      setDevCode(res.dev_code || '')
      setStep('code')
    } catch {
      setError('Wrong email or password')
    }
  }

  async function verify(e) {
    e.preventDefault()
    setError('')
    try {
      // Step 2: only the emailed code completes the admin login
      const res = await api.adminVerify(email, code)
      localStorage.setItem('admin_token', res.token)
      setToken(res.token)
    } catch (err) {
      setError(err.message)
    }
  }

  function logout() {
    localStorage.removeItem('admin_token')
    setToken('')
  }

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function saveProduct(e) {
    e.preventDefault()
    const payload = {
      ...form,
      price: parseFloat(form.price),
      old_price: form.old_price ? parseFloat(form.old_price) : null,
      stock: parseInt(form.stock || '0', 10),
    }
    try {
      if (editingId) await api.updateProduct(editingId, payload)
      else await api.createProduct(payload)
      setForm(emptyProduct)
      setEditingId(null)
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  function editProduct(p) {
    setForm({ ...p, old_price: p.old_price ?? '' })
    setEditingId(p.id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function deleteProduct(id) {
    if (!confirm('Delete this product?')) return
    await api.deleteProduct(id)
    loadAll()
  }

  async function changeStatus(id, status) {
    await api.updateOrderStatus(id, status)
    loadAll()
  }

  if (!token) {
    return (
      <main className="center">
        <h2>{t.adminLogin}</h2>
        {step === 'login' ? (
          <form className="form narrow" onSubmit={login}>
            <label>{t.email}
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>{t.password}
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            {error && <p className="error">{error}</p>}
            <button className="btn">{t.login}</button>
          </form>
        ) : (
          <form className="form narrow" onSubmit={verify}>
            <p className="note">{t.codeSent}</p>
            {devCode && <p className="note">{t.devCodeNote} <strong>{devCode}</strong></p>}
            <label>{t.enterCode}
              <input value={code} onChange={(e) => setCode(e.target.value)} required maxLength="6" inputMode="numeric" />
            </label>
            {error && <p className="error">{error}</p>}
            <button className="btn">{t.verify}</button>
          </form>
        )}
      </main>
    )
  }

  return (
    <main>
      <div className="admin-head">
        <h2>{t.admin}</h2>
        <button className="btn small danger" onClick={logout}>{t.logout}</button>
      </div>
      {profile && (
        <section className="admin-profile">
          <div className="profile-head">
            <div className="avatar">R</div>
            <div>
              <h3>{t.adminProfile}</h3>
              <p className="note">{profile.email} · {profile.shop_name}</p>
            </div>
          </div>
          <div className="stat-grid">
            <div className="stat-card"><span>{t.totalProducts}</span><strong>{profile.total_products}</strong></div>
            <div className="stat-card"><span>{t.totalOrders}</span><strong>{profile.total_orders}</strong></div>
            <div className="stat-card"><span>{t.pendingOrders}</span><strong>{profile.pending_orders}</strong></div>
            <div className="stat-card"><span>{t.totalRevenue}</span><strong>৳{profile.total_revenue.toLocaleString()}</strong></div>
          </div>
          {profile.low_stock.length > 0 && (
            <p className="suggestion">
              {t.lowStock}: {profile.low_stock.map((p) => `${p.name} (${p.stock})`).join(', ')}
            </p>
          )}
        </section>
      )}
      <div className="chips">
        <button className={`chip ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
          {t.products} ({products.length})
        </button>
        <button className={`chip ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
          {t.orders} ({orders.length})
        </button>
      </div>
      {error && <p className="error">{error}</p>}

      {tab === 'products' && (
        <>
          <form className="form" onSubmit={saveProduct}>
            <h3>{editingId ? t.edit : t.addProduct}</h3>
            <label>{t.nameEn}<input name="name_en" required value={form.name_en} onChange={change} /></label>
            <label>{t.nameBn}<input name="name_bn" value={form.name_bn} onChange={change} /></label>
            <label>{t.descEn}<textarea name="description_en" rows="2" value={form.description_en} onChange={change} /></label>
            <label>{t.descBn}<textarea name="description_bn" rows="2" value={form.description_bn} onChange={change} /></label>
            <div className="row">
              <label>{t.price}<input name="price" type="number" step="0.01" required value={form.price} onChange={change} /></label>
              <label>{t.oldPrice}<input name="old_price" type="number" step="0.01" value={form.old_price} onChange={change} /></label>
            </div>
            <div className="row">
              <label>{t.category}<input name="category" value={form.category} onChange={change} /></label>
              <label>{t.stock}<input name="stock" type="number" value={form.stock} onChange={change} /></label>
            </div>
            <label>{t.keywords}<input name="keywords" value={form.keywords} onChange={change} /></label>
            <label>{t.imageUrl}<input name="image_url" value={form.image_url} onChange={change} /></label>
            <div className="row">
              <button className="btn">{t.save}</button>
              {editingId && (
                <button type="button" className="btn danger" onClick={() => { setForm(emptyProduct); setEditingId(null) }}>
                  {t.cancel}
                </button>
              )}
            </div>
          </form>

          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>{t.products}</th><th>{t.category}</th><th>{t.price}</th><th>{t.stock}</th><th></th></tr></thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td><td>{p.name_en}</td><td>{p.category}</td>
                    <td>৳{p.price.toLocaleString()}</td><td>{p.stock}</td>
                    <td>
                      <button className="btn small" onClick={() => editProduct(p)}>{t.edit}</button>{' '}
                      <button className="btn small danger" onClick={() => deleteProduct(p.id)}>{t.delete}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'orders' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>{t.date}</th><th>{t.customer}</th><th>{t.items}</th><th>{t.total}</th><th>{t.paymentMethod}</th><th>{t.status}</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td>{o.created_at ? new Date(o.created_at).toLocaleString() : ''}</td>
                  <td>{o.customer_name}<br /><small>{o.phone}<br />{o.address}</small></td>
                  <td>{o.items.map((i) => `${i.product_name} ×${i.quantity}`).join(', ')}</td>
                  <td>৳{o.total.toLocaleString()}</td>
                  <td>{o.payment_method}{o.payment_number ? ` (${o.payment_number})` : ''}</td>
                  <td>
                    <select value={o.status} onChange={(e) => changeStatus(o.id, e.target.value)}>
                      {STATUSES.map((s) => <option key={s} value={s}>{t[s]}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
