import { animate, stagger } from "motion";

const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
const reveals = [
  ".project-heading h2",
  ".filter-bar",
  ".skills-layout h2",
  ".skill-stack article",
  ".achievements > h2",
  ".timeline article",
  ".contact-layout h2",
  ".contact-panel",
].join(", ");
const counts = document.querySelectorAll("[data-count]");
const originalValues = new Map([...counts].map((element) => [element, element.textContent]));
const running = new Set();

function track(animation) {
  running.add(animation);
  animation.then(() => running.delete(animation));
}

const observer = new IntersectionObserver((entries) => {
  if (preference.matches) return;

  const visible = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
  visible.forEach((target) => observer.unobserve(target));

  const content = visible.filter((element) => !originalValues.has(element));
  if (content.length) {
    track(animate(content, { opacity: [0.15, 1], y: [27, 0] }, {
      duration: 0.52,
      delay: stagger(0.065),
      ease: [0.2, 0.7, 0.23, 1],
    }));
  }

  visible.filter((element) => originalValues.has(element)).forEach((element) => {
    const value = originalValues.get(element);
    const decimals = value.split(".")[1]?.length ?? 0;
    track(animate(0, Number(value), {
      duration: 0.95,
      ease: "easeOut",
      onUpdate: (current) => { element.textContent = current.toFixed(decimals); },
      onComplete: () => { element.textContent = value; },
    }));
  });
}, { threshold: 0.18 });

if (!preference.matches) {
  document.querySelectorAll(reveals).forEach((element) => observer.observe(element));
  counts.forEach((element) => observer.observe(element));
}

preference.addEventListener("change", () => {
  if (!preference.matches) return;

  observer.disconnect();
  running.forEach((animation) => animation.cancel());
  running.clear();
  originalValues.forEach((value, element) => { element.textContent = value; });
});
