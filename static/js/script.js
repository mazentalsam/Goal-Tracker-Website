// -------------------------------
// 🎯 GOALMATE MAIN SCRIPT (with "Be More Specific" clarification)
// -------------------------------
const inputBox = document.getElementById("input-box");
const listContainer = document.getElementById("list-container");
const completedCounter = document.getElementById("completed-counter");
const uncompletedCounter = document.getElementById("uncompleted-counter");
const goalTypeSelect = document.getElementById("goal-type");
const logoutBtn = document.getElementById("logout-btn");

// Reflection modal elements
const reflectionModal = document.getElementById("reflection-modal");
const reflectionTask = document.getElementById("reflection-task");
const reflectionInput = document.getElementById("reflection-input");
const submitReflection = document.getElementById("submit-reflection");
const closeReflection = document.getElementById("close-reflection");

let currentFilter = "all"; // default filter
let currentTaskId = null;

// -------------------------------
// 🎆 POPUP ANIMATION
// -------------------------------
function showPopup(message, color = "#4caf50", emoji = "🎯") {
  const popup = document.createElement("div");
  popup.className = "goal-popup";
  popup.innerHTML = `
    <div class="goal-popup-content" style="background:${color}">
      <span class="emoji">${emoji}</span>
      <span class="text">${message}</span>
    </div>
  `;
  document.body.appendChild(popup);
  setTimeout(() => popup.classList.add("visible"), 50);
  setTimeout(() => {
    popup.classList.remove("visible");
    setTimeout(() => popup.remove(), 400);
  }, 2000);
}

// -------------------------------
// 📊 COUNTERS
// -------------------------------
function updateCounters() {
  const completedTasks = document.querySelectorAll(".completed").length;
  const uncompletedTasks = document.querySelectorAll("li:not(.completed)").length;
  completedCounter.textContent = completedTasks;
  uncompletedCounter.textContent = uncompletedTasks;
}

// -------------------------------
// 🔁 FILTER SWITCH
// -------------------------------
function setFilter(type) {
  currentFilter = type;
  loadTasks();
}

// -------------------------------
// 📥 LOAD TASKS (GROUPED)
// -------------------------------
function loadTasks() {
  fetch("/tasks")
    .then(res => res.json())
    .then(tasks => {
      listContainer.innerHTML = "";
      if (currentFilter === "all") {
        const types = ["daily", "weekly", "monthly", "yearly"];
        types.forEach(type => {
          const section = document.createElement("div");
          section.className = "goal-section";
          const header = document.createElement("h3");
          header.textContent = type.charAt(0).toUpperCase() + type.slice(1) + " Goals";
          section.appendChild(header);

          const filtered = tasks.filter(t => t.goal_type === type);
          if (filtered.length === 0) {
            const msg = document.createElement("p");
            msg.textContent = "No goals yet.";
            msg.className = "empty-msg";
            section.appendChild(msg);
          } else {
            filtered.forEach(task => section.appendChild(renderTask(task, false)));
          }
          listContainer.appendChild(section);
        });
      } else {
        tasks
          .filter(t => t.goal_type === currentFilter)
          .forEach(task => renderTask(task));
      }
      updateCounters();
    })
    .catch(err => console.error("Error loading tasks:", err));
}

// -------------------------------
// ➕ ADD TASK
// -------------------------------
function addTask() {
  const text = inputBox.value.trim();
  const goalType = goalTypeSelect.value;
  if (!text) {
    alert("Please write down a task");
    return;
  }

  const limits = { daily: 3, weekly: 4, monthly: 3, yearly: 2 };

  fetch("/tasks")
    .then(res => res.json())
    .then(tasks => {
      const count = tasks.filter(t => t.goal_type === goalType).length;
      if (count >= limits[goalType]) {
        showPopup(
          `⚠️ You can only add ${limits[goalType]} ${goalType} goals.`,
          "#f44336",
          "⚠️"
        );
        return;
      }

      fetch("/task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, goal_type: goalType })
      })
        .then(res => res.json())
        .then(newTask => {
          if (currentFilter === "all" || newTask.goal_type === currentFilter) {
            renderTask(newTask);
          }
          inputBox.value = "";
          updateCounters();
          showPopup("Goal Added!", getColor(goalType), "🎯");
        })
        .catch(err => console.error("Error adding task:", err));
    });
}

// -------------------------------
// 🎨 COLOR MAP
// -------------------------------
function getColor(type) {
  const map = {
    daily: "#4caf50",
    weekly: "#2196f3",
    monthly: "#ff9800",
    yearly: "#9c27b0"
  };
  return map[type] || "#4caf50";
}

