// Empty until the user adds something
let tags = [];      // { name, type: "background" or "border", color }
let perRow = null;
let own = {};       // colors chosen for single cards, by "work:<id>"


// Identify a card by the ID in its link, so renaming keeps its color
function cardKey(card) {
  const href = card.querySelector("a[href]")?.getAttribute("href");

  if (!href) {
    return null;
  }

  const ids = href.match(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi
  );

  return `work:${ids ? ids[ids.length - 1] : href}`;
}


// --------------------------------
// LOAD SETTINGS
// --------------------------------

async function loadColors() {
  const saved = await chrome.storage.sync.get(null);

  own = saved;

  tags = saved.tags ?? [];
  perRow = saved.perRow ?? null;

  applyColors();
}


// Color for the first tag in the title that has one of this type
function findTag(etiquetas, type) {
  for (const et of etiquetas) {
    const match = tags.find(
      tag => tag.type === type && tag.name.toLowerCase() === et
    );

    if (match) {
      return match;
    }
  }

  return null;
}


// Only these line styles are accepted
function lineStyle(style) {
  return ["dashed", "dotted"].includes(style) ? style : "solid";
}


// --------------------------------
// APPLY COLORS / GRID
// --------------------------------

function applyColors() {

  // --------------------------------
  // GRID
  // --------------------------------

  const grid = document.querySelector(
    ".styles_nodeGrid__MUI8z"
  );

  if (grid) {

    // An empty value restores Ellipsus's normal grid
    grid.style.gridTemplateColumns = perRow
      ? `repeat(${perRow}, minmax(0, 1fr))`
      : "";

  }


  // --------------------------------
  // CARDS
  // --------------------------------

  const articulos = document.querySelectorAll(
    ".styles_nodeCard__rliIg"
  );


  for (const articulo of articulos) {

    const hijo = articulo.getElementsByClassName(
      "styles_nameWrapperToRight__6JuLR"
    );

    if (!hijo[0]) {
      continue;
    }


    // Let cards shrink so that up to 10 fit in a row
    articulo.style.minWidth = perRow ? "0" : "";


    // --------------------------------
    // GET TAGS
    // --------------------------------

    const texto = hijo[0].textContent;

    // Tags can be written [like this] or (like this),
    // and are kept in the order they appear in the title
    const etiquetas = [
      ...texto.matchAll(/\[([^\]]+)\]/g),
      ...texto.matchAll(/\(([^)]+)\)/g)
    ]
      .sort((a, b) => a.index - b.index)
      .map(m => m[1].trim().toLowerCase());


    addCardButton(articulo);

    const propio = own[cardKey(articulo)] ?? {};


    // --------------------------------
    // BACKGROUND
    // --------------------------------

    articulo.style.backgroundColor =
      propio.background ?? findTag(etiquetas, "background")?.color ?? "";


    // --------------------------------
    // BORDER
    // --------------------------------

    const bordeTag = findTag(etiquetas, "border");
    const borde = propio.border ?? bordeTag?.color;
    const estilo = lineStyle(
      propio.border ? propio.borderStyle : bordeTag?.style
    );

    articulo.style.border = borde ? `2px ${estilo} ${borde}` : "";
    articulo.style.borderRadius = borde ? "15px" : "";
  }
}


// --------------------------------
// COLOR A SINGLE CARD
// --------------------------------

let panel = null;

// Keep clicks on our controls from also opening the work
function isolate(element) {
  for (const type of [
    "pointerdown", "pointerup", "mousedown", "mouseup",
    "click", "keydown", "keyup"
  ]) {
    element.addEventListener(type, event => {
      event.stopPropagation();

      if (type === "keydown" && event.key === "Escape") {
        closePanel();
      }
    });
  }
}


// The button sits on top of the card but outside it, because the whole
// card is clickable and would take the click otherwise
function addCardButton(card) {
  const holder = card.parentElement;

  if (holder.querySelector(":scope > .ec-button") || !cardKey(card)) {
    return;
  }

  const button = document.createElement("button");
  button.type = "button";
  button.className = "ec-button";
  button.textContent = "🎨";
  button.title = "Color only this card";
  button.setAttribute("aria-label", button.title);

  isolate(button);

  button.addEventListener("click", event => {
    event.preventDefault();
    openPanel(card, button);
  });

  holder.setAttribute("data-ec-holder", "");
  holder.append(button);
}


