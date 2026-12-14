import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { ArrowUp, Check, Copy, LoaderCircle, Square } from 'lucide-react'
import { askStream } from './api'
import { CHIP_CLASSES, colorIndex, parseCitations } from './citations'
import SourcePanel from './SourcePanel'
import type { Source } from './types'

type Status = 'searching' | 'writing' | 'done' | 'stopped' | 'error'

interface ChatMessage {
  id: number
  question: string
  answer: string
  sources: Source[]
  status: Status
  error?: string
}

interface Props {
  documentIds: number[]
  documentCount: number
}

const SUGGESTIONS = [
  'Summarise the main points',
  'What are the key terms and what do they mean?',
  'What should I remember for the exam?',
]

export default function Chat({ documentIds, documentCount }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [active, setActive] = useState<{ messageId: number; n: number } | null>(null)
  const nextId = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const busy = messages.some((m) => m.status === 'searching' || m.status === 'writing')

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const patch = (id: number, change: (m: ChatMessage) => Partial<ChatMessage>) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...change(m) } : m)))
  }

  const resizeTextarea = () => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  const send = async (text: string) => {
    const question = text.trim()
    if (!question || busy) return

    setInput('')
    requestAnimationFrame(resizeTextarea)
    const id = nextId.current++
    setMessages((prev) => [...prev, { id, question, answer: '', sources: [], status: 'searching' }])

    const controller = new AbortController()
    abortRef.current = controller
    try {
      for await (const event of askStream(question, documentIds, controller.signal)) {
        if (event.type === 'sources') {
          patch(id, () => ({ sources: event.sources, status: 'writing' }))
        } else if (event.type === 'token') {
          patch(id, (m) => ({ answer: m.answer + event.text }))
        } else if (event.type === 'error') {
          patch(id, () => ({ status: 'error', error: event.message }))
        }
      }
      patch(id, (m) => (m.status === 'error' ? {} : { status: 'done' }))
    } catch (e) {
      if (controller.signal.aborted) {
        patch(id, () => ({ status: 'stopped' }))
      } else {
        patch(id, () => ({ status: 'error', error: e instanceof Error ? e.message : 'Something went wrong.' }))
      }
    } finally {
      abortRef.current = null
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    send(input)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send(input)
    }
  }

  const activeMessage = active ? messages.find((m) => m.id === active.messageId) : undefined
  const activeSource = active && activeMessage ? activeMessage.sources[active.n - 1] : undefined
  const noDocuments = documentCount === 0

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-6 md:px-12">
          <div className="mx-auto max-w-3xl py-4">
            {messages.length === 0 ? (
              <EmptyState noDocuments={noDocuments} onPick={send} />
            ) : (
              messages.map((m) => (
                <Exchange
                  key={m.id}
                  message={m}
                  activeN={active?.messageId === m.id ? active.n : null}
                  onCite={(n) => setActive({ messageId: m.id, n })}
                />
              ))
            )}
            <div ref={endRef} />
          </div>
        </div>

        <form onSubmit={onSubmit} className="px-6 pb-6 md:px-12">
          <div className="mx-auto max-w-3xl">
            <div className="flex items-end gap-2 rounded-2xl border border-line bg-panel p-2 pl-4 transition-colors focus-within:border-accent">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  resizeTextarea()
                }}
                onKeyDown={onKeyDown}
                rows={1}
                disabled={noDocuments}
                aria-label="Your question"
                placeholder={noDocuments ? 'Add a PDF first' : 'Ask a question about your documents'}
                className="max-h-40 flex-1 resize-none bg-transparent py-2 text-[15px] outline-none placeholder:text-muted disabled:cursor-not-allowed"
              />
              {busy ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  aria-label="Stop the answer"
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink text-panel"
                >
                  <Square size={13} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() || noDocuments}
                  aria-label="Ask"
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-panel transition-opacity disabled:opacity-35"
                >
                  <ArrowUp size={18} />
                </button>
              )}
            </div>
            <p className="mt-2 px-1 text-xs text-muted">
              {documentIds.length > 0
                ? `Searching ${documentIds.length} selected ${documentIds.length === 1 ? 'document' : 'documents'}.`
                : 'Searching all documents.'}{' '}
              Answers can contain mistakes, so check the sources.
            </p>
          </div>
        </form>
      </div>

      {active && activeMessage && activeSource && (
        <SourcePanel
          source={activeSource}
          n={active.n}
          all={activeMessage.sources}
          onSelect={(n) => setActive({ messageId: activeMessage.id, n })}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  )
}

