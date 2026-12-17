const toggle = document.querySelector(".toggle");
const nav = document.querySelector("nav");
function menu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("visible", open);
}
toggle.addEventListener("click", () => menu(!nav.classList.contains("visible")));
document.addEventListener("click", (event) => {
  if (!toggle.contains(event.target)) menu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("visible")) {
    menu(false);
    toggle.focus();
  }
});
document.querySelector("header").addEventListener("focusout", (event) => {
  if (!nav.contains(event.relatedTarget) && !toggle.contains(event.relatedTarget)) menu(false);
});

const views = document.querySelectorAll("[data-view]");
function layout(mode) {
  document.querySelector(".projects").classList.toggle("list", mode === "list");
  for (const button of views) button.setAttribute("aria-pressed", String(button.dataset.view === mode));
}
try {
  if (sessionStorage.getItem("layout") === "list") layout("list");
} catch {}
for (const button of views) {
  button.addEventListener("click", () => {
    layout(button.dataset.view);
    try {
      sessionStorage.setItem("layout", button.dataset.view);
    } catch {}
  });
}

for (const button of document.querySelectorAll("[data-project]")) {
  const modal = document.getElementById(button.dataset.project);
  button.addEventListener("click", () => {
    modal.showModal();
    modal.scrollTop = 0;
  });
  if (!("closedBy" in modal)) {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) modal.close();
    });
  }
}
