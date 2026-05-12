from fastapi import FastAPI
from app.api.v1.routes import router as api_router

app = FastAPI(
    title="enso Insight Service",
    version="1.0.0",
)

# Registrar rutas de la API
app.include_router(api_router, prefix="/api/v1")

@app.get("/health")
def health():
    return {"status": "ok"}
