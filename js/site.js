const root = document.documentElement;
const nodes = [...document.querySelectorAll(".node")];
const languageButtons = [...document.querySelectorAll("[data-lang]")];
const themeButton = document.querySelector(".theme");
const logo = document.querySelector(".logo");
const network = document.querySelector(".network");
const activationPaths = document.querySelector(".activation-paths");
const edgePaths = [...document.querySelectorAll(".plot .edges")];
const connections = edgePaths.flatMap((path) =>
  [...path.getAttribute("d").matchAll(/M(\d+ \d+)L(\d+ \d+)/g)].map(([segment, from, to]) => ({
    segment, from, to, path,
  }))
);
let hoveredNode = null;
let focusedNode = null;
const intro = document.querySelector(".intro");
const home = document.querySelector(".home");
const textNodes = [...document.querySelectorAll("[data-text]")];
const labelNodes = [...document.querySelectorAll("[data-label]")];
const english = document.querySelector("#english").content;
const content = {
  es: {
    details: document.querySelector(".details").cloneNode(true),
    title: "Hugo de León Pulido · Ingeniería de datos",
    skip: "Saltar al contenido",
    language: "Idioma",
    theme: "Modo oscuro",
    highlight2: "Martech Engineer en Merkle Spain",
    highlight3: "Graduado en Ciencia e Ingeniería de Datos por la Universidad de Oviedo",
    motto: "“La mejor forma de predecir el futuro es inventarlo.”",
    sections: "Secciones",
    about: "Sobre mí",
    experience: "Experiencia",
    projects: "Proyectos",
    contact: "Contacto",
    wip: "Trabajo en curso",
    back: "Volver al inicio",
  },
  en: {
    details: english.querySelector(".details"),
    title: "Hugo de León Pulido · Data engineering",
    skip: "Skip to content",
    language: "Language",
    theme: "Dark mode",
    highlight2: "Martech Engineer @ Merkle Spain",
    highlight3: "Data Science and Engineering Graduate @ University of Oviedo",
    motto: "“The best way to predict the future is to invent it.”",
    sections: "Sections",
    about: "About me",
    experience: "Experience",
    projects: "Projects",
    contact: "Contact",
    wip: "Work in progress",
    back: "Back to top",
  },
};

function readPreference(key) {
  try {
    return localStorage.getItem(`prov-${key}`);
  } catch {
    return null;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem(`prov-${key}`, value);
  } catch {
    // The controls also work with browser storage disabled.
  }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeButton.setAttribute("aria-checked", String(theme === "dark"));
  const logoSource = theme === "light" ? "logo2-light.png" : "logo2.png";
  if (logo.getAttribute("src") !== logoSource) logo.src = logoSource;
}

function renderConnections(completeOnClick = false) {
  const selectedNode = nodes.find((node) => node.hasAttribute("aria-current"));
  const candidate = hoveredNode ?? focusedNode;
  const previewNode = candidate === selectedNode ? null : candidate;
  const output = (previewNode ?? selectedNode)?.classList[1] ?? "";
  const mode = previewNode ? "preview" : "selection";
  if (!completeOnClick && network.dataset.output === output && network.dataset.mode === mode) return;

  network.dataset.output = output;
  network.dataset.mode = mode;
  for (const animation of activationPaths.getAnimations({ subtree: true })) animation.cancel();
  activationPaths.replaceChildren();
  if (!output) return;

  const targets = new Set(connections
    .filter(({ path }) => path.classList.contains(`edges-output-${output}`))
    .map(({ to }) => to));
  const reachable = new Set();
  for (const target of targets) {
    for (const connection of connections) {
      if (connection.to !== target) continue;
      reachable.add(connection);
      targets.add(connection.from);
    }
  }
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fillPaths = document.createElementNS(activationPaths.namespaceURI, "g");
  activationPaths.append(fillPaths);
  for (const path of edgePaths) {
    const segments = connections
      .filter((connection) => connection.path === path && reachable.has(connection))
      .map(({ segment }) => segment);
    if (!segments.length) continue;
    const highlight = path.cloneNode();
    highlight.setAttribute("d", segments.join(" "));
    fillPaths.append(highlight);
    if (previewNode && !reducedMotion) {
      const wave = highlight.cloneNode();
      wave.classList.add("wave-highlight");
      activationPaths.append(wave);
    }
  }

  if (previewNode && !reducedMotion) {
    // Keep the fill behind the brightest part of the first moving wave.
    fillPaths.animate(
      { clipPath: ["inset(-10% 100% -10% -10%)", "inset(-10% -10% -10% -10%)"] },
      { duration: 840, delay: 270, fill: "backwards", easing: "linear" }
    );
    const waveBand = document.querySelector(".wave-band");
    for (const animation of waveBand.getAnimations()) animation.currentTime = 0;
  }

  if (completeOnClick && !previewNode && !reducedMotion) {
    activationPaths.animate(
      { clipPath: ["inset(-10% 100% -10% -10%)", "inset(-10% -10% -10% -10%)"] },
      { duration: 540, easing: "cubic-bezier(.25,.65,.3,1)" }
    );
  }
}

