import { useEffect, useState } from 'react'
import { api } from '../api'
import { useStore } from '../context/StoreContext'

// Dismissible notice/offer bar above the header. The owner sets the text
// in the admin panel (Announcement view). Closing stores the current
// text; when the owner changes the text, the bar appears again.
export default function AnnouncementBar() {
  const { t, lang } = useStore()
  const [data, setData] = useState(null)
  const [closed, setClosed] = useState(false)

  useEffect(() => {
    api.getAnnouncement().then(setData).catch(() => {})
  }, [])

  if (!data || !data.enabled) return null
  const text = (lang === 'bn' ? data.text_bn : data.text_en) || data.text_en || data.text_bn
  if (!text) return null
  const signature = `${data.text_en}|${data.text_bn}`
  if (closed || localStorage.getItem('announcement_dismissed') === signature) return null

  function close() {
    localStorage.setItem('announcement_dismissed', signature)
    setClosed(true)
  }

  return (
    <div className="announce-bar">
      <span>{text}</span>
      <button className="announce-close" onClick={close} aria-label={t.closeAnnouncement}>
        ✕
      </button>
    </div>
  )
}
