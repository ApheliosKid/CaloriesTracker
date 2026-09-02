from fastapi import FastAPI, UploadFile, File
import os
import io
from dotenv import load_dotenv
from google import genai
from google.genai import types
from PIL import Image
import json

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

app = FastAPI()

@app.get("/")
def read_root():
    return {"status": "ok", "message": "Backend activ!"}

@app.post("/analyze-photo")
async def analyze_photo(file: UploadFile = File(...)):
    contents = await file.read()
    image = Image.open(io.BytesIO(contents))
    prompt = """
    Analizează această poză cu mâncare. Identifică alimentele și estimează nutrienții.
    Afișează: food_name (în română), calories, protein_g, carbs_g, fat_g.
    """

    response = client.models.generate_content(model="gemini-3.6-flash", contents=[image, prompt], config=types.GenerateContentConfig(response_mime_type="application/json"))
    return json.loads(response.text)