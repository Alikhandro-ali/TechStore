import React, { useState } from 'react'

export default function SupportBot({ lang }) {
  const kk = lang === 'kk'
  const [opened, setOpened] = useState(false)
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function ask(event) {
    event.preventDefault()
    const input = question.trim()
    if (!input || busy) return
    setError('')
    setBusy(true)
    try {
      const response = await fetch('/api/support/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: input, lang, previous_question: messages.at(-1)?.question || "" }),
      })
      if (!response.ok) throw new Error()
      const result = await response.json()
      setMessages(previous => [...previous, { question: input, answer: result.answer, link: result.link }])
      setQuestion('')
    } catch {
      setError(kk ? 'Көмекші жауап бере алмады. Қайталап көріңіз.' : 'Помощник не смог ответить. Попробуйте ещё раз.')
    } finally {
      setBusy(false)
    }
  }

  return <aside className="support-widget">
    <button type="button" className="primary-button support-trigger" aria-expanded={opened} onClick={() => setOpened(value => !value)}>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.6-3.6A8.5 8.5 0 1 1 20.5 11.5Z"/>
        <path d="M8 11.5h8m-8 3h5"/>
      </svg>
      {kk ? 'ЖИ көмекшісі'  : 'ИИ-помощник'}
    </button>
    {opened && <section className="support-panel">
      <div className="support-messages" aria-live="polite">
        {messages.map((message, index) => <div key={index}>
          <p><strong>{message.question}</strong></p><p>{message.answer}</p>
          {message.link && <p><a href={message.link}>{kk ? "ДК конфигураторы" : "Открыть конфигуратор ПК"}</a></p>}
        </div>)}
        {busy && <p role="status">{kk ? 'Жауап дайындалуда…' : 'Готовлю ответ…'}</p>}
        {error && <p role="alert">{error}</p>}
      </div>
      <form onSubmit={ask}>
        <label htmlFor="support-question">{kk ? 'Дүкен туралы сұрақ' : 'Вопрос о магазине'}</label>
        <textarea id="support-question" maxLength={500} value={question} disabled={busy} onChange={event => setQuestion(event.target.value)} required />
        <button type="submit" disabled={busy || !question.trim()}>{kk ? 'Жіберу' : 'Отправить'}</button>
      </form>
    </section>}
  </aside>
}
