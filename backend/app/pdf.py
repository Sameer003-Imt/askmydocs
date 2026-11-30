from pypdf import PdfReader

def extract_pages(path:str) -> list[tuple[int,str]]:
    reader = PdfReader(path)
    pages = []
    for number , page in enumerate(reader.pages,start=1):
        text = page.extract_text() or ""
        if text.strip():
            pages.append((number,text))
    return pages

