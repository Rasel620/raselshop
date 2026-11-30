import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useStore } from '../context/StoreContext'
import GoogleButton from '../components/GoogleButton'

// Customers register with: full name, email, phone number and a password.
export default function Register() {
  const { t, saveUser } = useStore()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [phoneError, setPhoneError] = useState('')

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    if (e.target.name === 'phone') setPhoneError('')
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!/^01[3-9]\d{8}$/.test(form.phone.trim())) {
      setPhoneError(t.phoneInvalid)
      return
    }
    try {
      const data = await api.register(form)
      saveUser(data.token, data.user)
      navigate('/')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="center">
      <h2>{t.createAccount}</h2>
      <form className="form narrow" onSubmit={submit}>
        <label>{t.fullName}
          <input name="name" required value={form.name} onChange={change} />
        </label>
        <label>{t.email}
          <input name="email" type="email" required value={form.email} onChange={change} />
        </label>
        <label>{t.phone}
          <input name="phone" required value={form.phone} onChange={change} className={phoneError ? 'input-error' : ''} />
          {phoneError && <span className="field-error">{phoneError}</span>}
        </label>
        <label>{t.password}
          <input name="password" type="password" required minLength="6" value={form.password} onChange={change} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn">{t.register}</button>
      </form>
      <GoogleButton />
      <p>
        {t.alreadyHaveAccount} <Link to="/login" className="link">{t.login}</Link>
      </p>
    </main>
  )
}
