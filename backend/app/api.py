import json
import os
import tempfile
from contextlib import asynccontextmanager
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from .answer import build_messages, retrieve
from .db import connect, init_schema
from .ingest import ingest_pdf
from .ollama_client import chat_stream

@asynccontextmanager
async def lifespan(app: FastAPI):
    with connect() as conn:
        init_schema(conn)
    yield

app = FastAPI(title="AskMyDocs API", lifespan=lifespan)

class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    document_ids: list[int] | None=None
    k: int = Field(default=4,ge=1,le=10)

@app.get("/api/health")
def health():
    return {"status":"ok"}

@app.get("/api/documents")
def list_documents():
    with connect() as conn:
        rows = conn.execute(
            "SELECT d.id, d.name, d.uploaded_at, COUNT(c.id), COALESCE(MAX(c.page), 0) "
            "FROM documents d LEFT JOIN chunks c ON c.document_id = d.id "
            "GROUP BY d.id ORDER BY d.uploaded_at DESC"
        ).fetchall()
    return [
        {"id": i, "name": n, "uploaded_at": u.isoformat(), "chunks": c, "pages": p}
        for i, n, u, c, p in rows
    ]

@app.post("/api/documents",status_code=201)
def upload_document(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400,detail="Only PDF files are supported.")

    with tempfile.NamedTemporaryFile(suffix=".pdf",delete=False) as tmp:
        tmp.write(file.file.read())
        path = tmp.name
    try:
        doc_id , count = ingest_pdf(path, name=file.filename)
    except ValueError as e:
        raise HTTPException(status_code=422,detail=str(e))
    finally:
        os.remove(path)

    return {"id":doc_id,"name":file.filename,"chunks":count}

@app.delete("/api/documents/{doc_id}",status_code=204)
def delete_document(doc_id:int):
    with connect() as conn:
        deleted = conn.execute("DELETE FROM documents WHERE id = %s",(doc_id)).rowcount
    if not deleted:
        raise HTTPException(status_code=404,detail="Document not found.")

def _line(data: dict) -> str:
    return json.dumps(data) + "\n"

@app.post("/api/ask")
def ask(req: AskRequest):
    sources = retrieve(req.question,req.k,req.document_ids)

    def events():
        yield _line({"type":"sources","sources":sources})
        if not sources:
            yield _line({"type":"token","text":"There are no documents to search yet. Upload a PDF first."})
        else:
            try:
                for piece in chat_stream(build_messages(req.question,sources)):
                    yield _line({"type":"token","text":piece})
            except Exception:
                yield _line({"type":"error","message":"The language model is not available right now."})
        yield _line({"type":"done"})

    return StreamingResponse(events(), media_type="application/x-ndjson")
