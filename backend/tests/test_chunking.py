from app.chunking import chunk_text


def test_empty_text_gives_no_chunks():
    assert chunk_text("   \n  ") == []


def test_short_text_is_one_chunk():
    assert chunk_text("Hello world") == ["Hello world"]


def test_chunks_respect_size():
    text = "word " * 1000
    chunks = chunk_text(text, size=100, overlap=20)
    assert len(chunks) > 1
    assert all(len(c) <= 100 for c in chunks)


def test_chunks_overlap():
    text = " ".join(f"w{i}" for i in range(300))
    chunks = chunk_text(text, size=100, overlap=30)
    first_words = set(chunks[0].split())
    second_words = set(chunks[1].split())
    assert first_words & second_words  # they share some words


def test_words_are_not_cut():
    text = " ".join(f"word{i}" for i in range(200))
    for chunk in chunk_text(text, size=50, overlap=10):
        for word in chunk.split():
            assert word.startswith("word")
