import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useStore } from '../context/StoreContext'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

// "Continue with Google" — works once the owner puts the free
// VITE_GOOGLE_CLIENT_ID in frontend/.env (steps in the README).
export default function GoogleButton() {
  const { t, saveUser } = useStore()
  const navigate = useNavigate()
  const ref = useRef(null)

  useEffect(() => {
    if (!CLIENT_ID) return
    function init() {
      if (!window.google || !ref.current) return
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: async (res) => {
          try {
            const data = await api.googleAuth(res.credential)
            saveUser(data.token, data.user)
            navigate('/')
          } catch (e) {
            alert(e.message)
          }
        },
      })
      window.google.accounts.id.renderButton(ref.current, {
        theme: 'outline',
        size: 'large',
        width: 320,
      })
    }
    if (window.google) {
      init()
    } else {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.onload = init
      document.body.appendChild(script)
    }
  }, [])

  if (!CLIENT_ID) {
    return (
      <div className="google-box">
        <button type="button" className="google-btn" disabled>
          <span className="g-logo">G</span> {t.continueWithGoogle}
        </button>
        <p className="note">{t.googleNotSetup}</p>
      </div>
    )
  }
  return <div className="google-box"><div ref={ref}></div></div>
}
