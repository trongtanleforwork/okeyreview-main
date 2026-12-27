const THEME_KEY = "theme";
const LIGHT = "light";
const DARK = "dark";

function getPreferredTheme(): string {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored) return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? DARK
    : LIGHT;
}

// Reuse the value already set by the inline FOUC-prevention script if available.
let themeValue: string =
  (window as unknown as { __theme?: { value: string } }).__theme?.value ??
  getPreferredTheme();

function persist(): void {
  localStorage.setItem(THEME_KEY, themeValue);
  reflect();
}

function reflect(): void {
  const root = document.firstElementChild;
  root?.setAttribute("data-theme", themeValue);
  root?.classList.toggle("dark", themeValue === DARK);

  // Fill <meta name="theme-color"> with the computed background colour so
  // Android's browser chrome matches the page background.
  const bg = window.getComputedStyle(document.body).backgroundColor;
  document
    .querySelector("meta[name='theme-color']")
    ?.setAttribute("content", bg);
}

function setup(): void {
  reflect();
  document
    .querySelector<HTMLElement>("#theme-btn")
    ?.addEventListener("click", event => {
      themeValue = themeValue === LIGHT ? DARK : LIGHT;
      spread(event.currentTarget as HTMLElement);
    });
}

/** The new theme spreads out from the button, where the browser supports it. */
function spread(button: HTMLElement): void {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || !document.startViewTransition) {
    persist();
    return;
  }
  const root = document.documentElement;
  const { left, top, width, height } = button.getBoundingClientRect();
  root.style.setProperty("--wave-x", `${left + width / 2}px`);
  root.style.setProperty("--wave-y", `${top + height / 2}px`);
  root.classList.add("theme-wave");
  document
    .startViewTransition(persist)
    .finished.finally(() => root.classList.remove("theme-wave"));
}

setup();

// Follow the system setting until the reader picks a theme with the button.
window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", ({ matches }) => {
    if (localStorage.getItem(THEME_KEY)) return;
    themeValue = matches ? DARK : LIGHT;
    reflect();
  });
