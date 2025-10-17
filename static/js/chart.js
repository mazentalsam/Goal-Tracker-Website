function loadCharts() {
  fetch("/task-analytics")
    .then(res => res.json())
    .then(data => {
      // Update stats
      document.getElementById("completedStat").textContent = `✅ Completed: ${data.completed}`;
      document.getElementById("uncompletedStat").textContent = `❌ Uncompleted: ${data.uncompleted}`;

      // 🍩 Pie Chart (Goals by Type)
      new Chart(document.getElementById("goalsPieChart"), {
        type: "doughnut",
        data: {
          labels: ["Daily", "Weekly", "Monthly", "Yearly"],
          datasets: [{
            data: [data.daily, data.weekly, data.monthly, data.yearly],
            backgroundColor: [
              "rgba(76, 175, 80, 0.7)",
              "rgba(33, 150, 243, 0.7)",
              "rgba(255, 193, 7, 0.7)",
              "rgba(156, 39, 176, 0.7)"
            ],
            borderWidth: 1
          }]
        },
        options: {
          plugins: {
            title: { display: true, text: "Goals by Type", font: { size: 18 } },
            legend: { position: "bottom" }
          }
        }
      });

      // 📊 Bar Chart (Completed vs Uncompleted)
      new Chart(document.getElementById("progressBarChart"), {
        type: "bar",
        data: {
          labels: ["Completed", "Uncompleted"],
          datasets: [{
            label: "Goals",
            data: [data.completed, data.uncompleted],
            backgroundColor: ["rgba(76, 175, 80, 0.7)", "rgba(244, 67, 54, 0.7)"],
            borderColor: ["#388e3c", "#d32f2f"],
            borderWidth: 1
          }]
        },
        options: {
          plugins: {
            title: { display: true, text: "Completion Overview", font: { size: 18 } }
          },
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1 } }
          }
        }
      });

      // 📈 Line Chart (Goal Creation Trend)
      const trendLabels = Object.keys(data.trend).sort();
      const trendValues = trendLabels.map(key => data.trend[key]);

      new Chart(document.getElementById("trendLineChart"), {
        type: "line",
        data: {
          labels: trendLabels,
          datasets: [{
            label: "Goals Created",
            data: trendValues,
            borderColor: "rgba(33, 150, 243, 1)",
            fill: true,
            tension: 0.3,
            backgroundColor: "rgba(33, 150, 243, 0.1)"
          }]
        },
        options: {
          plugins: {
            title: { display: true, text: "Goals Created Over Time", font: { size: 18 } }
          },
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1 } }
          }
        }
      });
    })
    .catch(err => console.error("Error loading analytics:", err));
}

window.onload = loadCharts;
