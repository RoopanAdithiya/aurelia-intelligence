from dotenv import load_dotenv
load_dotenv()
import os
from google import genai

api_key = os.getenv('GEMINI_API_KEY')
print(f"API Key starts with: {api_key[:10]}")

client = genai.Client(api_key=api_key)

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Say hello briefly"
)

print("SUCCESS! Gemini says:", response.text)