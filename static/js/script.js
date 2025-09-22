const inputBox = document.getElementById("input-box");
const listContainer = document.getElementById("list-container");
const completedCounter = document.getElementById("completed-counter");
const uncompletedCounter = document.getElementById("uncompleted-counter");
const logoutBtn = document.getElementById("logout-btn")

function updateCounters() {
  const completedTasks = document.querySelectorAll(".completed").length;
  const uncompletedTasks = document.querySelectorAll("li:not(.completed)").length;

  completedCounter.textContent = completedTasks;
  uncompletedCounter.textContent = uncompletedTasks;
}

function deleteAllTask() {
  if (confirm("Are you sure you want to delete all tasks?")) {
    listContainer.innerHTML = "";
    updateCounters();
  }
}

function addTask() {
  const task = inputBox.value.trim();
  if (!task) {
    alert("Please write down a task");
    return;
  }

  // current date / time 
  const now = new Date();
  const time = now.toLocaleTimeString();

  const li = document.createElement("li");
  li.innerHTML = `
    <label>
      <input type="checkbox">
      <span>${task}</span>
    </label>
    <span class="edit-btn">Edit</span>
    <span class="delete-btn">Delete</span>
    <span class="time">${time}</span>
  `;

  listContainer.appendChild(li);

  // clear the input field
  inputBox.value = "";

  // attach event listeners to the new task
  const checkbox = li.querySelector("input");
  const editBtn = li.querySelector(".edit-btn");
  const taskSpan = li.querySelector("label span");
  const deleteBtn = li.querySelector(".delete-btn");

  // strike out the completed task
  checkbox.addEventListener("click", function () {
    li.classList.toggle("completed", checkbox.checked);
    updateCounters();
  });

  editBtn.addEventListener("click", function () {
    const update = prompt("Edit task:", taskSpan.textContent);
    if (update !== null) {
      taskSpan.textContent = update;
      li.classList.remove("completed");
      checkbox.checked = false;
      updateCounters();
    }
  });

  deleteBtn.addEventListener("click", function () {
    if (confirm("Are you sure you want to delete this task?")) {
      li.remove();
      updateCounters();
    }
  });

  // 🔥 Ask AI for feedback on this goal
  getAIFeedback(task, li);

  updateCounters();
}

// add task when pressing Enter key
inputBox.addEventListener("keyup", function (event) {
  if (event.key === "Enter") {
    addTask();
  }
});

// Call Flask backend for AI feedback
function getAIFeedback(task, liElement) {
  // Add placeholder while waiting
  const feedbackDiv = document.createElement("div");
  feedbackDiv.className = "ai-feedback";
  feedbackDiv.textContent = "💡 Thinking...";
  liElement.appendChild(feedbackDiv);

  fetch("http://127.0.0.1:5001/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: `Give me a practical tip for achieving this goal: ${task}` })
  })
    .then(res => res.json())
    .then(data => {
      if (data.reply) {
        feedbackDiv.textContent = "💡 " + data.reply;
      } else {
        feedbackDiv.textContent = "⚠️ AI did not return feedback.";
      }
    })
    .catch(err => {
      console.error("AI error:", err);
      feedbackDiv.textContent = "⚠️ Could not get AI feedback.";
    });
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", function() {
    localStorage.removeItem("user");
    localStorage.removeItem("currentUser");
    window.location.href = "/";
  });
}