import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useStore } from '../context/StoreContext'
import { FALLBACK_IMG } from '../i18n'

const emptyProduct = {
  name_en: '', name_bn: '', description_en: '', description_bn: '',
  price: '', old_price: '', category: 'General', keywords: '', image_url: '', stock: '',
}
const STATUSES = ['pending', 'confirmed', 'delivered', 'cancelled']

function money(n) {
  return `৳${Number(n || 0).toLocaleString()}`
}

export default function Admin() {
  const { t } = useStore()
  const [token, setToken] = useState(localStorage.getItem('admin_token') || '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [step, setStep] = useState('login') // login -> code (email verification)
  const [code, setCode] = useState('')
  const [devCode, setDevCode] = useState('')
  const [error, setError] = useState('')
  const [view, setView] = useState('dashboard')
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [users, setUsers] = useState([])
  const [categories, setCategories] = useState([])
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(emptyProduct)
  const [editingId, setEditingId] = useState(null)
  const [productSearch, setProductSearch] = useState('')
  const [orderSearch, setOrderSearch] = useState('')
  const [orderFilter, setOrderFilter] = useState('all')
  const [customerSearch, setCustomerSearch] = useState('')
  const [expandedOrder, setExpandedOrder] = useState(null)
  const [newCategory, setNewCategory] = useState('')
  const [renamingId, setRenamingId] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [loading, setLoading] = useState(true)
  const [announcement, setAnnouncement] = useState({ enabled: true, text_en: '', text_bn: '' })
  const [annSaved, setAnnSaved] = useState(false)

  async function loadAll() {
    const [p, o, u, c, pr, an] = await Promise.all([
      api.getProducts().catch(() => null),
      api.getOrders().catch(() => null),
      api.getUsersAdmin().catch(() => null),
      api.getCategoriesAdmin().catch(() => null),
      api.adminProfile().catch(() => null),
      api.getAnnouncement().catch(() => null),
    ])
    if (p) setProducts(p)
    if (o) setOrders(o)
    if (u) setUsers(u)
    if (c) setCategories(c)
    if (pr) setProfile(pr)
    if (an) setAnnouncement(an)
    setLoading(false)
  }

  async function saveAnnouncement() {
    setError('')
    setAnnSaved(false)
    try {
      const saved = await api.updateAnnouncement(announcement)
      setAnnouncement(saved)
      setAnnSaved(true)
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

  // ---------- Products ----------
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
      await loadAll()
      setView('products')
    } catch (err) {
      setError(err.message)
    }
  }

  function startAddProduct() {
    setForm(emptyProduct)
    setEditingId(null)
    setError('')
    setView('product-form')
  }

  function editProduct(p) {
    setForm({ ...p, old_price: p.old_price ?? '' })
    setEditingId(p.id)
    setView('product-form')
  }

  async function deleteProduct(id) {
    if (!confirm(t.delete + '?')) return
    setError('')
    try {
      await api.deleteProduct(id)
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  // ---------- Orders ----------
  async function changeStatus(id, status) {
    setError('')
    try {
      await api.updateOrderStatus(id, status)
      loadAll()
    } catch (err) {
      setError(err.message)
      loadAll()
    }
  }

  // ---------- Categories ----------
  async function addCategory(e) {
    e.preventDefault()
    setError('')
    try {
      await api.createCategory(newCategory)
      setNewCategory('')
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  async function saveRename(id) {
    setError('')
    try {
      await api.renameCategory(id, renameValue)
      setRenamingId(null)
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeCategory(c) {
    if (c.product_count > 0) {
      setError(t.categoryInUse)
      return
    }
    if (!confirm(t.deleteCategoryConfirm)) return
    try {
      await api.deleteCategory(c.id)
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  // ---------- Customers ----------
  async function removeUser(u) {
    if (!confirm(t.deleteUserConfirm)) return
    setError('')
    try {
      await api.deleteUserAdmin(u.id)
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  if (!token) {
    return (
      <main className="center admin-login">
        <div className="admin-brand">
          <img src="/logo-rs.png" alt="RaselShop" />
          <strong>RaselShop</strong>
        </div>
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

  const pendingCount = orders.filter((o) => o.status === 'pending').length
  const nav = [
    { key: 'dashboard', label: t.dashboard },
    { key: 'products', label: t.products, count: products.length },
    { key: 'product-form', label: t.addProduct },
    { key: 'categories', label: t.categories, count: categories.length },
    { key: 'orders', label: t.orders, count: pendingCount || null },
    { key: 'customers', label: t.customers, count: users.length },
    { key: 'announcement', label: t.announcement },
  ]

  const shownProducts = products.filter((p) =>
    `${p.name_en} ${p.name_bn} ${p.category}`.toLowerCase().includes(productSearch.toLowerCase())
  )
  const shownOrders = orders.filter((o) => {
    if (orderFilter !== 'all' && o.status !== orderFilter) return false
    const q = orderSearch.toLowerCase()
    return !q || `${o.id} ${o.customer_name} ${o.phone}`.toLowerCase().includes(q)
  })
  const shownUsers = users.filter((u) =>
    `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(customerSearch.toLowerCase())
  )

  return (
    <main className="admin-main">
      <div className="admin-layout">
        <aside className="admin-side">
          <div className="side-title">{t.admin} · {profile?.shop_name || 'RaselShop'}</div>
          {nav.map((item) => (
            <button
              key={item.key}
              className={`side-link ${view === item.key ? 'active' : ''}`}
              onClick={() => { setView(item.key); setError('') }}
            >
              <span>{item.label}</span>
              {item.count != null && <span className="side-count">{item.count}</span>}
            </button>
          ))}
          <div className="side-spacer" />
          <Link className="side-link" to="/">{t.viewShop}</Link>
          <button className="side-link" onClick={logout}>{t.logout}</button>
        </aside>

        <div className="admin-content">
          {error && <p className="error">{error}</p>}

          {loading ? (
            <div aria-hidden="true">
              <div className="skl skl-line" style={{ width: '30%', height: 24 }} />
              <div className="skl" style={{ height: 120, margin: '14px 0' }} />
              <div className="skl skl-line" />
              <div className="skl skl-line" />
              <div className="skl skl-line short" />
            </div>
          ) : (
            <>
          {view === 'dashboard' && (
            <>
              <h2 className="admin-title">{t.dashboard}</h2>
              {profile && (
                <>
                  <div className="stat-grid">
                    <div className="stat-card"><span>{t.totalProducts}</span><strong>{profile.total_products}</strong></div>
                    <div className="stat-card"><span>{t.totalOrders}</span><strong>{profile.total_orders}</strong></div>
                    <div className="stat-card"><span>{t.pendingOrders}</span><strong>{profile.pending_orders}</strong></div>
                    <div className="stat-card"><span>{t.totalCustomers}</span><strong>{profile.total_customers ?? users.length}</strong></div>
                    <div className="stat-card"><span>{t.totalRevenue}</span><strong>{money(profile.total_revenue)}</strong></div>
                  </div>
                  {profile.low_stock.length > 0 && (
                    <div className="low-stock-box">
                      <strong>{t.lowStock}:</strong>{' '}
                      {profile.low_stock.map((p) => `${p.name} (${p.stock})`).join(', ')}
                    </div>
                  )}
                </>
              )}
              <h3 className="admin-subtitle">{t.recentOrders}</h3>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>#</th><th>{t.date}</th><th>{t.customer}</th><th>{t.total}</th><th>{t.status}</th></tr></thead>
                  <tbody>
                    {orders.slice(0, 5).map((o) => (
                      <tr key={o.id}>
                        <td>{o.id}</td>
                        <td>{o.created_at ? new Date(o.created_at).toLocaleString() : ''}</td>
                        <td>{o.customer_name}<br /><small>{o.phone}</small></td>
                        <td>{money(o.total)}</td>
                        <td><span className={`status-chip st-${o.status}`}>{t[o.status]}</span></td>
                      </tr>
                    ))}
                    {orders.length === 0 && <tr><td colSpan="5">{t.noOrders}</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {view === 'products' && (
            <>
              <div className="toolbar-row">
                <h2 className="admin-title">{t.products}</h2>
                <input className="admin-search" placeholder={t.searchProductsPh} value={productSearch} onChange={(e) => setProductSearch(e.target.value)} />
                <button className="btn small" onClick={startAddProduct}>{t.addProduct}</button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th></th><th>{t.products}</th><th>{t.category}</th><th>{t.price}</th><th>{t.stock}</th><th></th></tr></thead>
                  <tbody>
                    {shownProducts.map((p) => (
                      <tr key={p.id}>
                        <td><img className="thumb" src={p.image_url || FALLBACK_IMG} alt="" onError={(e) => { if (e.currentTarget.src !== FALLBACK_IMG) e.currentTarget.src = FALLBACK_IMG }} /></td>
                        <td>{p.name_en}<br /><small>{p.name_bn}</small></td>
                        <td>{p.category}</td>
                        <td>{money(p.price)}</td>
                        <td>{p.stock < 5 ? <strong className="stock-low">{p.stock}</strong> : p.stock}</td>
                        <td className="actions-cell">
                          <button className="btn small" onClick={() => editProduct(p)}>{t.edit}</button>{' '}
                          <button className="btn small danger" onClick={() => deleteProduct(p.id)}>{t.delete}</button>
                        </td>
                      </tr>
                    ))}
                    {shownProducts.length === 0 && <tr><td colSpan="6">{t.noProductsFound || '—'}</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {view === 'product-form' && (
            <form className="form" onSubmit={saveProduct}>
              <h3>{editingId ? t.edit : t.addProduct}</h3>
              <div className="row">
                <label>{t.nameEn}<input name="name_en" required value={form.name_en} onChange={change} /></label>
                <label>{t.nameBn}<input name="name_bn" value={form.name_bn} onChange={change} /></label>
              </div>
              <label>{t.descEn}<textarea name="description_en" rows="2" value={form.description_en} onChange={change} /></label>
              <label>{t.descBn}<textarea name="description_bn" rows="2" value={form.description_bn} onChange={change} /></label>
              <div className="row">
                <label>{t.price}<input name="price" type="number" step="0.01" required value={form.price} onChange={change} /></label>
                <label>{t.oldPrice}<input name="old_price" type="number" step="0.01" value={form.old_price} onChange={change} /></label>
                <label>{t.stock}<input name="stock" type="number" value={form.stock} onChange={change} /></label>
              </div>
              <div className="row">
                <label>{t.category}
                  <input name="category" value={form.category} onChange={change} list="admin-category-list" />
                  <datalist id="admin-category-list">
                    {categories.map((c) => <option key={c.id} value={c.name} />)}
                  </datalist>
                </label>
                <label>{t.keywords}<input name="keywords" value={form.keywords} onChange={change} /></label>
              </div>
              <label>{t.imageUrl}<input name="image_url" value={form.image_url} onChange={change} /></label>
              {form.image_url && <img className="form-preview" src={form.image_url} alt="" />}
              <div className="row">
                <button className="btn">{t.save}</button>
                <button type="button" className="btn danger" onClick={() => setView('products')}>{t.cancel}</button>
              </div>
            </form>
          )}

          {view === 'categories' && (
            <>
              <h2 className="admin-title">{t.categories}</h2>
              <form className="toolbar-row" onSubmit={addCategory}>
                <input className="admin-search" placeholder={t.categoryName} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} required />
                <button className="btn small">{t.addCategory}</button>
              </form>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>{t.category}</th><th>{t.products}</th><th></th></tr></thead>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.id}>
                        <td>
                          {renamingId === c.id ? (
                            <input className="admin-search" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} />
                          ) : c.name}
                        </td>
                        <td>{c.product_count}</td>
                        <td className="actions-cell">
                          {renamingId === c.id ? (
                            <>
                              <button className="btn small" onClick={() => saveRename(c.id)}>{t.save}</button>{' '}
                              <button className="btn small danger" onClick={() => setRenamingId(null)}>{t.cancel}</button>
                            </>
                          ) : (
                            <>
                              <button className="btn small" onClick={() => { setRenamingId(c.id); setRenameValue(c.name) }}>{t.rename}</button>{' '}
                              <button className="btn small danger" onClick={() => removeCategory(c)}>{t.delete}</button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                    {categories.length === 0 && <tr><td colSpan="3">{t.noCategories}</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {view === 'orders' && (
            <>
              <div className="toolbar-row">
                <h2 className="admin-title">{t.orders}</h2>
                <input className="admin-search" placeholder={t.searchOrdersPh} value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} />
              </div>
              <div className="chips">
                <button className={`chip ${orderFilter === 'all' ? 'active' : ''}`} onClick={() => setOrderFilter('all')}>
                  {t.allStatus} ({orders.length})
                </button>
                {STATUSES.map((s) => (
                  <button key={s} className={`chip ${orderFilter === s ? 'active' : ''}`} onClick={() => setOrderFilter(s)}>
                    {t[s]} ({orders.filter((o) => o.status === s).length})
                  </button>
                ))}
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>#</th><th>{t.date}</th><th>{t.customer}</th><th>{t.items}</th><th>{t.total}</th><th>{t.paymentMethod}</th><th>{t.status}</th><th></th></tr>
                  </thead>
                  <tbody>
                    {shownOrders.map((o) => (
                      <Fragment key={o.id}>
                        <tr>
                          <td>{o.id}</td>
                          <td>{o.created_at ? new Date(o.created_at).toLocaleString() : ''}</td>
                          <td>{o.customer_name}<br /><small>{o.phone}</small></td>
                          <td>{o.items.map((i) => `${i.product_name} ×${i.quantity}`).join(', ')}</td>
                          <td>{money(o.total)}</td>
                          <td>{o.payment_method}{o.payment_number ? ` (${o.payment_number})` : ''}</td>
                          <td>
                            <select value={o.status} onChange={(e) => changeStatus(o.id, e.target.value)}>
                              {STATUSES.map((s) => <option key={s} value={s}>{t[s]}</option>)}
                            </select>
                          </td>
                          <td>
                            <button className="btn small" onClick={() => setExpandedOrder(expandedOrder === o.id ? null : o.id)}>
                              {expandedOrder === o.id ? t.hide : t.details}
                            </button>
                          </td>
                        </tr>
                        {expandedOrder === o.id && (
                          <tr className="detail-row">
                            <td colSpan="8">
                              <div className="order-detail">
                                <div>
                                  <strong>{t.address}</strong><br />
                                  {o.building && <>{o.building}<br /></>}
                                  {o.address}<br />
                                  {[o.area, o.city, o.region].filter(Boolean).join(', ')}
                                  {o.landmark && <><br />{o.landmark}</>}
                                  <br /><small>{o.delivery_label === 'office' ? 'Office' : 'Home'}</small>
                                </div>
                                <div>
                                  <strong>{t.items}</strong><br />
                                  {o.items.map((i) => (
                                    <div key={i.id}>{i.product_name} ×{i.quantity} — {money(i.price * i.quantity)}</div>
                                  ))}
                                </div>
                                <div>
                                  <strong>{t.total}</strong><br />
                                  {t.deliveryFee}: {money(o.delivery_fee)}<br />
                                  {t.discount}: −{money(o.discount)}
                                  {o.voucher_code && <> ({o.voucher_code})</>}<br />
                                  {t.total}: <strong>{money(o.total)}</strong>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))}
                    {shownOrders.length === 0 && <tr><td colSpan="8">{t.noOrders}</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {view === 'announcement' && (
            <>
              <h2 className="admin-title">{t.announcement}</h2>
              <form
                className="form"
                onSubmit={(e) => {
                  e.preventDefault()
                  saveAnnouncement()
                }}
              >
                <label style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <input
                    type="checkbox"
                    checked={announcement.enabled}
                    onChange={(e) => setAnnouncement({ ...announcement, enabled: e.target.checked })}
                    style={{ width: 18, height: 18 }}
                  />
                  {t.announcementEnabled}
                </label>
                <label>
                  {t.announcementEn}
                  <input
                    value={announcement.text_en}
                    onChange={(e) => setAnnouncement({ ...announcement, text_en: e.target.value })}
                    maxLength={300}
                  />
                </label>
                <label>
                  {t.announcementBn}
                  <input
                    value={announcement.text_bn}
                    onChange={(e) => setAnnouncement({ ...announcement, text_bn: e.target.value })}
                    maxLength={300}
                  />
                </label>
                <p className="note">{t.announcementHint}</p>
                {annSaved && <p className="ok-text">✓ {t.saved}</p>}
                <button className="btn">{t.save}</button>
              </form>
            </>
          )}

          {view === 'customers' && (
            <>
              <div className="toolbar-row">
                <h2 className="admin-title">{t.customers}</h2>
                <input className="admin-search" placeholder={t.searchCustomersPh} value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} />
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>{t.customer}</th><th>{t.email}</th><th>{t.phone}</th><th>{t.address}</th><th>{t.joined}</th><th>{t.orders}</th><th></th></tr></thead>
                  <tbody>
                    {shownUsers.map((u) => (
                      <tr key={u.id}>
                        <td>{u.name}<br /><small>{u.auth_provider}</small></td>
                        <td>{u.email}</td>
                        <td>{u.phone}</td>
                        <td><small>{u.address}</small></td>
                        <td>{u.created_at ? new Date(u.created_at).toLocaleDateString() : ''}</td>
                        <td>{u.order_count}</td>
                        <td>
                          <button className="btn small danger" onClick={() => removeUser(u)}>{t.delete}</button>
                        </td>
                      </tr>
                    ))}
                    {shownUsers.length === 0 && <tr><td colSpan="7">{t.noCustomers}</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}
            </>
          )}
        </div>
      </div>
    </main>
  )
}
