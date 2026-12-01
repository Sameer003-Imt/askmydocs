import sys

from .answer import answer

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print('Usage: python -m app.ask "your question"')
        sys.exit(1)

    result = answer(sys.argv[1])
    print("\nAnswer:\n" + result["answer"])
    print("\nSources:")
    for i, s in enumerate(result["sources"], start=1):
        print(f"  [{i}] {s['document']}, page {s['page']} (score {s['score']:.2f})")