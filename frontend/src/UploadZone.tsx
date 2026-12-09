import { useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { CircleAlert, CircleCheck, FileUp, LoaderCircle, X } from 'lucide-react'
import { uploadDocument } from './api'

type Status = 'uploading' | 'processing' | 'done' | 'error'

interface UploadItem {
  id: number
  name: string
  progress: number
  status: Status
  message?: string
}

interface Props {
  onUploaded: () => void
}

export default function UploadZone({ onUploaded }: Props) {
  const [items, setItems] = useState<UploadItem[]>([])
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const nextId = useRef(0)

  const update = (id: number, patch: Partial<UploadItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  const remove = (id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  const handleFiles = async (files: FileList) => {
    for (const file of Array.from(files)) {
      const id = nextId.current++

      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setItems((prev) => [
          ...prev,
          { id, name: file.name, progress: 0, status: 'error', message: 'Only PDF files can be added.' },
        ])
        continue
      }

      setItems((prev) => [...prev, { id, name: file.name, progress: 0, status: 'uploading' }])
      try {
        const result = await uploadDocument(file, (fraction) =>
          update(id, { progress: fraction, status: fraction >= 1 ? 'processing' : 'uploading' }),
        )
        update(id, {
          status: 'done',
          progress: 1,
          message: `${result.chunks} ${result.chunks === 1 ? 'passage' : 'passages'} ready to search`,
        })
        onUploaded()
        setTimeout(() => remove(id), 5000)
      } catch (e) {
        update(id, { status: 'error', message: e instanceof Error ? e.message : 'The upload failed.' })
      }
    }
  }

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    if (e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files)
  }

  const onDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false)
  }

  return (
    <div className="px-4">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
          dragging ? 'border-accent bg-accent/10' : 'border-line'
        }`}
      >
        <FileUp size={22} className={dragging ? 'text-accent' : 'text-muted'} />
        <p className="mt-2 text-sm font-medium">Drop PDFs here</p>
        <p className="mt-0.5 text-xs text-muted">
          or{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="font-medium text-accent underline-offset-2 hover:underline"
          >
            choose files
          </button>
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {items.length > 0 && (
        <ul className="mt-3 space-y-2" aria-live="polite">
          {items.map((item) => (
            <UploadRow key={item.id} item={item} onDismiss={() => remove(item.id)} />
          ))}
        </ul>
      )}
    </div>
  )
}

function UploadRow({ item, onDismiss }: { item: UploadItem; onDismiss: () => void }) {
  const statusText = {
    uploading: `Uploading, ${Math.round(item.progress * 100)}%`,
    processing: 'Reading and indexing pages',
    done: item.message,
    error: item.message,
  }[item.status]

  const icon = {
    uploading: <LoaderCircle size={16} className="animate-spin text-muted" />,
    processing: <LoaderCircle size={16} className="animate-spin text-accent" />,
    done: <CircleCheck size={16} className="text-accent" />,
    error: <CircleAlert size={16} className="text-danger" />,
  }[item.status]

  const finished = item.status === 'done' || item.status === 'error'

  return (
    <li className="rounded-lg bg-paper px-3 py-2.5">
      <div className="flex items-center gap-2">
        <span className="shrink-0">{icon}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.name}</span>
        {finished && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={`Dismiss ${item.name}`}
            className="rounded p-0.5 text-muted hover:text-ink"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <p className={`mt-1 pl-6 text-xs ${item.status === 'error' ? 'text-danger' : 'text-muted'}`}>
        {statusText}
      </p>
      {!finished && (
        <div className="mt-2 ml-6 h-1 overflow-hidden rounded-full bg-line">
          {item.status === 'uploading' ? (
            <div
              className="h-full rounded-full bg-accent transition-[width]"
              style={{ width: `${item.progress * 100}%` }}
            />
          ) : (
            <div className="h-full w-1/3 rounded-full bg-accent animate-indeterminate" />
          )}
        </div>
      )}
    </li>
  )
}