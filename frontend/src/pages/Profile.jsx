import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useStore } from '../context/StoreContext'

export default function Profile() {
  const { t, user, saveUser, logoutUser, showToast } = useStore()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', phone: '', address: '' })
  const [orders, setOrders] = useState([])
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    setForm({ name: user.name || '', phone: user.phone || '', address: user.address || '' })
    api.myOrders().then(setOrders).catch(() => {})
    // Arriving from the header menu's "My Orders" jumps to the order list
    if (window.location.hash === '#my-orders') {
      setTimeout(() => document.getElementById('my-orders')?.scrollIntoView({ behavior: 'smooth' }), 150)
    }
  }, [user])

  if (!user) return null

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    try {
      const updated = await api.updateMe(form)
      saveUser(localStorage.getItem('user_token'), updated)
      setMsg(t.saved)
      showToast(t.saved)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main>
      <div className="profile-head">
        <div className="avatar">{(user.name || '?').trim().charAt(0).toUpperCase()}</div>
        <div>
          <h2>{t.myProfile}</h2>
          <p className="note">
            {user.email}
            {user.created_at && <> · {t.joined}: {new Date(user.created_at).toLocaleDateString()}</>}
          </p>
        </div>
        <button
          className="btn small danger profile-logout"
          onClick={() => { logoutUser(); navigate('/') }}
        >
          {t.logout}
        </button>
      </div>

      <form className="form" onSubmit={save}>
        <h3>{t.editProfile}</h3>
        <label>{t.fullName}
          <input name="name" required value={form.name} onChange={change} />
        </label>
        <label>{t.phone}
          <input name="phone" value={form.phone} onChange={change} />
        </label>
        <label>{t.address}
          <textarea name="address" rows="2" value={form.address} onChange={change} />
        </label>
        {error && <p className="error">{error}</p>}
        {msg && <p className="note">✓ {msg}</p>}
        <button className="btn">{t.save}</button>
      </form>

      <section className="orders-section" id="my-orders">
        <h3>{t.myOrders}</h3>
        {orders.length === 0 ? (
          <p className="note">{t.noOrders} <Link to="/" className="link">{t.continueShopping}</Link></p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>{t.date}</th><th>{t.items}</th><th>{t.total}</th><th>{t.status}</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>{o.id}</td>
                    <td>{o.created_at ? new Date(o.created_at).toLocaleDateString() : ''}</td>
                    <td>{o.items.map((i) => `${i.product_name} ×${i.quantity}`).join(', ')}</td>
                    <td>৳{o.total.toLocaleString()}</td>
                    <td><span className={`status-chip st-${o.status}`}>{t[o.status] || o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}
