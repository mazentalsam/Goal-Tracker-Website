// toggle panel
const sign_in_btn = document.querySelector("#sign-in-btn");
const sign_up_btn = document.querySelector("#sign-up-btn");
const container = document.querySelector(".container");

sign_up_btn.addEventListener("click", () => container.classList.add("sign-up-mode"));
sign_in_btn.addEventListener("click", () => container.classList.remove("sign-up-mode"));

// forms
const signInForm = document.querySelector(".sign-in-form");
const signUpForm = document.querySelector(".sign-up-form");

// SIGN UP
signUpForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = signUpForm.querySelector("input[placeholder='Username']").value;
  const email = signUpForm.querySelector("input[placeholder='Email']").value;
  const password = signUpForm.querySelector("input[placeholder='Password']").value;

  if (username && email && password) {
    localStorage.setItem("user", JSON.stringify({ username, email, password }));
    alert(`✅ Account created for ${username}`);
  } else {
    alert("⚠️ Please fill out all fields.");
  }
});

// SIGN IN
signInForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = signInForm.querySelector("input[placeholder='Username']").value;
  const password = signInForm.querySelector("input[placeholder='Password']").value;

  const savedUser = JSON.parse(localStorage.getItem("user"));

  if (savedUser && username === savedUser.username && password === savedUser.password) {
    alert(`👋 Welcome back, ${username}`);
    window.location.href = "/index";
  } else {
    alert("❌ Invalid username or password.");
  }
});
