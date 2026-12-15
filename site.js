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

for (const link of document.querySelectorAll("[data-project]")) {
  const modal = document.getElementById(link.dataset.project);
  link.addEventListener("click", (event) => {
    if (!modal.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    modal.showModal();
    modal.scrollTop = 0;
  });
  if (!("closedBy" in modal)) {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) modal.close();
    });
  }
}

const orb = document.querySelector(".art");
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
orb.addEventListener("pointermove", (event) => {
  if (!motion.matches || event.pointerType === "touch") return;
  const box = orb.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  orb.style.setProperty("--turn", x * 30 + "deg");
  orb.style.setProperty("--rise", y * 16 + "px");
});
orb.addEventListener("pointerleave", () => orb.removeAttribute("style"));
