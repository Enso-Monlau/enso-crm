import os
from langchain_community.llms import Ollama
from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate
from rag.embeddings import get_vectorstore

PROMPT = """
Eres un asistente interno del equipo de orientación (SOP) del sistema Ensō.
Resume el contexto de seguimiento de este alumno para apoyar la redacción
de un informe pedagógico.

REGLAS:
- Usa SOLO la información del contexto proporcionado
- Nunca incluyas nombres ni datos identificativos en el resumen
- No hagas diagnósticos
- Responde en español
- Máximo 5 puntos clave

Contexto:
{context}

Consulta:
{question}

Resumen:
"""

def retrieve_sop_context(student_id: int, audience: str) -> str:
    retriever = get_vectorstore().as_retriever(
        search_type="similarity",
        search_kwargs={
            "k": 4,
            "filter": {"student_id": student_id}
        }
    )

    chain = RetrievalQA.from_chain_type(
        llm=Ollama(
            model=os.getenv("INSIGHT_LLM_MODEL", "phi3:mini"),
            base_url=os.getenv("OLLAMA_HOST", "http://ollama:11434"),
            temperature=0.2,
        ),
        chain_type="stuff",
        retriever=retriever,
        chain_type_kwargs={
            "prompt": PromptTemplate(
                template=PROMPT,
                input_variables=["context", "question"]
            )
        },
        return_source_documents=False,
    )

    result = chain.invoke({
        "query": f"Seguimiento SOP del alumno {student_id} para informe destinado a: {audience}"
    })
    return result.get("result", "")
