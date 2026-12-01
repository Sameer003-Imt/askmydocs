from app.answer import build_messages

SOURCES = [
    {"document": "cv.pdf", "page": 1, "content": "Built NetWatch in Python.", "score": 0.9},
    {"document": "cv.pdf", "page": 2, "content": "Knows Docker.", "score": 0.7},
]


def test_prompt_has_system_rules_and_question():
    messages = build_messages("What did he build?", SOURCES)
    assert messages[0]["role"] == "system"
    assert "ONLY the sources" in messages[0]["content"]
    assert "Question: What did he build?" in messages[1]["content"]


def test_sources_are_numbered_with_page():
    user_text = build_messages("q", SOURCES)[1]["content"]
    assert "[1] (from cv.pdf, page 1)" in user_text
    assert "[2] (from cv.pdf, page 2)" in user_text
    assert "Built NetWatch in Python." in user_text