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