function closePanel() {
  panel?.remove();
  panel = null;
}


function openPanel(card, button) {
  closePanel();

  const key = cardKey(card);
  const choice = { ...own[key] };
  let timer;

  const save = () => {
    clearTimeout(timer);

    if (choice.background || choice.border) {
      chrome.storage.sync.set({ [key]: choice });
    } else {
      chrome.storage.sync.remove(key);
    }
  };

  panel = document.createElement("div");
  panel.className = "ec-panel";
  isolate(panel);

  const clearers = [];
  let styleSelect;

  for (const [type, text] of [
    ["background", "Background"],
    ["border", "Border"]
  ]) {
    const label = document.createElement("label");
    const input = document.createElement("input");

    input.type = "color";
    input.value = choice[type] ?? "#808080";
    input.classList.toggle("ec-unset", !choice[type]);

    // Small x that removes just this color
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "ec-remove";
    remove.textContent = "×";
    remove.title = `Remove ${text.toLowerCase()} color`;
    remove.setAttribute("aria-label", remove.title);
    remove.disabled = !choice[type];

    const clear = () => {
      delete choice[type];

      if (type === "border") {
        delete choice.borderStyle;
        styleSelect.value = "solid";
      }

      input.classList.add("ec-unset");
      remove.disabled = true;
    };

    remove.addEventListener("click", () => {
      clear();
      save();
    });

    input.addEventListener("input", () => {
      choice[type] = input.value;
      input.classList.remove("ec-unset");
      remove.disabled = false;
      clearTimeout(timer);
      timer = setTimeout(save, 300);
    });

    input.addEventListener("change", save);

    label.append(text, input);

    const row = document.createElement("div");
    row.className = "ec-row";
    row.append(label, remove);
    panel.append(row);
    clearers.push(clear);
  }

  // Line style for the border
  const styleRow = document.createElement("div");
  styleRow.className = "ec-row";

  const styleLabel = document.createElement("label");
  styleSelect = document.createElement("select");
  styleSelect.className = "ec-style";

  for (const option of ["solid", "dashed", "dotted"]) {
    styleSelect.add(new Option(option, option));
  }

  styleSelect.value = lineStyle(choice.borderStyle);

  styleSelect.addEventListener("change", () => {
    choice.borderStyle = styleSelect.value;
    save();
  });

  styleLabel.append("Line", styleSelect);
  styleRow.append(styleLabel);
  panel.insertBefore(styleRow, null);

  const reset = document.createElement("button");
  reset.type = "button";
  reset.textContent = "Reset";

  reset.addEventListener("click", () => {
    clearers.forEach(clear => clear());
    save();
  });

  panel.append(reset);
  document.body.append(panel);

  // Place it under the button, without leaving the window
  const box = button.getBoundingClientRect();
  const left = Math.min(box.left, window.innerWidth - panel.offsetWidth - 8);
  const below = box.bottom + 4;
  const fits = below + panel.offsetHeight < window.innerHeight;

  panel.style.left = `${Math.max(8, left)}px`;
  panel.style.top =
    `${fits ? below : box.top - panel.offsetHeight - 4}px`;
}


// Close the panel when clicking elsewhere, scrolling or pressing Escape
document.addEventListener("pointerdown", event => {
  if (!event.target.closest(".ec-panel, .ec-button")) {
    closePanel();
  }
}, true);

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closePanel();
  }
}, true);

window.addEventListener("scroll", closePanel, true);


// --------------------------------
// WATCH FOR PAGE CHANGES
// --------------------------------

const observer = new MutationObserver(() => {
  applyColors();
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});


// --------------------------------
// LISTEN FOR POPUP CHANGES
// --------------------------------

chrome.storage.onChanged.addListener((changes, area) => {

  if (area === "sync") {
    loadColors();
  }

});


// --------------------------------
// INITIAL LOAD
// --------------------------------

loadColors();