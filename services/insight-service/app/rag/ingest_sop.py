from langchain.schema import Document
from langchain.text_splitter import RecursiveCharacterTextSplitter
from rag.embeddings import get_vectorstore

splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=60)

def ingest_sop_trackings(student_id: int, trackings: list[dict]) -> int:
    docs = []
    for t in trackings:
        content = t.get("content", "").strip()
        if not content:
            continue
        docs.append(Document(
            page_content=content,
            metadata={
                "source_type": "sop_tracking",
                "student_id":  student_id,
                "date":        t.get("date", ""),
            }
        ))

    if not docs:
        return 0

    chunks = splitter.split_documents(docs)
    get_vectorstore().add_documents(chunks)
    return len(chunks)
