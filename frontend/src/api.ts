import type { DocumentInfo, StreamEvent, UploadResult } from './types'

async function errorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json()
    if (typeof data.detail === 'string') return data.detail
  } catch {
    // the response was not JSON
    
  }
  return `Request failed (${res.status})`
}

export async function listDocuments(): Promise<DocumentInfo[]> {
  const res = await fetch('/api/documents')
  if (!res.ok) throw new Error(await errorMessage(res))
  return res.json()
}

export async function deleteDocument(id: number): Promise<void> {
  const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error(await errorMessage(res))
}

export function uploadDocument(
  file: File,
  onProgress: (fraction: number) => void,
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/documents')

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total)
    }

    xhr.onload = () => {
      let data: { detail?: string } | UploadResult | null = null
      try {
        data = JSON.parse(xhr.responseText)
      } catch {
        // the response was not JSON
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data as UploadResult)
      } else {
        const detail = data && 'detail' in data ? data.detail : undefined
        reject(new Error(detail ?? `Upload failed (${xhr.status})`))
      }
    }

    xhr.onerror = () => reject(new Error('Could not reach the server.'))

    const form = new FormData()
    form.append('file', file)
    xhr.send(form)
  })
}

export async function* askStream(
  question: string,
  documentIds: number[],
  signal?: AbortSignal,
): AsyncGenerator<StreamEvent> {
  const res = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question,
      document_ids: documentIds.length > 0 ? documentIds : null,
    }),
    signal,
  })
  if (!res.ok || !res.body) throw new Error(await errorMessage(res))

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += value
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (line.trim()) yield JSON.parse(line) as StreamEvent
    }
  }
  if (buffer.trim()) yield JSON.parse(buffer) as StreamEvent
}