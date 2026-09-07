from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
import os
import io
from dotenv import load_dotenv
from google import genai
from google.genai import types
from PIL import Image
import json
import time
from google.genai.errors import APIError
from sqlalchemy.orm import Session
from datetime import date
from database import get_db, FoodCatalog, DailyLog, Base, engine

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

PROMPT = """
Analizează imaginea cu mâncare și returnează un JSON valid în următorul format:
{
  "food_name": "numele mancarii în română",
  "calories": numar_calorii_estimate,
  "protein_g": grame_proteine,
  "carbs_g": grame_carbohidrati,
  "fat_g": grame_grasimi
}
Returnează exclusiv obiectul JSON, fără blocuri de cod sau text explicativ.
"""

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "ok", "message": "Backend activ!"}

@app.post("/analyze-photo")
async def analyze_photo(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not client:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY lipseste.")
    
    try:
        image_bytes = await file.read()
        response = client.models.generate_content(
            model = 'gemini-3.6-flash',
            contents = [
                types.Part.from_bytes(data=image_bytes, mime_type=file.content_type), PROMPT
            ]
        )

        raw_text = response.text.strip()
        if raw_text.startswith("```json"):
            raw_text = raw_text[7:]
        if raw_text.endswith("```"):
            raw_text = raw_text[:-3]

        data = json.loads(raw_text.strip())

        catalog_item = FoodCatalog(
            food_name = data.get("food_name", "Necunoscut"),
            calories = float(data.get("calories", 0)),
            protein_g = float(data.get("protein_g", 0)),
            carbs_g = float(data.get("carbs_g", 0)),
            fat_g = float(data.get("fat_g", 0))
        )

        db.add(catalog_item)
        db.commit()
        db.refresh(catalog_item)

        data["catalog_id"] = catalog_item.id
        return data
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@app.post("/add-to-log")
async def add_to_log(item:dict, db: Session = Depends(get_db)):
    try:
        log_entry = DailyLog(
            catalog_id = item.get("catalog_id"),
            food_name = item.get("food_name"),
            calories = float(item.get("calories", 0)),
            protein_g = float(item.get("protein_g", 0)),
            carbs_g = float(item.get("carbs_g", 0)),
            fat_g = float(item.get("fat_g", 0)),
            log_date = item.get("log_date", str(date.today()))
        )
        db.add(log_entry)
        db.commit()
        return {"status": "succes", "message": "Masa a fost adaugata in jurnal!"}
    except Exception as e:
        raise HTTPException(status_code=500, detail = str(e))
    
@app.get("/history/{target_date}")
async def get_history(target_date: str, db: Session = Depends(get_db)):
    logs = db.query(DailyLog).filter(DailyLog.log_date == target_date).all()
    return logs

@app.get("/catalog")
async def get_catalog(db: Session = Depends(get_db)):
    return db.query(FoodCatalog).order_by(FoodCatalog.id.desc()).all()

