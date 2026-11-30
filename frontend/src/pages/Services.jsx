import { useStore } from '../context/StoreContext'

// "Our Services" — everything a customer needs to know about shopping
// here (delivery, payment, returns, warranty, support), on its own page
// instead of a strip on the home page.
export default function Services() {
  const { t } = useStore()
  const items = [
    { title: t.homeDelivery, text: t.svcDeliveryText },
    { title: t.svcPaymentTitle, text: t.svcPaymentText },
    { title: t.returnPolicy, text: t.svcReturnText },
    { title: t.svcWarrantyTitle, text: t.svcWarrantyText },
    { title: t.svcConfirmTitle, text: t.svcConfirmText },
    { title: t.svcSupportTitle, text: t.svcSupportText },
  ]
  return (
    <main>
      <section className="hero">
        <h1>{t.services}</h1>
        <p>{t.aboutShopText}</p>
      </section>
      <div className="services-grid">
        {items.map((it) => (
          <section key={it.title} className="card-box">
            <h3>{it.title}</h3>
            <p>{it.text}</p>
          </section>
        ))}
      </div>
    </main>
  )
}
