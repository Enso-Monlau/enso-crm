import os
import chromadb
# Chroma de langchain-community: no exige el paquete `chromadb` completo (servidor incluido);
# basta con `chromadb-client`, el cliente HTTP.
from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import OllamaEmbeddings

def get_vectorstore() -> Chroma:
    embeddings = OllamaEmbeddings(
        model="nomic-embed-text",
        base_url=os.getenv("OLLAMA_HOST", "http://ollama:11434"),
    )

    client = chromadb.HttpClient(
        host=os.getenv("CHROMA_HOST", "chromadb"),
        port=int(os.getenv("CHROMA_PORT", "8000")),
    )

    return Chroma(
        client=client,
        collection_name="enso_sop_context",
        embedding_function=embeddings,
    )
