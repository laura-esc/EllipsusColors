const defaultColors = {
  hk: "#634F21",
  pl: "#491A1A",
  at: "#3F5D6F",
  ut: "#4A3256",
  omr: "#4F6449",

  BETA: "#FF00FF",
  EDITING: "#0000FF",
  WRITING: "#FFA500",

  gridEnabled: true
};

const colorInputs = [
  "hk",
  "pl",
  "at",
  "ut",
  "omr",
  "BETA",
  "EDITING",
  "WRITING"
];


// Load saved settings
async function loadSettings() {
  const saved = await chrome.storage.sync.get(defaultColors);

  // Load colors
  for (const name of colorInputs) {
    const input = document.getElementById(name);

    if (input) {
      input.value = saved[name];
    }
  }

  // Load grid switch
  const gridToggle = document.getElementById("gridToggle");

  if (gridToggle) {
    gridToggle.checked = saved.gridEnabled;
  }
}


// Tell the current Ellipsus tab to update
async function notifyContentScript() {
  const tabs = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  if (tabs[0]?.id) {
    chrome.tabs.sendMessage(
      tabs[0].id,
      {
        type: "settingsUpdated"
      }
    ).catch(() => {});
  }
}


// Save a color
async function saveColor(name, value) {
  await chrome.storage.sync.set({
    [name]: value
  });

  await notifyContentScript();
}


// Color picker listeners
for (const name of colorInputs) {
  const input = document.getElementById(name);

  if (input) {
    input.addEventListener("input", (event) => {
      saveColor(name, event.target.value);
    });
  }
}


// Grid switch listener
const gridToggle = document.getElementById("gridToggle");

if (gridToggle) {
  gridToggle.addEventListener("change", async (event) => {

    await chrome.storage.sync.set({
      gridEnabled: event.target.checked
    });

    await notifyContentScript();
  });
}


// Initial load
loadSettings();