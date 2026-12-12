const root = document.documentElement;
const themeToggle = document.querySelector("[data-theme-toggle]");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
const themeColor = document.querySelector('[name="theme-color"]');
let preferredTheme;

try {
  const savedTheme = localStorage.getItem("portfolio-theme");
  if (savedTheme === "dark" || savedTheme === "light") preferredTheme = savedTheme;
} catch {
  // Storage can be unavailable when the page is opened locally.
}

function applyTheme() {
  const theme = preferredTheme ?? (systemTheme.matches ? "dark" : "light");
  root.dataset.theme = theme;
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
  themeColor.content = theme === "dark" ? "#192321" : "#eeefeb";
}

applyTheme();
systemTheme.addEventListener("change", applyTheme);

themeToggle.addEventListener("click", () => {
  preferredTheme = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme();

  try {
    localStorage.setItem("portfolio-theme", preferredTheme);
  } catch {
    // The selected theme still applies for this visit.
  }
});

const filterButtons = document.querySelectorAll("[data-filter]");
const projectCards = [...document.querySelectorAll("[data-category]")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let projectAnimations = [];

function stopProjectAnimations() {
  projectAnimations.forEach((animation) => animation.cancel());
  projectAnimations = [];
}

reducedMotion.addEventListener("change", stopProjectAnimations);

function filterProjects(filter) {
  const activeFilter = document.querySelector('[data-filter][aria-pressed="true"]');
  if (activeFilter?.dataset.filter === filter) return;

  const previousPositions = new Map();
  if (!reducedMotion.matches) {
    projectCards.filter((card) => !card.hidden).forEach((card) => {
      previousPositions.set(card, card.getBoundingClientRect().top);
    });
  }
  stopProjectAnimations();
  filterButtons.forEach((button) => {
    const active = button.dataset.filter === filter;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  projectCards.forEach((card) => {
    card.hidden = filter !== "all" && card.dataset.category !== filter;
  });

  if (!reducedMotion.matches) {
    projectCards.filter((card) => !card.hidden).forEach((card, index) => {
      const previousTop = previousPositions.get(card);
      const offset = previousTop === undefined ? 12 : previousTop - card.getBoundingClientRect().top;
      if (!offset && previousTop !== undefined) return;

      const animation = card.animate([
        { transform: `translateY(${offset}px)`, opacity: previousTop === undefined ? 0 : 1 },
        { transform: "translateY(0)", opacity: 1 },
      ], {
        duration: 420,
        delay: previousTop === undefined ? index * 45 : 0,
        easing: "cubic-bezier(.2, .75, .25, 1)",
        fill: "backwards",
      });
      projectAnimations.push(animation);
    });
  }

  updateActiveNav();
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => filterProjects(button.dataset.filter));
});

const header = document.querySelector(".site-header");
const navLinks = [...document.querySelectorAll(".site-nav a")];
const sections = navLinks.map((link) => document.querySelector(link.hash));

function updateActiveNav() {
  const marker = header.offsetHeight + 45;
  const nearBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 12;
  const activeSection = nearBottom
    ? sections.at(-1)
    : sections.findLast((section) => section.getBoundingClientRect().top <= marker);

  navLinks.forEach((link) => {
    const active = link.hash === `#${activeSection?.id}`;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

let scrollFrame;
window.addEventListener("scroll", () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    updateActiveNav();
    scrollFrame = undefined;
  });
}, { passive: true });
window.addEventListener("resize", updateActiveNav);
window.addEventListener("load", updateActiveNav);
updateActiveNav();

const copyButton = document.querySelector("[data-copy-email]");
const copyStatus = document.querySelector("[data-copy-status]");
const emailLink = document.querySelector(".contact-panel a[href^='mailto:']");
let copyFeedback;

copyButton.addEventListener("click", async () => {
  clearTimeout(copyFeedback);
  const email = emailLink.getAttribute("href").slice("mailto:".length);

  try {
    await navigator.clipboard.writeText(email);
    copyButton.textContent = root.lang === "en" ? "Copied" : "Đã sao chép";
    copyStatus.textContent = root.lang === "en" ? "Email address copied." : "Đã sao chép địa chỉ email.";
  } catch {
    copyButton.textContent = root.lang === "en" ? "Copy from the email link" : "Hãy sao chép từ liên kết email";
    copyStatus.textContent = root.lang === "en"
      ? "Automatic copying failed. Copy the address from the email link."
      : "Không thể sao chép tự động. Địa chỉ email nằm trong liên kết bên cạnh.";
  }

  copyFeedback = setTimeout(() => {
    copyButton.textContent = root.lang === "en" ? copyButton.dataset.en : "Sao chép email";
    copyStatus.textContent = "";
  }, 2600);
});

document.querySelector("[data-year]").textContent = new Date().getFullYear();

const languageToggle = document.querySelector("[data-language-toggle]");
const languageLabel = document.querySelector("[data-language-label]");
const translations = [];

for (const [key, attribute] of [
  ["en", null],
  ["en-aria-label", "aria-label"],
  ["en-alt", "alt"],
  ["en-content", "content"],
]) {
  const translationAttribute = `data-${key}`;
  document.querySelectorAll(`[${translationAttribute}]`).forEach((element) => {
    translations.push({
      element,
      attribute,
      vi: attribute ? element.getAttribute(attribute) : element.textContent.trim(),
      en: element.getAttribute(translationAttribute),
    });
  });
}

function applyLanguage(language) {
  root.lang = language;
  translations.forEach(({ element, attribute, vi, en }) => {
    const value = language === "en" ? en : vi;
    if (attribute) element.setAttribute(attribute, value);
    else element.textContent = value;
  });
  languageLabel.textContent = language.toUpperCase();
  document.dispatchEvent(new Event("portfolio:language"));
  clearTimeout(copyFeedback);
  copyStatus.textContent = "";
  updateActiveNav();
}

let savedLanguage;
try {
  savedLanguage = localStorage.getItem("portfolio-language");
} catch {
  // The page can still switch languages without storage.
}

applyLanguage(savedLanguage === "en" ? "en" : "vi");

languageToggle.addEventListener("click", () => {
  const language = root.lang === "en" ? "vi" : "en";
  applyLanguage(language);

  try {
    localStorage.setItem("portfolio-language", language);
  } catch {
    // The selected language still applies for this visit.
  }
});
