import os
import sys
import numpy as np
from .chunking import chunk_text
from .db import connect, init_schema
from.ollama_client import embed
from .pdf import extract_pages

BATCH_SIZE = 16

def ingest_pdf(path:str) -> int:
    pages = extract_pages(path)

    items = [(page, chunk) for page, text in pages for chunk in chunk_text(text)]
    if not items:
        raise ValueError(f"No text found in {path}")
    
    with connect() as conn:
        init_schema(conn)
        doc_id = conn.execute(
            "INSERT INTO documents (name) VALUES (%s) RETURNING id",
            (os.path.basename(path),),

        ).fetchone()[0]

        for i in range(0, len(items), BATCH_SIZE):
            batch = items[i:i + BATCH_SIZE]
            vectors = embed([f"search_document: {chunk}" for _, chunk in batch])
            for (page, chunk), vector in zip(batch, vectors):
                conn.execute(
                    "INSERT INTO chunks (document_id,page,content,embedding) "
                    "VALUES (%s, %s, %s, %s)",
                    (doc_id,page,chunk,np.array(vector)),
                )
            print(f"    embedded {min(i + BATCH_SIZE, len(items))}/{len(items)} chunks")

    return len(items)

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python -m app.ingest <file.pdf>")
        sys.exit(1)
    count = ingest_pdf(sys.argv[1])
    print(f"Done: saved {count} chunks from {sys.argv[1]}")

    