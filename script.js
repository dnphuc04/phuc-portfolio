const root = document.documentElement;
const themeToggle = document.querySelector("[data-theme-toggle]");
const storedTheme = localStorage.getItem("portfolio-theme");
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

root.dataset.theme = storedTheme || (prefersDark ? "dark" : "light");

themeToggle?.addEventListener("click", () => {
  const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = nextTheme;
  localStorage.setItem("portfolio-theme", nextTheme);
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);

document.querySelectorAll("[data-reveal]").forEach((element) => {
  revealObserver.observe(element);
});

const filterButtons = document.querySelectorAll("[data-filter]");
const projectCards = document.querySelectorAll("[data-category]");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;

    filterButtons.forEach((item) => item.classList.remove("is-active"));
    button.classList.add("is-active");

    projectCards.forEach((card) => {
      const shouldShow = filter === "all" || card.dataset.category === filter;
      card.classList.toggle("is-hidden", !shouldShow);
    });
  });
});

const navLinks = document.querySelectorAll(".site-nav a");
const sections = [...navLinks]
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

const setActiveNav = (sectionId) => {
  navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.getAttribute("href") === `#${sectionId}`);
  });
};

const updateActiveNav = () => {
  const headerHeight = document.querySelector(".site-header")?.offsetHeight || 0;
  const marker = headerHeight + 80;
  let activeSection = null;
  const nearPageBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 12;

  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= marker) {
      activeSection = section;
    }
  });

  if (nearPageBottom) {
    activeSection = sections[sections.length - 1];
  }

  setActiveNav(activeSection?.id);
};

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    const sectionId = link.getAttribute("href").slice(1);
    setActiveNav(sectionId);
  });
});

let scrollTicking = false;

window.addEventListener("scroll", () => {
  if (scrollTicking) return;

  scrollTicking = true;
  requestAnimationFrame(() => {
    updateActiveNav();
    scrollTicking = false;
  });
});

window.addEventListener("load", updateActiveNav);
updateActiveNav();

const glow = document.querySelector(".cursor-glow");

window.addEventListener("pointermove", (event) => {
  if (!glow) return;

  glow.style.left = `${event.clientX}px`;
  glow.style.top = `${event.clientY}px`;
});

const copyButton = document.querySelector("[data-copy-email]");

copyButton?.addEventListener("click", async () => {
  const email = "dnphuc04@gmail.com";

  try {
    await navigator.clipboard.writeText(email);
    copyButton.textContent = "Đã copy";
    setTimeout(() => {
      copyButton.textContent = "Copy email";
    }, 1600);
  } catch {
    window.location.href = `mailto:${email}`;
  }
});

document.querySelector("[data-year]").textContent = new Date().getFullYear();
