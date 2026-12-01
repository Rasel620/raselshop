import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useStore } from '../context/StoreContext'

const REGIONS = ['Dhaka', 'Chattogram', 'Khulna', 'Rajshahi', 'Barishal', 'Sylhet', 'Rangpur', 'Mymensingh']
const PHONE_OK = /^01[3-9]\d{8}$/

export default function Checkout() {
  const { t, cart, cartTotal, clearCart, user } = useStore()
  const [form, setForm] = useState({
    customer_name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    building: '',
    landmark: '',
    region: 'Dhaka',
    city: '',
    area: '',
    delivery_label: 'home',
    payment_method: 'cod',
    payment_number: '',
  })
  const [voucher, setVoucher] = useState('')
  const [voucherState, setVoucherState] = useState('') // '' | 'ok' | 'bad'
  const [phoneError, setPhoneError] = useState('')
  const [payNumError, setPayNumError] = useState('')
  const [placed, setPlaced] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const deliveryFee = form.region === 'Dhaka' ? 60 : 120
  const discount = voucherState === 'ok' ? Math.round(cartTotal * 0.1) : 0
  const grandTotal = cartTotal - discount + deliveryFee
  const itemCount = cart.reduce((s, i) => s + i.quantity, 0)

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    if (e.target.name === 'phone') setPhoneError('')
    if (e.target.name === 'payment_number') setPayNumError('')
  }

  function applyVoucher() {
    setVoucherState(voucher.trim().toUpperCase() === 'WELCOME10' ? 'ok' : 'bad')
  }

  async function submit(e) {
    e.preventDefault()
    if (!PHONE_OK.test(form.phone.trim())) {
      setPhoneError(t.phoneInvalid)
      return
    }
    if (form.payment_method !== 'cod' && !PHONE_OK.test(form.payment_number.trim())) {
      setPayNumError(t.phoneInvalid)
      return
    }
    setBusy(true)
    setError('')
    try {
      const order = await api.createOrder({
        ...form,
        voucher_code: voucherState === 'ok' ? 'WELCOME10' : null,
        payment_number: form.payment_method === 'cod' ? null : form.payment_number,
        items: cart.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
      })
      setPlaced(order)
      clearCart()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (placed) {
    return (
      <main className="center">
        <div className="success-check" aria-hidden="true">✓</div>
        <h2>{t.orderSuccess}</h2>
        <p>{t.orderId}: #{placed.id} — {t.total}: ৳{placed.total.toLocaleString()}</p>
        <div className="row-center">
          <Link to="/" className="btn inline">{t.continueShopping}</Link>
          {user && <Link to="/profile#my-orders" className="btn inline add-cart">{t.myOrders}</Link>}
        </div>
      </main>
    )
  }

  if (cart.length === 0) {
    return (
      <main className="center">
        <p>{t.cartEmpty}</p>
        <Link to="/" className="btn inline">{t.continueShopping}</Link>
      </main>
    )
  }

  return (
    <main>
      <h2>{t.checkout}</h2>
      <form className="checkout-layout" onSubmit={submit}>
        <section className="checkout-form card-box">
          <h3>{t.deliveryInfo}</h3>
          <div className="form-grid">
            <label>{t.fullName}
              <input name="customer_name" required value={form.customer_name} onChange={change} placeholder={t.pleaseEnter} />
            </label>
            <label>{t.region}
              <select name="region" value={form.region} onChange={change}>
                {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
            <label>{t.phone}
              <input name="phone" required value={form.phone} onChange={change} placeholder="01XXXXXXXXX" className={phoneError ? 'input-error' : ''} />
              {phoneError && <span className="field-error">{phoneError}</span>}
            </label>
            <label>{t.city}
              <input name="city" required value={form.city} onChange={change} placeholder={t.chooseCity} />
            </label>
            <label>{t.building}
              <input name="building" value={form.building} onChange={change} placeholder={t.pleaseEnter} />
            </label>
            <label>{t.area}
              <input name="area" required value={form.area} onChange={change} placeholder={t.chooseArea} />
            </label>
            <label>{t.landmark}
              <input name="landmark" value={form.landmark} onChange={change} placeholder={t.pleaseEnter} />
            </label>
            <label>{t.address}
              <input name="address" required value={form.address} onChange={change} placeholder={t.addressHint} />
            </label>
          </div>

          <p className="label-title">{t.labelForDelivery}</p>
          <div className="label-toggle">
            <button type="button" className={form.delivery_label === 'home' ? 'active' : ''} onClick={() => setForm({ ...form, delivery_label: 'home' })}>{t.homeLabel}</button>
            <button type="button" className={form.delivery_label === 'office' ? 'active' : ''} onClick={() => setForm({ ...form, delivery_label: 'office' })}>{t.officeLabel}</button>
          </div>

          <h3>{t.paymentMethod}</h3>
          <div className="pay-methods">
            {['cod', 'bkash', 'rocket', 'nagad'].map((m) => (
              <label key={m} className={`pay-option ${form.payment_method === m ? 'active' : ''}`}>
                <input type="radio" name="payment_method" value={m} checked={form.payment_method === m} onChange={change} />
                {t[m]}
              </label>
            ))}
          </div>
          {form.payment_method !== 'cod' && (
            <>
              <p className="note">
                {form.payment_method === 'bkash' && t.payToBkash}
                {form.payment_method === 'rocket' && t.payToRocket}
                {form.payment_method === 'nagad' && t.payToNagad}
              </p>
              <label>{t.senderNumber}
                <input name="payment_number" required value={form.payment_number} onChange={change} className={payNumError ? 'input-error' : ''} />
                {payNumError && <span className="field-error">{payNumError}</span>}
              </label>
            </>
          )}
        </section>

        <aside className="checkout-side card-box">
          <div className="voucher-row">
            <input value={voucher} onChange={(e) => { setVoucher(e.target.value); setVoucherState('') }} placeholder={t.voucher} />
            <button type="button" className="btn small" onClick={applyVoucher}>{t.apply}</button>
          </div>
          {voucherState === 'ok' && <p className="note ok-text">{t.voucherApplied}</p>}
          {voucherState === 'bad' && <p className="field-error">{t.voucherInvalid}</p>}

          <h3>{t.orderSummary}</h3>
          <div className="summary">
            <div><span>{t.itemsTotal} ({itemCount})</span><span>৳{cartTotal.toLocaleString()}</span></div>
            <div><span>{t.deliveryFee}</span><span>৳{deliveryFee.toLocaleString()}</span></div>
            {discount > 0 && <div><span>{t.discount}</span><span>−৳{discount.toLocaleString()}</span></div>}
            <div className="total"><span>{t.total}</span><span>৳{grandTotal.toLocaleString()}</span></div>
            <p className="note">{t.vatNote}</p>
          </div>
          {error && <p className="error">{error}</p>}
          <button className="btn big-order" disabled={busy}>
            {busy && <span className="spinner" aria-hidden="true" />}
            {t.placeOrder}
          </button>
        </aside>
      </form>
    </main>
  )
}
