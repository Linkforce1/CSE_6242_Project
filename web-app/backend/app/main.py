from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from sqlalchemy import text
from app.db import SessionLocal

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("CORS_ORIGIN", "*")],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/api/predict")
def predict():
    return {"prediction": 5.32}

@app.get("/db-test")
def db_test():
    try:
        with SessionLocal() as db:
            result = db.execute(text("SELECT NOW()")).fetchone()
        return {"status": "connected", "server_time": str(result[0])}
    except Exception as e:
        return {"status": "error", "details": str(e)}
