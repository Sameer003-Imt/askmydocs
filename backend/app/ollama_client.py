import json
from _collections_abc import Iterator
from . import config
import httpx
from . import config

def embed(texts:list[str]) -> list[list[float]]:
    response = httpx.post(
        f"{config.OLLAMA_URL}/api/embed",
        json={"model":config.EMBED_MODEL,"input":texts},
        timeout=120,
    )
    response.raise_for_status()
    return response.json()["embeddings"]

def chat(messages: list[dict]) -> str:
    return "".join(chat_stream(messages))

def chat_stream(messages: list[dict]) -> Iterator[str]:
    with httpx.stream(
        "POST",
        f"{config.OLLAMA_URL}/api/chat",
        json={
            "model": config.CHAT_MODEL,
            "messages": messages,
            "stream": True,
            "options": {"temperature": 0.2},
        },
        timeout=300,
    ) as response:
        response.raise_for_status()
        for line in response.iter_lines():
            if not line:
                continue
            data = json.loads(line)
            piece = data.get("message", {}).get("content", "")
            if piece:
                yield piece
            if data.get("done"):
                break


    





