import { X } from 'lucide-react'
import { CHIP_CLASSES, MARK_CLASSES, colorIndex } from './citations'
import type { Source } from './types'

interface Props {
  source: Source
  n: number
  all: Source[]
  onSelect: (n: number) => void
  onClose: () => void
}

export default function SourcePanel({ source, n, all, onSelect, onClose }: Props) {
  return (
    <aside
      aria-label={`Source ${n}`}
      className="fixed inset-y-0 right-0 z-30 flex w-full max-w-md animate-slide-in flex-col border-l border-line bg-panel shadow-xl lg:static lg:z-auto lg:w-[26rem] lg:shadow-none"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span
            className={`grid size-6 place-items-center rounded-md text-xs font-semibold text-hl-ink ${CHIP_CLASSES[colorIndex(n)]}`}
          >
            {n}
          </span>
          <h2 className="text-sm font-semibold">Source {n}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close source"
          className="rounded-lg p-1.5 text-muted hover:bg-paper hover:text-ink"
        >
          <X size={18} />
        </button>
      </div>

      {all.length > 1 && (
        <div role="tablist" aria-label="Sources" className="flex gap-1.5 border-b border-line px-5 py-3">
          {all.map((_, i) => {
            const number = i + 1
            const isActive = number === n
            return (
              <button
                key={number}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelect(number)}
                className={`grid size-7 place-items-center rounded-md text-xs font-semibold text-hl-ink transition-opacity ${
                  CHIP_CLASSES[colorIndex(number)]
                } ${isActive ? 'ring-2 ring-ink ring-offset-2 ring-offset-panel' : 'opacity-55 hover:opacity-100'}`}
              >
                {number}
              </button>
            )
          })}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-5 py-5">
        <p className="font-medium break-words">{source.document}</p>
        <p className="mt-0.5 text-sm text-muted">
          Page {source.page}, {Math.round(source.score * 100)}% match
        </p>
        <p className="mt-5 font-serif text-[1.0625rem] leading-[1.8]">
          <mark className={`box-decoration-clone rounded-sm px-0.5 text-hl-ink ${MARK_CLASSES[colorIndex(n)]}`}>
            {source.content}
          </mark>
        </p>
      </div>
    </aside>
  )
}