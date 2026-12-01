import numpy as np
import psycopg

from .ollama_client import embed


def search(conn: psycopg.Connection, question: str, k: int = 4,
           document_ids: list[int] | None = None) -> list[dict]:
    """Return the k chunks whose meaning is closest to the question."""
    vector = np.array(embed([f"search_query: {question}"])[0])

    sql = (
        "SELECT d.name, c.page, c.content, 1 - (c.embedding <=> %s) AS score "
        "FROM chunks c JOIN documents d ON d.id = c.document_id"
    )
    params: list = [vector]
    if document_ids:
        sql += " WHERE c.document_id = ANY(%s)"
        params.append(document_ids)
    sql += " ORDER BY c.embedding <=> %s LIMIT %s"
    params += [vector, k]

    rows = conn.execute(sql, params).fetchall()
    return [
        {"document": name, "page": page, "content": content, "score": float(score)}
        for name, page, content, score in rows
    ]
