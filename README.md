# AskMyDocs

![CI](https://github.com/Sameer003-Imt/askmydocs/actions/workflows/ci.yml/badge.svg)

**Ask questions about your own PDFs and get answers that show exactly where they came from.**
Every answer cites its sources, and clicking a citation opens the passage from the PDF,
highlighted, with its page number. Everything runs locally, including the language model,
so your documents never leave your machine.

![AskMyDocs answering a question with the source passage open](docs/chat.png)

## Features

- **Upload PDFs** by drag and drop, with upload progress
- **Ask questions** and watch the answer stream in word by word
- **Colour-coded citations**: each source gets its own highlighter colour, and clicking a citation opens the matching passage, highlighted in the same colour
- **Choose which documents to search**, or search all of them
- **Runs fully locally** with an open model through Ollama, with no API keys and no cost
- **Dark mode**, keyboard support and reduced-motion support

![Dark mode](docs/dark.png)

## How it works

AskMyDocs uses **retrieval-augmented generation (RAG)**: instead of asking the model to
answer from memory, it first finds the most relevant parts of your documents and gives
those to the model, with instructions to answer only from them and cite them.

```mermaid
flowchart LR
    U[Browser<br/>React + TypeScript] -->|/api| N[nginx]
    N --> B[FastAPI backend]
    B -->|embeddings + chat| O[Ollama<br/>nomic-embed-text, Llama 3.2]
    B -->|vector search| P[(PostgreSQL<br/>+ pgvector)]
```

**When you upload a PDF**
1. The text is extracted page by page.
2. It is split into overlapping chunks of about 800 characters, so ideas at the edges are not lost.
3. Each chunk is turned into an **embedding** (a vector that represents its meaning) and stored in PostgreSQL with **pgvector**, together with its page number.

**When you ask a question**
1. The question is turned into an embedding.
2. pgvector finds the chunks with the most similar meaning (cosine similarity, using an HNSW index).
3. The chunks are numbered and sent to the model with the question and strict instructions: answer only from these sources, cite them as `[1]`, `[2]`, and say so if the answer is not there.
4. The answer is **streamed** back to the browser as newline-delimited JSON: first the sources, then the answer piece by piece.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React, TypeScript, Tailwind CSS, Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL with pgvector |
| AI models | Ollama running Llama 3.2 (chat) and nomic-embed-text (embeddings) |
| Infrastructure | Docker, Docker Compose, nginx |
| Quality | pytest, ESLint, GitHub Actions |

## Getting started

You need **Docker** with Docker Compose. A computer with at least 8 GB of RAM is recommended.

```bash
git clone https://github.com/Sameer003-Imt/askmydocs.git
cd askmydocs
cp .env.example .env        # then set your own database password in .env
docker compose up -d --build
```

The first start downloads the AI models (about 1.6 GB), so it takes a few minutes.
Then open **http://localhost:3000**, add a PDF and ask a question.

To use a larger, more accurate model, set it in `.env` and restart:

```
CHAT_MODEL=llama3.2:3b
```

## Development

Run the database and Ollama in Docker, and the backend and frontend locally with live reload:

```bash
docker compose up -d db ollama ollama-pull

# Backend (http://localhost:8000/docs)
python -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements.txt
cd backend && uvicorn app.api:app --reload --port 8000

# Frontend (http://localhost:5173)
cd frontend && npm install && npm run dev
```

Run the tests from the project folder:

```bash
python -m pytest
```

The API tests replace the database and the language model with fakes, so they run in seconds without either.

## Design decisions

- **pgvector instead of a separate vector database.** One PostgreSQL database stores both documents and embeddings, which keeps the setup simple and lets search use normal SQL, such as filtering by document.
- **Local models with Ollama.** Documents never leave the machine and there are no API costs. The trade-off is that small models are slower and less accurate than large hosted ones.
- **Streaming with newline-delimited JSON.** Sources are sent first so the interface can show them straight away, and the answer then arrives token by token. nginx has buffering turned off for the API so the stream is not held back.
- **Citations as numbers in the text.** The model cites sources as `[1]`, `[2]`, which the frontend turns into coloured tags that open the matching passage.

## Limitations

- Small local models sometimes forget to cite sources or get details wrong. The sources are always shown below each answer so they can be checked.
- Scanned PDFs without a text layer are not supported yet (no OCR).

## Project structure

```
askmydocs/
├── backend/          FastAPI app: ingestion, search, streaming answers, tests
├── frontend/         React + TypeScript app, served by nginx in Docker
├── compose.yaml      Database, Ollama, backend and frontend
└── .github/workflows CI: tests, lint, build, Docker images
```
