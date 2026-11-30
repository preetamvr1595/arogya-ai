import os
from dotenv import load_dotenv
from sarvamai import SarvamAI

# Load environment variables
load_dotenv()

api_key = os.getenv("SARVAM_API_KEY")
if not api_key:
    raise ValueError("SARVAM_API_KEY not found in environment!")

client = SarvamAI(api_subscription_key=api_key)

response = client.chat.completions(
    model="sarvam-105b-conversations",
    messages=[
        {"role": "user", "content": "Hello, introduce yourself in one short sentence as Arogya Connect assistant."}
    ],
    max_tokens=100,
)

content = response.choices[0].message.content
print("Sarvam AI Response:")
print(content)
