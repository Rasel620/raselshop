import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useStore } from '../context/StoreContext'
import GoogleButton from '../components/GoogleButton'

export default function Login() {
  const { t, saveUser } = useStore()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      const data = await api.loginUser(email, password)
      saveUser(data.token, data.user)
      navigate('/')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="center">
      <h2>{t.login}</h2>
      <form className="form narrow" onSubmit={submit}>
        <label>{t.email}
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>{t.password}
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn">{t.login}</button>
      </form>
      <GoogleButton />
      <p>
        {t.noAccount} <Link to="/register" className="link">{t.register}</Link>
      </p>
    </main>
  )
}
