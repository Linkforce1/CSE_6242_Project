from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
import os
from sqlalchemy import text
from sqlalchemy.orm import Session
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

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/api/yield_points")
def get_yield_points(crop: str, year: int, db: Session = Depends(get_db)):
    '''
    query = text("""
        SELECT latitude, longitude, value
        FROM crop_climate_combined_idw_bilinear
        WHERE crop = :crop AND year = :year
    """)
    '''
    query = text("""
        SELECT 
            ROUND((latitude::numeric)/2)*2 AS lat,
            ROUND((longitude::numeric)/2)*2 AS lon,
            AVG(value) AS yield
        FROM crop_climate_combined_idw_bilinear
        WHERE crop = :crop AND year = :year
        GROUP BY lat, lon
    """)

    rows = db.execute(query, {"crop": crop, "year": year}).fetchall()

    return [
        {
            "lat": r[0],
            "lon": r[1],
            "yield": r[2],
        }
        for r in rows
    ]