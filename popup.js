const perRowInput = document.getElementById("perRow");

// { name, type: "background" or "border", color }
let tags = [];
let saveTimer;


function saveTags() {
  clearTimeout(saveTimer);
  chrome.storage.sync.set({ tags });
}


function createStyleSelect(value) {
  const select = document.createElement("select");

  for (const option of ["solid", "dashed", "dotted"]) {
    select.add(new Option(option, option));
  }

  select.value = value ?? "solid";
  return select;
}


// Build one row: tag name, color picker and remove button
function createRow(tag) {
  const row = document.createElement("div");
  row.className = "color-row";

  const label = document.createElement("label");
  label.textContent = tag.name;

  const controls = document.createElement("span");
  controls.className = "controls";

  const input = document.createElement("input");
  input.type = "color";
  input.value = tag.color;
  input.setAttribute("aria-label", `${tag.name} color`);

  // While dragging in the picker, wait for a pause before saving,
  // because Chrome limits how often sync storage can be written
  input.addEventListener("input", () => {
    tag.color = input.value;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveTags, 300);
  });

  input.addEventListener("change", saveTags);

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "remove";
  remove.textContent = "×";
  remove.setAttribute("aria-label", `Remove ${tag.name}`);

  remove.addEventListener("click", () => {
    tags = tags.filter(other => other !== tag);
    saveTags();
    showTags();
  });

  if (tag.type === "border") {
    const select = createStyleSelect(tag.style);
    select.setAttribute("aria-label", `${tag.name} line style`);

    select.addEventListener("change", () => {
      tag.style = select.value;
      saveTags();
    });

    controls.append(select);
  }

  controls.append(input, remove);
  row.append(label, controls);

  return row;
}


function showTags() {
  for (const section of document.querySelectorAll(".section")) {
    const rows = tags
      .filter(tag => tag.type === section.dataset.type)
      .map(createRow);

    section.querySelector(".tag-list").replaceChildren(...rows);
  }
}


// "Add" buttons (pressing Enter works too)
for (const section of document.querySelectorAll(".section")) {
  const form = section.querySelector(".add-form");
  const nameInput = form.querySelector(".new-name");
  const colorInput = form.querySelector(".new-color");
  const styleInput = form.querySelector(".new-style");

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    // Accept "tag", "[tag]" or "(tag)"
    const name = nameInput.value
      .trim()
      .replace(/^[\[(]|[\])]$/g, "")
      .trim();

    if (!name) {
      return;
    }

    const type = section.dataset.type;
    const existing = tags.find(
      tag => tag.type === type &&
        tag.name.toLowerCase() === name.toLowerCase()
    );

    // Adding a tag that already exists just changes its color
    if (existing) {
      existing.color = colorInput.value;

      if (styleInput) {
        existing.style = styleInput.value;
      }
    } else {
      const tag = { name, type, color: colorInput.value };

      if (styleInput) {
        tag.style = styleInput.value;
      }

      tags.push(tag);
    }

    nameInput.value = "";
    saveTags();
    showTags();
  });
}


// Load saved settings
async function loadSettings() {
  const saved = await chrome.storage.sync.get(["tags", "perRow"]);

  tags = saved.tags ?? [];
  perRowInput.value = saved.perRow ?? "";

  showTags();
}


// Number of works per row (empty = Ellipsus's normal layout)
perRowInput.addEventListener("input", () => {
  if (perRowInput.value === "") {
    chrome.storage.sync.remove("perRow");
    return;
  }

  const number = Math.round(Number(perRowInput.value));
  const clamped = Math.min(10, Math.max(1, number));

  perRowInput.value = clamped;
  chrome.storage.sync.set({ perRow: clamped });
});


// Initial load
loadSettings();