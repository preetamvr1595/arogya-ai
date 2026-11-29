"""
Diagnose Groq & Gemini endpoints.
"""
import os
import httpx

def load_env(path="d:/arogya-ai/.env"):
    try:
        with open(path) as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip())
    except FileNotFoundError:
        pass

load_env()

gemini_key = os.environ.get("GEMINI_API_KEY", "")
groq_key = os.environ.get("GROQ_API_KEY", "")

# 1. Test Gemini with gemini-3.8-flash
print("Testing Gemini with gemini-3.8-flash...")
try:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key={gemini_key}"
    r = httpx.post(
        url,
        json={"contents": [{"parts": [{"text": "Say hello in 5 words"}]}]},
        timeout=15,
    )
    print("Gemini status:", r.status_code)
    if r.status_code == 200:
        print("Gemini output:", r.json()["candidates"][0]["content"]["parts"][0]["text"].strip())
    else:
        print("Gemini err:", r.text)
except Exception as e:
    print("Gemini exception:", e)

# 2. Test Groq models endpoint
print("\nTesting Groq /models...")
try:
    r = httpx.get(
        "https://api.groq.com/openai/v1/models",
        headers={"Authorization": f"Bearer {groq_key}"},
        timeout=15,
    )
    print("Groq models status:", r.status_code)
    if r.status_code == 200:
        models = [m["id"] for m in r.json().get("data", [])]
        print("Available Groq models (sample):", models[:5])
    else:
        print("Groq err:", r.text)
except Exception as e:
    print("Groq exception:", e)
