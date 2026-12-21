import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { MessageCircle, X, Send, Loader2 } from 'lucide-react'
import api from '../../api/axios'
import { useT } from '../../i18n'

// Rendu léger : **gras** et liens cliquables, sans dépendance markdown.
// Produit des noeuds React (pas d'injection HTML) ; les retours à la ligne
// sont gérés par la classe whitespace-pre-wrap du conteneur.
function renderRich(text) {
  if (!text) return null
  const nodes = []
  const re = /\*\*([^*]+)\*\*|(https?:\/\/[^\s)]+)/g
  let last = 0
  let key = 0
  let m
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index))
    if (m[1] !== undefined) {
      nodes.push(<strong key={key++}>{m[1]}</strong>)
    } else if (m[2]) {
      nodes.push(
        <a key={key++} href={m[2]} target="_blank" rel="noopener noreferrer" className="underline text-primary">{m[2]}</a>
      )
    }
    last = re.lastIndex
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

// Assistant conversationnel flottant (site). Appelle POST /assistant/chat.
export default function ChatWidget() {
  const { t, lang } = useT()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState([])
  // L'evenement MIAWEZON n'est evoque dans l'accueil que s'il est public (dashboard)
  const [eventPublic, setEventPublic] = useState(false)
  const endRef = useRef(null)

  // Masque l'assistant dans l'espace admin et sur les pages de billet/scan
  const hidden = pathname.startsWith('/admin') || pathname.startsWith('/miawezon/billet')

  // Etat public de l'evenement, pour choisir le message d'accueil (sans MIAWEZON tant que prive)
  useEffect(() => {
    if (hidden) return
    let active = true
    api.get('/miawezon/event')
      .then(({ data }) => { if (active) setEventPublic(!!data?.event?.published) })
      .catch(() => {})
    return () => { active = false }
  }, [hidden])

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{ role: 'assistant', content: t(eventPublic ? 'assistant.greeting' : 'assistant.greetingNoEvent') }])
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])

  const send = async (e) => {
    e?.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    const next = [...messages, { role: 'user', content: text }]
    setMessages(next)
    setInput('')
    setBusy(true)
    try {
      // On n'envoie que les tours user/assistant (sans le message d'accueil local)
      const history = next.filter((m, i) => !(i === 0 && m.role === 'assistant'))
      const { data } = await api.post('/assistant/chat', { messages: history, lang })
      const reply = data.reply || t('assistant.error')
      setMessages((m) => [...m, { role: 'assistant', content: data.reservationSaved ? `${reply}\n\n${t('assistant.reserved')}` : reply }])
    } catch {
      setMessages((m) => [...m, { role: 'assistant', content: t('assistant.error') }])
    } finally {
      setBusy(false)
    }
  }

  if (hidden) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('assistant.open')}
        className="fixed z-40 bottom-5 right-5 h-14 w-14 rounded-full bg-primary text-white shadow-hover flex items-center justify-center hover:bg-primary-dark transition"
      >
        {open ? <X size={22} /> : <MessageCircle size={24} />}
      </button>

      {open && (
        <div className="fixed z-40 bottom-24 right-5 w-[min(92vw,380px)] h-[min(70vh,540px)] bg-white rounded-2xl shadow-hover border border-border flex flex-col overflow-hidden">
          <div className="bg-primary text-white px-4 py-3 font-display font-bold flex items-center gap-2">
            <MessageCircle size={18} /> {t('assistant.title')}
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-cream">
            {messages.map((m, i) => (
              <div key={i} className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words ${m.role === 'user' ? 'ml-auto bg-primary text-white rounded-br-sm' : 'bg-white border border-border text-text-dark rounded-bl-sm'}`}>
                {m.role === 'assistant' ? renderRich(m.content) : m.content}
              </div>
            ))}
            {busy && <div className="bg-white border border-border rounded-2xl rounded-bl-sm px-3 py-2 w-fit"><Loader2 size={16} className="animate-spin text-primary" /></div>}
            <div ref={endRef} />
          </div>
          <form onSubmit={send} className="p-2 border-t border-border flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('assistant.placeholder')}
              className="flex-1 rounded-xl border border-border px-3 py-2 text-sm focus:outline-none focus:border-primary"
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label={t('assistant.send')}
              className="h-10 w-10 shrink-0 rounded-xl bg-primary text-white flex items-center justify-center hover:bg-primary-dark disabled:opacity-50">
              <Send size={17} />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
