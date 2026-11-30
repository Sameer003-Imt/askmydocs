import os

DATABASE_URL = os.environ.get(
    "DATABASE_URL" , "postgresql://askmydocs:secret@localhost:5432/askmydocs"
)
OLLAMA_URL = os.environ.get("OLLAMA_URL","http://localhost:11434")
CHAT_MODEL = os.environ.get("CHAT_MODEL" , "llama3.2:1b")
EMBED_MODEL = os.environ.get("EMBED_MODEL" , "nomic-embed-text")
EMBED_DIM = 768
