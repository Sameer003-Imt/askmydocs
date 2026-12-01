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
    response = httpx.post(
        f"{config.OLLAMA_URL}/api/chat",
        json={
            "model": config.CHAT_MODEL,
            "messages": messages,
            "stream": False,
            "options": {"temperature":0.2},
        },
        timeout=300,
    )
    response.raise_for_status()
    return response.json()["message"]["content"]



