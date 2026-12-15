const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");

menuToggle.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  menuToggle.textContent = isOpen ? "×" : "☰";
});

document.querySelectorAll(".nav a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.textContent = "☰";
  });
});

// When a visitor chooses a service, preselect it in the contact form.
document.querySelectorAll("[data-service]").forEach((link) => {
  link.addEventListener("click", () => {
    const serviceSelect = document.querySelector("#service");
    serviceSelect.value = link.dataset.service;
  });
});

// Front-end demo only: no message is sent until a backend/form service is connected.
const contactForm = document.querySelector("#contactForm");
const feedback = document.querySelector("#formFeedback");

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;

  const name = document.querySelector("#name").value.trim();
  feedback.textContent = `Thank you, ${name}! Your demo message is ready. Connect a form service to receive it.`;
  contactForm.reset();
});

document.querySelector("#year").textContent = new Date().getFullYear();