// -------------------------------
// 🧩 RENDER TASK
// -------------------------------
function renderTask(task, append = true) {
  const li = document.createElement("li");
  li.dataset.id = task.id;
  if (task.completed) li.classList.add("completed");

  li.innerHTML = `
    <label>
      <input type="checkbox" ${task.completed ? "checked" : ""}>
      <span>${task.text}</span>
    </label>
    <span class="goal-type">(${task.goal_type})</span>
    <span class="delete-btn">Delete</span>
    <div class="timestamps">
      <small>📅 Added: ${task.created_at}</small><br>
      <small>⏳ Due: ${task.due_date || "N/A"}</small>
    </div>
    <div class="ai-feedback">
      ${
        task.ai_feedback
          ? `💡 ${task.ai_feedback}
            <button class="clarify-btn" data-id="${task.id}" data-text="${encodeURIComponent(task.text)}">🤔 Be more specific</button>`
          : ""
      }
    </div>
    ${task.reflection ? `<div class="reflection">🧠 ${task.reflection}</div>` : ""}
  `;

  if (append) listContainer.appendChild(li);

  const checkbox = li.querySelector("input");
  const deleteBtn = li.querySelector(".delete-btn");

  // ✅ When user completes a goal
  checkbox.addEventListener("click", () => {
    if (checkbox.checked) {
      if (task.reflection && task.reflection.trim() !== "") {
        showPopup("🧠 Reflection already added!", "#ff9800", "⚠️");
        checkbox.checked = true;
        li.classList.add("completed");
        return;
      }
      openReflectionModal(task.id, task.text);
    } else {
      li.classList.remove("completed");
      updateCounters();
    }
  });

  // 🗑️ Delete task
  deleteBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to delete this goal?")) {
      fetch(`/task/${task.id}`, { method: "DELETE" })
        .then(res => res.json())
        .then(() => {
          li.remove();
          updateCounters();
          showPopup("Goal deleted!", "#f44336", "🗑️");
        })
        .catch(err => console.error("Error deleting goal:", err));
    }
  });

  return li;
}

// -------------------------------
// 🧠 "BE MORE SPECIFIC" CLARIFICATION
// -------------------------------
document.addEventListener("click", e => {
  if (e.target.classList.contains("clarify-btn")) {
    const taskId = e.target.dataset.id;
    const oldText = decodeURIComponent(e.target.dataset.text);
    const clarified = prompt("Could you be more specific about this goal?", oldText);
    if (!clarified || clarified === oldText) return;

    fetch(`/task/${taskId}/improve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clarified_goal: clarified })
    })
      .then(res => res.json())
      .then(data => {
        showPopup("✨ AI updated your feedback!", "#10b981", "🤖");
        loadTasks();
      })
      .catch(err => console.error("Error improving feedback:", err));
  }
});

// -------------------------------
// 🧠 REFLECTION MODAL
// -------------------------------
function openReflectionModal(taskId, text) {
  currentTaskId = taskId;
  reflectionTask.textContent = text;
  reflectionInput.value = "";
  reflectionModal.classList.remove("hidden");
}

closeReflection.addEventListener("click", () => {
  reflectionModal.classList.add("hidden");
  currentTaskId = null;
});

submitReflection.addEventListener("click", () => {
  const reflection = reflectionInput.value.trim();
  reflectionModal.classList.add("hidden");
  if (!currentTaskId) return;

  fetch(`/task/${currentTaskId}/reflect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reflection })
  })
    .then(res => res.json())
    .then(data => {
      showPopup(data.summary || "Reflection saved!", "#10b981", "🧠");
      loadTasks();
    })
    .catch(err => console.error(err));
});

reflectionModal.addEventListener("click", e => {
  if (e.target === reflectionModal) reflectionModal.classList.add("hidden");
});

// -------------------------------
// 🧹 DELETE ALL
// -------------------------------
function deleteAllTask() {
  if (confirm("Are you sure you want to delete all goals?")) {
    fetch("/tasks", { method: "DELETE" })
      .then(res => res.json())
      .then(() => {
        listContainer.innerHTML = "";
        updateCounters();
        showPopup("All goals deleted!", "#f44336", "🗑️");
      })
      .catch(err => console.error("Error deleting all goals:", err));
  }
}

// -------------------------------
// 💬 MOTIVATION FEATURE
// -------------------------------
const motivateBtn = document.getElementById("motivate-btn");
const motivationText = document.getElementById("motivation-text");

if (motivateBtn) {
  motivateBtn.addEventListener("click", () => {
    motivationText.textContent = "✨ Loading motivation...";
    motivationText.style.opacity = 0.6;

    fetch("/motivate")
      .then(res => res.json())
      .then(data => {
        motivationText.textContent = data.motivation;
        motivationText.style.opacity = 1;
        showPopup("💡 Motivation Boost!", "#10b981", "💪");
      })
      .catch(err => {
        console.error("Error fetching motivation:", err);
        motivationText.textContent = "⚠️ Failed to load motivation.";
        motivationText.style.opacity = 1;
      });
  });
}

// -------------------------------
// 🚪 LOGOUT
// -------------------------------
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.clear();
    window.location.href = "/";
  });
}

// -------------------------------
// ⚡ INITIAL LOAD
// -------------------------------
inputBox.addEventListener("keyup", e => {
  if (e.key === "Enter") addTask();
});

window.onload = loadTasks;
