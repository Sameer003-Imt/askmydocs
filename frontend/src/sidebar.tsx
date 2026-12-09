import type { ReactNode } from 'react'
import { Check, Trash2 } from 'lucide-react'
import type { DocumentInfo } from './types'

interface Props {
  documents: DocumentInfo[]
  selected: Set<number>
  onToggle: (id: number) => void
  onDelete: (id: number) => void
  children?: ReactNode
}

export default function Sidebar({ documents, selected, onToggle, onDelete, children }: Props) {
  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-r border-line bg-panel">
      <div className="px-6 pt-7 pb-5">
        <h1 className="font-serif text-3xl font-semibold tracking-tight">AskMyDocs</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Answers from your own PDFs, with the page they came from.
        </p>
      </div>

      {children}

      <div className="flex items-baseline justify-between px-6 pt-5 pb-2">
        <h2 className="text-sm font-semibold">Your documents</h2>
        <span className="text-xs text-muted">
          {selected.size === 0 ? 'Searching all' : `Searching ${selected.size} of ${documents.length}`}
        </span>
      </div>

      {documents.length === 0 ? (
        <p className="px-6 py-4 text-sm leading-relaxed text-muted">
          No documents yet. Add a PDF above to start asking questions.
        </p>
      ) : (
        <ul className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-6">
          {documents.map((doc) => {
            const isSelected = selected.has(doc.id)
            return (
              <li key={doc.id} className="group flex items-center rounded-lg hover:bg-paper">
                <button
                  type="button"
                  onClick={() => onToggle(doc.id)}
                  aria-pressed={isSelected}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2.5 text-left"
                >
                  <span
                    className={`grid size-4.5 shrink-0 place-items-center rounded border transition-colors ${
                      isSelected ? 'border-accent bg-accent text-panel' : 'border-line'
                    }`}
                  >
                    {isSelected && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{doc.name}</span>
                    <span className="block text-xs text-muted">
                      {doc.pages} {doc.pages === 1 ? 'page' : 'pages'}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(doc.id)}
                  aria-label={`Delete ${doc.name}`}
                  className="mr-2 rounded-md p-2 text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-danger focus-visible:opacity-100"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}