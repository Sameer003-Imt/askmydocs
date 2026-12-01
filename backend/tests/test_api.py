import json
from fastapi.testclient import TestClient
from app import api

client = TestClient(api.app)

def test_health():
    assert client.get("/api/health").json() == {"status":"ok"}

def test_upload_rejects_non_pdf():
    response = client.post("/api/documents",files={"file":("notes.txt",b"hello","text/plain")})
    assert response.status_code == 400

def test_ask_streams_sources_then_tokens(monkeypatch):
    fake_sources = [{"document":"cv.pdf","page":1,"content":"Knows Python.","score":0.9}]
    monkeypatch.setattr(api, "retrieve", lambda q, k, ids:fake_sources)
    monkeypatch.setattr(api,"chat_stream",lambda messages:iter(["Python","[1]"]))

    response = client.post("/api/ask",json={"question":"Which languages?"})
    events = [json.loads(line) for line in response.text.splitlines()]

    assert events[0] == {"type":"sources","sources":fake_sources}
    assert [e["text"] for e in events if e ["type"]== "token"] == ["Python","[1]"]
    assert events[-1] == {"type":"done"}

def test_ask_without_documents(monkeypatch):
    monkeypatch.setattr(api,"retrieve",lambda q,k,ids:[])
    response = client.post("/api/ask",json={"question":"Anything?"})
    events = [json.loads(line) for line in response.text.splitlines()]
    assert "Upload a PDF first" in events[1]["text"]
