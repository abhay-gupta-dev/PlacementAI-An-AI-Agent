import io
import math
import re
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter

from pypdf import PdfReader


def extract_document(filename: str, content: bytes) -> str:
    extension = filename.lower().rsplit(".", 1)[-1]
    if extension in ("txt", "md", "csv", "json"):
        return content.decode("utf-8-sig")
    if extension == "pdf":
        reader = PdfReader(io.BytesIO(content))
        return "\n".join(page.extract_text() or "" for page in reader.pages[:100])
    if extension == "docx":
        with zipfile.ZipFile(io.BytesIO(content)) as archive:
            part = archive.getinfo("word/document.xml")
            if part.file_size > 20 * 1024 * 1024:
                raise ValueError("Document text is too large.")
            root = ET.fromstring(archive.read(part))
        ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        return "\n".join("".join(node.itertext()) for node in root.findall(".//w:p", ns))
    raise ValueError("Supported formats are PDF, DOCX, TXT, MD, CSV and JSON.")


def chunk_document(text: str, size: int = 1200, overlap: int = 180) -> list[str]:
    text = re.sub(r"[ \t]+", " ", text).strip()[:120000]
    return [text[start:start + size] for start in range(0, len(text), size - overlap) if text[start:start + size].strip()]


STOP = {"the", "and", "for", "with", "that", "this", "what", "from", "how", "are", "was", "can", "you", "your", "about", "does"}


def terms(text: str) -> list[str]:
    return [word for word in re.findall(r"[\w+#.]{3,}", text.lower()) if word not in STOP]


def retrieve(query: str, documents, limit: int = 6) -> list[dict]:
    candidates = [
        {"document_id": doc.id, "name": doc.name, "chunk": index, "text": chunk}
        for doc in documents for index, chunk in enumerate(doc.chunks)
    ]
    if not candidates:
        return []
    query_terms = set(terms(query))
    counts = [Counter(terms(item["text"])) for item in candidates]
    frequency = Counter(term for count in counts for term in count)
    ranked = []
    for item, count in zip(candidates, counts):
        score = sum(math.log(1 + len(counts) / (1 + frequency[term])) * min(count[term], 3)
                    for term in query_terms if count[term])
        if score:
            ranked.append((score, item))
    ranked.sort(key=lambda pair: pair[0], reverse=True)
    if not ranked and re.search(r"\b(review|summari[sz]e|summary|analy[sz]e|check)\b", query, re.I):
        # General requests such as "review my resume" may have no matching words.
        # Include an opening passage from each selected document before filling the budget.
        first = [item for item in candidates if item["chunk"] == 0]
        return first[:limit]
    return [item for _, item in ranked[:limit]]
