const STORAGE_KEYS = {
  theme: "extension-manager-theme",
  extensions: "extension-manager-items",
};

const state = {
  extensions: [],
  filter: "all",
};

const grid = document.querySelector(".extensions-grid");
const filterButtons = [...document.querySelectorAll(".filter-button")];
const themeToggle = document.querySelector(".theme-toggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');

function getStoredExtensions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.extensions));
  } catch {
    return null;
  }
}

function getStoredTheme() {
  return localStorage.getItem(STORAGE_KEYS.theme);
}

function saveExtensions() {
  localStorage.setItem(STORAGE_KEYS.extensions, JSON.stringify(state.extensions));
}

function applyTheme(theme) {
  const isDark = theme === "dark";

  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  themeMeta.setAttribute("content", isDark ? "#040918" : "#ebf2fc");
  localStorage.setItem(STORAGE_KEYS.theme, isDark ? "dark" : "light");
}

function getFilteredExtensions() {
  if (state.filter === "active") {
    return state.extensions.filter((extension) => extension.isActive);
  }

  if (state.filter === "inactive") {
    return state.extensions.filter((extension) => !extension.isActive);
  }

  return state.extensions;
}

function createExtensionCard(extension) {
  const card = document.createElement("article");
  card.className = "extension-card";
  card.dataset.name = extension.name;

  const main = document.createElement("div");
  main.className = "extension-main";

  const logo = document.createElement("img");
  logo.className = "extension-logo";
  logo.src = extension.logo;
  logo.alt = "";
  logo.width = 58;
  logo.height = 58;

  const copy = document.createElement("div");
  copy.className = "extension-copy";

  const name = document.createElement("h2");
  name.className = "extension-name";
  name.textContent = extension.name;

  const description = document.createElement("p");
  description.className = "extension-description";
  description.textContent = extension.description;

  copy.append(name, description);
  main.append(logo, copy);

  const actions = document.createElement("div");
  actions.className = "extension-actions";

  const removeButton = document.createElement("button");
  removeButton.className = "remove-button";
  removeButton.type = "button";
  removeButton.textContent = "Remove";
  removeButton.setAttribute("aria-label", `Remove ${extension.name}`);
  removeButton.addEventListener("click", () => removeExtension(extension.name));

  const toggle = document.createElement("button");
  toggle.className = "toggle";
  toggle.type = "button";
  toggle.setAttribute("role", "switch");
  toggle.setAttribute("aria-checked", String(extension.isActive));
  toggle.setAttribute(
    "aria-label",
    `${extension.isActive ? "Disable" : "Enable"} ${extension.name}`,
  );
  toggle.addEventListener("click", () => toggleExtension(extension.name));

  actions.append(removeButton, toggle);
  card.append(main, actions);

  return card;
}

function renderExtensions() {
  const filteredExtensions = getFilteredExtensions();
  grid.replaceChildren();

  if (filteredExtensions.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-state";
    emptyState.textContent = "No extensions to show.";
    grid.append(emptyState);
    return;
  }

  const fragment = document.createDocumentFragment();
  filteredExtensions.forEach((extension) => {
    fragment.append(createExtensionCard(extension));
  });
  grid.append(fragment);
}

function toggleExtension(name) {
  const extension = state.extensions.find((item) => item.name === name);
  if (!extension) return;

  extension.isActive = !extension.isActive;
  saveExtensions();
  renderExtensions();
}

function removeExtension(name) {
  state.extensions = state.extensions.filter((extension) => extension.name !== name);
  saveExtensions();
  renderExtensions();
}

function setFilter(filter) {
  state.filter = filter;

  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  renderExtensions();
}

async function initialize() {
  const storedTheme = getStoredTheme();
  const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  applyTheme(storedTheme || preferredTheme);

  const storedExtensions = getStoredExtensions();

  if (Array.isArray(storedExtensions)) {
    state.extensions = storedExtensions;
  } else {
    try {
      const response = await fetch("./data.json");
      if (!response.ok) throw new Error(`Could not load data.json (${response.status})`);
      state.extensions = await response.json();
      saveExtensions();
    } catch (error) {
      grid.replaceChildren();
      const message = document.createElement("p");
      message.className = "empty-state";
      message.textContent = "Unable to load extensions.";
      grid.append(message);
      console.error(error);
      return;
    }
  }

  renderExtensions();
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
});

initialize();
