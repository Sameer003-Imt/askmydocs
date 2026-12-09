import UploadZone from './UploadZone'
import { useCallback, useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import Sidebar from './sidebar'
import { deleteDocument, listDocuments } from './api'
import { useTheme } from './useTheme'
import type { DocumentInfo } from './types'
const SERVER_ERROR = "Can't reach the server. Start the backend with docker compose up -d, then reload."
export default function App() {
  const { theme, toggle } = useTheme()
  const [documents, setDocuments] = useState<DocumentInfo[]>([])
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setDocuments(await listDocuments())
      setError(null)
    } catch {
      setError(SERVER_ERROR)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    listDocuments()
      .then((docs) => {
        if (!cancelled) {
          setDocuments(docs)
          setError(null)
        }
      })
      .catch(() => {
        if (!cancelled) setError(SERVER_ERROR)
      })
    return () => {
      cancelled = true
    }
  }, [])
    

  const toggleSelected = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleDelete = async (id: number) => {
    const before = documents
    setDocuments((docs) => docs.filter((d) => d.id !== id))
    setSelected((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
    try {
      await deleteDocument(id)
    } catch (e) {
      setDocuments(before)
      setError(e instanceof Error ? e.message : 'Could not delete the document.')
    }
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        documents={documents}
        selected={selected}
        onToggle={toggleSelected}
        onDelete={handleDelete}
      >
        <UploadZone onUploaded={refresh}/>
      </Sidebar>  

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end px-6 py-4">
          <button
            type="button"
            onClick={toggle}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="rounded-lg p-2 text-muted hover:bg-panel hover:text-ink"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>

        {error && (
          <p role="alert" className="mx-6 rounded-lg border border-danger/40 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-1 flex-col justify-center px-12 pb-24">
          <div className="max-w-xl">
            <h2 className="font-serif text-5xl leading-tight tracking-tight">
              Ask anything about your documents.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">
              Every answer shows the passages it used, highlighted, with page numbers, so you can check it yourself.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}