function selectSection(completeOnClick = false) {
  const active = nodes.find((node) => node.hash === (location.hash === "#contacto" ? "#sobre-mi" : location.hash));
  const id = active?.hash.slice(1) ?? "";
  const details = document.querySelector(".details");
  intro.hidden = Boolean(active);
  home.hidden = !active;
  details.hidden = !active;
  for (const node of nodes) {
    if (node === active) node.setAttribute("aria-current", "location");
    else node.removeAttribute("aria-current");
  }
  renderConnections(completeOnClick);
  for (const panel of details.querySelectorAll(".chapter")) {
    panel.hidden = panel.id !== id;
  }
}

function applyLanguage(language) {
  const messages = content[language];
  root.lang = language;
  document.title = messages.title;
  document.querySelector(".details").replaceWith(messages.details.cloneNode(true));
  for (const element of textNodes) {
    element.textContent = messages[element.dataset.text];
  }
  for (const element of labelNodes) {
    element.setAttribute("aria-label", messages[element.dataset.label]);
  }
  for (const button of languageButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.lang === language));
  }
  applyTheme(root.dataset.theme);
  selectSection();
}

for (const node of nodes) {
  node.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    hoveredNode = node;
    renderConnections();
  });
  node.addEventListener("pointerleave", () => {
    if (hoveredNode !== node) return;
    hoveredNode = null;
    renderConnections();
  });
  node.addEventListener("focus", () => {
    if (!node.matches(":focus-visible")) return;
    focusedNode = node;
    renderConnections();
  });
  node.addEventListener("blur", () => {
    if (focusedNode !== node) return;
    focusedNode = null;
    renderConnections();
  });
  node.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    hoveredNode = null;
    focusedNode = null;
    if (location.hash !== node.hash) history.pushState(null, "", node.hash);
    selectSection(true);
    const heading = document.getElementById(node.hash.slice(1)).querySelector("h2");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: "nearest" });
  });
}
home.addEventListener("click", (event) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  // Swap to the home view before moving, so the browser never scrolls the old section.
  event.preventDefault();
  if (location.hash !== home.hash) history.pushState(null, "", home.hash);
  selectSection();
  const main = document.getElementById("main");
  main.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "instant" });
});
window.addEventListener("hashchange", () => selectSection());

for (const button of languageButtons) {
  button.addEventListener("click", () => {
    applyLanguage(button.dataset.lang);
    savePreference("language", button.dataset.lang);
  });
}

themeButton.addEventListener("click", () => {
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  savePreference("theme", theme);
});

root.dataset.theme = readPreference("theme") === "light" ? "light" : "dark";
applyLanguage(readPreference("language") === "en" ? "en" : "es");
root.dataset.enhanced = "";
document.querySelector(".controls").hidden = false;
