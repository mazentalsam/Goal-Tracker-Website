from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from openai import OpenAI
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv

# --- Load environment variables ---
load_dotenv()

# --- Flask + OpenAI setup ---
app = Flask(__name__)
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# --- Database setup ---
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
db_path = os.path.join(BASE_DIR, "tasks.db")
app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{db_path}"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
db = SQLAlchemy(app)

# --- Task model ---
class Task(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    text = db.Column(db.String(200), nullable=False)
    completed = db.Column(db.Boolean, default=False)
    goal_type = db.Column(db.String(20), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.now)
    due_date = db.Column(db.DateTime, nullable=True)
    ai_feedback = db.Column(db.Text, nullable=True)
    reflection = db.Column(db.Text, nullable=True)

with app.app_context():
    db.create_all()

# ---------------------------------------------------------
# ROUTES
# ---------------------------------------------------------
@app.route("/")
def login_page():
    return render_template("login.html")

@app.route("/index")
def index():
    return render_template("index.html")

@app.route("/chart")
def chart():
    return render_template("chart.html")

# ---------------------------------------------------------
# ADD TASK (with AI feedback & vague detection)
# ---------------------------------------------------------
@app.route("/task", methods=["POST"])
def add_task():
    data = request.get_json()
    text = data.get("text")
    goal_type = data.get("goal_type", "daily")
    created_at = datetime.now()

    delta = {
        "daily": timedelta(days=1),
        "weekly": timedelta(weeks=1),
        "monthly": timedelta(days=30),
        "yearly": timedelta(days=365)
    }.get(goal_type, timedelta(days=1))
    due_date = created_at + delta

    vague_words = ["be better", "be more", "get", "improve", "good", "better", "be "]
    is_vague = any(word in text.lower() for word in vague_words)

    if is_vague:
        ai_prompt = f"""
        The user wrote a vague goal: "{text}".
        Suggest 3 specific, measurable goals related to this idea.
        Example:
        1. ...
        2. ...
        3. ...
        Keep it encouraging and concise.
        """
    else:
        ai_prompt = f"Give me one short, encouraging, practical tip for achieving this goal: {text}"

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": "You are a motivational productivity assistant."},
            {"role": "user", "content": ai_prompt}
        ],
        max_tokens=150
    )
    ai_feedback = response.choices[0].message.content.strip()

    task = Task(
        text=text,
        goal_type=goal_type,
        created_at=created_at,
        due_date=due_date,
        ai_feedback=ai_feedback
    )
    db.session.add(task)
    db.session.commit()

    return jsonify({
        "id": task.id,
        "text": task.text,
        "goal_type": task.goal_type,
        "completed": task.completed,
        "created_at": task.created_at.strftime("%Y-%m-%d %H:%M:%S"),
        "due_date": task.due_date.strftime("%Y-%m-%d %H:%M:%S"),
        "ai_feedback": task.ai_feedback
    })

# ---------------------------------------------------------
# 🧠 IMPROVE FEEDBACK (user clarifies goal)
# ---------------------------------------------------------
@app.route("/task/<int:task_id>/improve", methods=["POST"])
def improve_feedback(task_id):
    data = request.get_json()
    clarified_goal = data.get("clarified_goal", "").strip()

    task = Task.query.get(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404

    if not clarified_goal:
        return jsonify({"error": "Clarified goal cannot be empty."}), 400

    ai_prompt = f"The user originally wrote: '{task.text}'. Now they clarified it as: '{clarified_goal}'.\nProvide one concise, encouraging, and practical improvement tip for this clarified goal."

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": "You are a motivational productivity assistant that improves based on clarification."},
            {"role": "user", "content": ai_prompt}
        ],
        max_tokens=150
    )

    new_feedback = response.choices[0].message.content.strip()
    task.ai_feedback = new_feedback
    task.text = clarified_goal  # ✅ update task text with clarified version
    db.session.commit()

    return jsonify({"new_feedback": new_feedback})

# ---------------------------------------------------------
# GET ALL TASKS
# ---------------------------------------------------------
@app.route("/tasks", methods=["GET"])
def get_tasks():
    tasks = Task.query.all()
    return jsonify([
        {
            "id": t.id,
            "text": t.text,
            "goal_type": t.goal_type,
            "completed": t.completed,
            "created_at": t.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "due_date": t.due_date.strftime("%Y-%m-%d %H:%M:%S") if t.due_date else None,
            "ai_feedback": t.ai_feedback,
            "reflection": t.reflection
        }
        for t in tasks
    ])

# ---------------------------------------------------------
# DELETE ALL OR FILTERED TASKS
# ---------------------------------------------------------
@app.route("/tasks", methods=["DELETE"])
def delete_all_tasks():
    goal_type = request.args.get("filter", "all")
    try:
        if goal_type == "all":
            Task.query.delete()
        else:
            Task.query.filter_by(goal_type=goal_type).delete()
        db.session.commit()
        return jsonify({"message": f"{goal_type.capitalize()} tasks deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ---------------------------------------------------------
# DELETE ONE TASK
# ---------------------------------------------------------
@app.route("/task/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    try:
        task = Task.query.get(task_id)
        if not task:
            return jsonify({"error": "Task not found"}), 404
        db.session.delete(task)
        db.session.commit()
        return jsonify({"message": "Task deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ---------------------------------------------------------
# REFLECTION ENDPOINT
# ---------------------------------------------------------
@app.route("/task/<int:task_id>/reflect", methods=["POST"])
def reflect_task(task_id):
    data = request.get_json()
    reflection = data.get("reflection", "").strip()
    try:
        task = Task.query.get(task_id)
        if not task:
            return jsonify({"error": "Task not found"}), 404

        task.completed = True
        task.reflection = reflection
        db.session.commit()

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You summarize short reflections positively."},
                {"role": "user", "content": f"Summarize this reflection in one uplifting sentence: '{reflection}'"}
            ],
            max_tokens=60
        )
        summary = response.choices[0].message.content.strip()
        return jsonify({"message": "Reflection saved!", "summary": summary})
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ---------------------------------------------------------
# ANALYTICS & MOTIVATION
# ---------------------------------------------------------
@app.route("/task-summary", methods=["GET"])
def task_summary():
    summary = {
        "daily": Task.query.filter_by(goal_type="daily").count(),
        "weekly": Task.query.filter_by(goal_type="weekly").count(),
        "monthly": Task.query.filter_by(goal_type="monthly").count(),
        "yearly": Task.query.filter_by(goal_type="yearly").count(),
    }
    return jsonify(summary)

@app.route("/task-analytics", methods=["GET"])
def task_analytics():
    tasks = Task.query.all()
    summary = {
        "daily": 0, "weekly": 0, "monthly": 0, "yearly": 0,
        "completed": 0, "uncompleted": 0, "trend": {}
    }
    for t in tasks:
        summary[t.goal_type] += 1
        if t.completed:
            summary["completed"] += 1
        else:
            summary["uncompleted"] += 1
        date_key = t.created_at.strftime("%Y-%m-%d")
        summary["trend"][date_key] = summary["trend"].get(date_key, 0) + 1
    return jsonify(summary)

@app.route("/motivate", methods=["GET"])
def motivate_user():
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": "You are a concise motivational coach."},
            {"role": "user", "content": "Give me one short motivational quote about consistency and growth."}
        ],
        max_tokens=60
    )
    message = response.choices[0].message.content.strip()
    return jsonify({"motivation": message})

# ---------------------------------------------------------
# MAIN
# ---------------------------------------------------------
if __name__ == "__main__":
    app.run(debug=True, port=5001)