function EmptyState({ noDocuments, onPick }: { noDocuments: boolean; onPick: (q: string) => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col justify-center">
      <h2 className="max-w-xl font-serif text-5xl leading-tight tracking-tight">
        Ask anything about your documents.
      </h2>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
        Every answer shows the passages it used, highlighted, with page numbers, so you can check it yourself.
      </p>
      {noDocuments ? (
        <p className="mt-8 text-sm text-muted">Add a PDF in the sidebar to get started.</p>
      ) : (
        <div className="mt-8 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onPick(s)}
              className="rounded-full border border-line bg-panel px-4 py-2 text-sm transition-colors hover:border-accent hover:text-accent"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function CitationChip({ n, active, onClick }: { n: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Show source ${n}`}
      className={`mx-0.5 inline-grid h-5 min-w-5 place-items-center rounded-md px-1 align-[0.15em] font-sans text-xs font-semibold text-hl-ink transition-transform hover:-translate-y-px ${
        CHIP_CLASSES[colorIndex(n)]
      } ${active ? 'ring-2 ring-ink ring-offset-1 ring-offset-paper' : ''}`}
    >
      {n}
    </button>
  )
}

function Exchange({
  message,
  activeN,
  onCite,
}: {
  message: ChatMessage
  activeN: number | null
  onCite: (n: number) => void
}) {
  const [copied, setCopied] = useState(false)
  const parts = parseCitations(message.answer, message.sources.length)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.answer)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <article className="border-b border-line py-8 last:border-b-0">
      <h3 className="text-lg leading-snug font-semibold">{message.question}</h3>

      {message.status === 'searching' && (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted">
          <LoaderCircle size={16} className="animate-spin" /> Searching your documents
        </p>
      )}
      {message.status === 'writing' && !message.answer && (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted">
          <LoaderCircle size={16} className="animate-spin" /> Writing the answer
        </p>
      )}

      {message.answer && (
        <div className="mt-4 font-serif text-[1.1875rem] leading-relaxed whitespace-pre-wrap">
          {parts.map((p, i) =>
            p.kind === 'text' ? (
              <span key={i}>{p.text}</span>
            ) : (
              <CitationChip key={i} n={p.n} active={activeN === p.n} onClick={() => onCite(p.n)} />
            ),
          )}
          {message.status === 'writing' && (
            <span aria-hidden className="ml-0.5 inline-block h-5 w-0.5 translate-y-1 animate-pulse bg-accent" />
          )}
        </div>
      )}

      {message.status === 'error' && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {message.error}
        </p>
      )}
      {message.status === 'stopped' && <p className="mt-3 text-sm text-muted">Stopped.</p>}

      {message.sources.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {message.sources.map((s, i) => {
            const n = i + 1
            return (
              <button
                key={n}
                type="button"
                onClick={() => onCite(n)}
                className={`flex items-center gap-2 rounded-full border bg-panel py-1 pr-3 pl-1 text-xs transition-colors ${
                  activeN === n ? 'border-ink' : 'border-line hover:border-muted'
                }`}
              >
                <span
                  className={`grid size-5 place-items-center rounded-full font-semibold text-hl-ink ${CHIP_CLASSES[colorIndex(n)]}`}
                >
                  {n}
                </span>
                <span className="max-w-40 truncate">{s.document}</span>
                <span className="text-muted">p. {s.page}</span>
              </button>
            )
          })}
          {message.status === 'done' && (
            <button
              type="button"
              onClick={copy}
              className="ml-auto flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted hover:text-ink"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy answer'}
            </button>
          )}
        </div>
      )}
    </article>
  )
}