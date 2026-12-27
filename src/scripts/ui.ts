/** Small page behaviours. Everything else is plain CSS. */
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

function initMenu() {
  const button = document.querySelector<HTMLButtonElement>("#menu-btn");
  if (!button) return;
  const setOpen = (open: boolean) => {
    button.setAttribute("aria-expanded", String(open));
    const label = open ? button.dataset.labelClose : button.dataset.labelOpen;
    if (label) button.setAttribute("aria-label", label);
  };
  const isOpen = () => button.getAttribute("aria-expanded") === "true";
  button.addEventListener("click", () => setOpen(!isOpen()));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && isOpen()) {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener("click", event => {
    if (isOpen() && !(event.target as Element).closest(".site-header")) {
      setOpen(false);
    }
  });
}

/** Calls `update` with the pointer position (0 to 1), once per frame. */
function followPointer(
  element: HTMLElement,
  update: (x: number, y: number) => void,
  reset: () => void
) {
  let frame = 0;
  let box: DOMRect;
  element.addEventListener("pointerenter", () => {
    box = element.getBoundingClientRect();
  });
  element.addEventListener("pointermove", event => {
    if (frame || !box) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      update(
        (event.clientX - box.left) / box.width,
        (event.clientY - box.top) / box.height
      );
    });
  });
  element.addEventListener("pointerleave", () => {
    cancelAnimationFrame(frame);
    frame = 0;
    reset();
  });
}

function initScene() {
  const scene = document.querySelector<HTMLElement>("[data-scene]");
  if (!scene) return;
  // Objects only float while the scene is on screen.
  new IntersectionObserver(([entry]) =>
    scene.classList.toggle("is-live", entry.isIntersecting)
  ).observe(scene);

  if (calm.matches || !finePointer.matches) return;
  const move = (x: number, y: number) => {
    scene.style.setProperty("--px", x.toFixed(3));
    scene.style.setProperty("--py", y.toFixed(3));
  };
  const area = scene.closest<HTMLElement>(".hero") ?? scene;
  followPointer(
    area,
    (x, y) => move(x * 2 - 1, y * 2 - 1),
    () => move(0, 0)
  );
}

/** The split of a head-to-head cover leans away from the side you point at. */
function initDuels() {
  if (calm.matches || !finePointer.matches) return;
  for (const duel of document.querySelectorAll<HTMLElement>("[data-duel]")) {
    const area = duel.closest<HTMLElement>("a") ?? duel;
    const shift = (value: number) =>
      duel.style.setProperty("--cut-shift", `${value.toFixed(1)}%`);
    followPointer(
      area,
      x => shift((0.5 - x) * 20),
      () => shift(0)
    );
  }
}

function initToc() {
  const links = new Map<string, HTMLAnchorElement>();
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "[data-toc] a"
  )) {
    links.set(decodeURIComponent(link.hash.slice(1)), link);
  }
  if (!links.size) return;
  const headings = [...links.keys()]
    .map(id => document.getElementById(id))
    .filter(heading => heading !== null);
  const observer = new IntersectionObserver(
    () => {
      const passed = headings.filter(
        heading => heading.getBoundingClientRect().top < 160
      );
      const current = passed.at(-1)?.id;
      for (const [id, link] of links) {
        if (id === current) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      }
    },
    { rootMargin: "-150px 0px -40% 0px", threshold: [0, 1] }
  );
  headings.forEach(heading => observer.observe(heading));
}

/** Morphs a cover from the list into the article. */
function initCoverMorph() {
  type SwapEvent = Event & {
    viewTransition?: { finished: Promise<void> } | null;
    activation?: { entry?: { url: string | null } } | null;
  };
  const nameCover = (url: string | null | undefined, event: SwapEvent) => {
    if (!url || !event.viewTransition) return;
    if (document.querySelector(".post-cover")) return;
    const { pathname, origin } = new URL(url);
    if (origin !== location.origin || !pathname.startsWith("/posts/")) return;
    const link = [
      ...document.querySelectorAll<HTMLAnchorElement>(".tile-link"),
    ].find(
      ({ href }) =>
        new URL(href).pathname.replace(/\/$/, "") === pathname.replace(/\/$/, "")
    );
    const cover = link?.querySelector<HTMLElement>(".cover, .tile-stage");
    if (!cover) return;
    cover.style.viewTransitionName = "post-cover";
    void event.viewTransition.finished.finally(() => {
      cover.style.viewTransitionName = "";
    });
  };
  window.addEventListener("pageswap", event => {
    const swap = event as unknown as SwapEvent;
    nameCover(swap.activation?.entry?.url, swap);
  });
}

initMenu();
initScene();
initDuels();
initToc();
initCoverMorph();
