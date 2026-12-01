from .db import connect
from .ollama_client import chat
from .search import search

SYSTEM_PROMPT = (
    "You are a helpful assistant that answers questions using ONLY the sources provided. "
    "Cite the sources you use with their number in square brackets, like [1] or [2]. "
    "If the answer is not in the sources, say: \"I couldn't find that in your documents.\" "
    "Do not make up information."
)


def build_messages(question: str, sources: list[dict]) -> list[dict]:
    """Put the numbered sources and the question into chat messages."""
    context = "\n\n".join(
        f"[{i}] (from {s['document']}, page {s['page']})\n{s['content']}"
        for i, s in enumerate(sources, start=1)
    )
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": f"Sources:\n\n{context}\n\nQuestion: {question}"},
    ]


def retrieve(question: str, k: int = 4, document_ids: list[int] | None = None) -> list[dict]:
    """Find the chunks most relevant to the question."""
    with connect() as conn:
        return search(conn, question, k, document_ids)


def answer(question: str, k: int = 4, document_ids: list[int] | None = None) -> dict:
    sources = retrieve(question, k, document_ids)
    if not sources:
        return {"answer": "There are no documents to search yet.", "sources": []}
    reply = chat(build_messages(question, sources))
    return {"answer": reply, "sources": sources}