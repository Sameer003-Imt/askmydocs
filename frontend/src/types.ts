export interface DocumentInfo {
    id: number
    name: string
    uploaded_at: string
    chunks: number
    pages: number
}

export interface Source {
    document: string
    page: number
    content: string
    score: number
}

export interface UploadResult{
    id: number
    name: string
    chunks: number
}

export type StreamEvent =
  | { type: 'sources'; sources: Source[] }
  | { type: 'token'; text: string }
  | { type: 'error'; message: string }
  | { type: 'done' }
  
