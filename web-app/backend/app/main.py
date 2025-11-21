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

@app.get("/api/yield_points_all")
def get_all_points(db: Session = Depends(get_db)):
    rows = db.execute(
        text("SELECT crop, year, lat, lon, yield FROM crop_climate_combined_idw_bilinear_web_app")
    ).fetchall()

    return [
        {
            "crop": r[0],
            "year": r[1],
            "lat": r[2],
            "lon": r[3],
            "yield": r[4],
        }
        for r in rows
    ]

@app.get("/api/yield_points")
def get_yield_points(crop: str, year: int, db: Session = Depends(get_db)):
    query = text("""
        SELECT lat, lon, yield
        FROM crop_climate_combined_idw_bilinear_web_app
        WHERE crop = :crop AND year = :year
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

@app.get("/api/top_countries")
def get_top_countries(crop: str, year: int, limit: int = 5, db: Session = Depends(get_db)):
    """
    Returns the top N countries by total yield for a given crop + year.
    Uses pre-aggregated table for fast lookup.
    """
    query = text("""
        SELECT country, country_code, yield
        FROM country_crop_yield_aggregation
        WHERE crop = :crop AND year = :year
        ORDER BY yield DESC
        LIMIT :limit
    """)

    rows = db.execute(query, {"crop": crop, "year": year, "limit": limit}).fetchall()

    return [
        {
            "country": r[0],
            "country_code": r[1],
            "total_yield": float(r[2]),
        }
        for r in rows
    ]

@app.get("/api/top_countries_predictions")
def get_top_countries_predictions(crop: str, year: int, limit: int = 5, model: str="LSTM", db: Session = Depends(get_db)):
    """
    Returns the top N countries by total predicted yield for a given crop + year 
    from future predictions table.
    """
    query = text("""
        SELECT country_name, sum(prediction) as total_yield
        FROM crop_yield_predictions_w_ctry
        WHERE crop = :crop AND year = :year AND TRIM(country_name) <> '' AND model= :model
        GROUP BY country_name
        ORDER BY total_yield DESC
        LIMIT :limit
    """)

    rows = db.execute(query, {"crop": crop, "year": year, "limit": limit, "model":model}).fetchall()

    return [
        {
            "country": ("USA" if r[0] == "United States" else r[0]),
            "total_yield": float(r[1]),
        }
        for r in rows
    ]


@app.get("/api/country_timeseries")
def get_country_timeseries(country: str, crop: str, db: Session = Depends(get_db)):
    """
    Returns time series yield for a specific country + crop.
    Includes historical + forecast if available.
    """
    query = text("""
        SELECT year, yield
        FROM country_crop_yield_aggregation
        WHERE country = :country AND crop = :crop
        ORDER BY year ASC
    """)

    rows = db.execute(query, {"country": country, "crop": crop}).fetchall()

    return [
        {"year": r[0], "total_yield": float(r[1])}
        for r in rows
    ]

@app.get("/api/country_timeseries_predictions")
def get_country_timeseries_predictions(country: str, crop: str, model: str="LSTM", db: Session = Depends(get_db)):
    """
    Returns time series yield for a specific country + crop.
    Includes historical + forecast if available.
    """
    query = text("""
        SELECT year, sum(prediction) as total_yield
        FROM crop_yield_predictions_w_ctry
        WHERE country_name = :country AND crop = :crop AND year>2020 AND model= :model
        GROUP BY year
        ORDER BY year ASC
    """)

    rows = db.execute(query, {"country": country, "crop": crop, "model":model}).fetchall()

    return [
        #{"year": r[0], "total_yield": float(r[1])}
        {
            "year": r[0],
            "total_yield": float(r[1]),
        }
        for r in rows
    ]

@app.get("/api/model_results")
def get_model_results(crop: str, model:str="LSTM" ,db: Session = Depends(get_db)):
    """
    Returns model prediction results for forecasted crop yields from 2021-2030
    given a particular crop and model. Model is defaulted to the Deep Learning 
    LSTM Model.
    """
    query = text("""
        SELECT crop, year, latitude, longitude, prediction
        FROM crop_yield_predictions
        WHERE crop= :crop AND model= :model AND year > 2020
                 """)
    
    rows = db.execute(query,{"crop": crop, "model": model}).fetchall()
    
    return [
        {
            "crop": r[0],
            "year": r[1],
            "lat": r[2],
            "lon": r[3],
            "prediction": r[4],
        }
        for r in rows
    ]
@app.get("/api/get_countries")
def get_all_countries(db: Session = Depends(get_db)):
    """
    Returns a sorted list of all distinct country names from the database.
    """
    query = text("""
        SELECT DISTINCT country
        FROM country_crop_yield_aggregation
        WHERE country IS NOT NULL
        ORDER BY country;
    """)
    rows = db.execute(query).fetchall()

    # Return as a Python list
    return [row[0] for row in rows]

@app.get("/api/get_shap_values")
def get_shap_values(crop:str,model:str,db: Session = Depends(get_db)):
    """
    Gets shap values for the ML models to demonstrate feature importance on crop predictions
    """

    query = text("""
         SELECT model, crop, feature_description, mean_abs_shap, rnk
        FROM (
            SELECT 
                model, 
                crop, 
                feature_description, 
                mean_abs_shap,
                row_number() OVER (
                    PARTITION BY model, crop 
                    ORDER BY mean_abs_shap DESC
                ) AS rnk
            FROM shap_values
            WHERE crop = :crop AND model = :model
        ) t
        WHERE rnk <= 5
        ORDER BY rnk;
                 """)
    
    rows = db.execute(query, {"crop": crop, "model": model}).fetchall()

    return [
        {
            "model": r[0],
            "crop": r[1],
            "feature": r[2],
            "shap_value": r[3],
            "rank": r[4],
        }
        for r in rows
    ]


    