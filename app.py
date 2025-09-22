from flask import Flask, render_template, request, jsonify
from openai import OpenAI
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

@app.route("/")
def login_page():
    return render_template("login.html")

@app.route("/index")
def index():
    return render_template("index.html")

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json()
    user_message = data.get("message", "")
    if not user_message:
        return jsonify({"error": "No message provided"}), 400

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content":"You are a supportive AI that helps users with tasks and goals. Always give clear tips, strategies, and encouragement. Break goals into small steps, suggest ways to track progress, and motivate with benefits. Never ask questions back—only provide helpful guidance in a friendly and practical way."

},
            {"role": "user", "content": user_message}
        ],
        max_tokens=100
    )

    reply = response.choices[0].message.content.strip()
    return jsonify({"reply": reply})

if __name__ == "__main__":
    app.run(debug=True, port=5001)
