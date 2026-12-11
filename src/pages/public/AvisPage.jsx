import { useState } from 'react'
import toast from 'react-hot-toast'
import { Star, Loader2, Heart } from 'lucide-react'
import Navbar from '../../components/common/Navbar'
import Footer from '../../components/common/Footer'
import api from '../../api/axios'
import { useT } from '../../i18n'

// Page publique (accessible par QR) : laisser un avis + rejoindre la fidelite.
export default function AvisPage() {
  const { t, lang } = useT()
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [name, setName] = useState('')
  const [comment, setComment] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const [ly, setLy] = useState({ name: '', email: '', phone: '', birthday: '', consent: true })
  const [lyBusy, setLyBusy] = useState(false)
  const [lyDone, setLyDone] = useState(false)

  const submitReview = async (e) => {
    e.preventDefault()
    if (!rating) { toast.error(t('avis.rating')); return }
    setBusy(true)
    try {
      await api.post('/feedback', { name, rating, comment, lang, source: 'qr' })
      setSent(true)
    } catch { toast.error(t('assistant.error')) } finally { setBusy(false) }
  }

  const submitLoyalty = async (e) => {
    e.preventDefault()
    if (!ly.name.trim() || !ly.email.trim()) { toast.error(t('avis.required')); return }
    setLyBusy(true)
    try {
      await api.post('/loyalty/signup', { ...ly, consentEmail: ly.consent, lang, source: 'avis' })
      setLyDone(true)
    } catch { toast.error(t('assistant.error')) } finally { setLyBusy(false) }
  }

  const field = 'w-full rounded-xl border border-border px-4 py-2.5 text-sm focus:outline-none focus:border-primary'

  return (
    <div className="min-h-screen bg-cream font-body">
      <Navbar />
      <div className="max-w-xl mx-auto px-4 py-10">
        {/* Avis */}
        <div className="bg-white rounded-2xl border border-border p-6 shadow-card">
          <h1 className="font-display text-2xl font-bold text-text-dark">{t('avis.title')}</h1>
          <p className="text-text-light text-sm mt-1">{t('avis.subtitle')}</p>
          {sent ? (
            <p className="mt-6 text-center text-primary font-semibold py-8">{t('avis.thanks')}</p>
          ) : (
            <form onSubmit={submitReview} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-text-dark mb-1">{t('avis.rating')}</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => setRating(n)} aria-label={`${n}`}>
                      <Star size={30} className={(hover || rating) >= n ? 'text-amber-400 fill-amber-400' : 'text-stone-300'} />
                    </button>
                  ))}
                </div>
              </div>
              <input className={field} placeholder={t('avis.yourName')} value={name} onChange={(e) => setName(e.target.value)} />
              <textarea className={`${field} min-h-[96px]`} placeholder={t('avis.comment')} value={comment} onChange={(e) => setComment(e.target.value)} />
              <button type="submit" disabled={busy} className="w-full rounded-xl bg-primary text-white py-3 font-semibold hover:bg-primary-dark disabled:opacity-60 inline-flex items-center justify-center gap-2">
                {busy ? <Loader2 size={18} className="animate-spin" /> : null} {t('avis.submit')}
              </button>
            </form>
          )}
        </div>

        {/* Fidelite */}
        <div className="bg-white rounded-2xl border border-border p-6 shadow-card mt-6">
          <h2 className="font-display text-xl font-bold text-text-dark inline-flex items-center gap-2"><Heart size={18} className="text-primary" /> {t('avis.loyaltyTitle')}</h2>
          <p className="text-text-light text-sm mt-1">{t('avis.loyaltySub')}</p>
          {lyDone ? (
            <p className="mt-6 text-center text-primary font-semibold py-6">{t('avis.joined')}</p>
          ) : (
            <form onSubmit={submitLoyalty} className="mt-5 space-y-3">
              <input className={field} placeholder={t('avis.yourName')} value={ly.name} onChange={(e) => setLy({ ...ly, name: e.target.value })} />
              <input className={field} type="email" placeholder={t('avis.email')} value={ly.email} onChange={(e) => setLy({ ...ly, email: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <input className={field} placeholder={t('avis.phone')} value={ly.phone} onChange={(e) => setLy({ ...ly, phone: e.target.value })} />
                <input className={field} placeholder={t('avis.birthday')} value={ly.birthday} onChange={(e) => setLy({ ...ly, birthday: e.target.value })} />
              </div>
              <label className="flex items-start gap-2 text-sm text-text-medium">
                <input type="checkbox" checked={ly.consent} onChange={(e) => setLy({ ...ly, consent: e.target.checked })} className="mt-1" />
                {t('avis.consent')}
              </label>
              <button type="submit" disabled={lyBusy} className="w-full rounded-xl bg-primary text-white py-3 font-semibold hover:bg-primary-dark disabled:opacity-60 inline-flex items-center justify-center gap-2">
                {lyBusy ? <Loader2 size={18} className="animate-spin" /> : null} {t('avis.join')}
              </button>
            </form>
          )}
        </div>
      </div>
      <Footer />
    </div>
  )
}
