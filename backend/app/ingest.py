import os
import sys

import numpy as np

from .chunking import chunk_text
from .db import connect, init_schema
from .ollama_client import embed
from .pdf import extract_pages

BATCH_SIZE = 16


def ingest_pdf(path: str, name: str | None = None) -> tuple[int, int]:
    """Save a PDF's chunks and embeddings. Returns (document_id, chunk_count)."""
    pages = extract_pages(path)
    items = [(page, chunk) for page, text in pages for chunk in chunk_text(text)]
    if not items:
        raise ValueError("No text found in this PDF. Is it a scanned image?")

    with connect() as conn:
        init_schema(conn)
        doc_id = conn.execute(
            "INSERT INTO documents (name) VALUES (%s) RETURNING id",
            (name or os.path.basename(path),),
        ).fetchone()[0]

        for i in range(0, len(items), BATCH_SIZE):
            batch = items[i:i + BATCH_SIZE]
            vectors = embed([f"search_document: {chunk}" for _, chunk in batch])
            for (page, chunk), vector in zip(batch, vectors):
                conn.execute(
                    "INSERT INTO chunks (document_id, page, content, embedding) "
                    "VALUES (%s, %s, %s, %s)",
                    (doc_id, page, chunk, np.array(vector)),
                )
            print(f"  embedded {min(i + BATCH_SIZE, len(items))}/{len(items)} chunks")

    return doc_id, len(items)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python -m app.ingest <file.pdf>")
        sys.exit(1)
    doc_id, count = ingest_pdf(sys.argv[1])
    print(f"Done: saved {count} chunks from {sys.argv[1]} as document {doc_id}")