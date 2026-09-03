from fastapi import FastAPI, UploadFile, File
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

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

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
async def analyze_photo(file: UploadFile = File(...)):
    contents = await file.read()
    image = Image.open(io.BytesIO(contents))
    prompt = """
    Analizează această poză cu mâncare. Identifică alimentele și estimează nutrienții.
    Afișează: food_name (în română), calories, protein_g, carbs_g, fat_g.
    """

    max_retries = 3
    for attempt in range(max_retries):
        try:
            response = client.models.generate_content(model="gemini-3.6-flash", contents=[image, prompt], config=types.GenerateContentConfig(response_mime_type="application/json"))
            break
        except APIError as e:
            if attempt == max_retries - 1:
                raise e
            time.sleep(1.5)
    return json.loads(response.text)