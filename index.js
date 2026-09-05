const defaultColors = {
  // Background colors
  hk: "#634F21",
  pl: "#491A1A",
  at: "#3F5D6F",
  ut: "#4A3256",
  omr: "#4F6449",

  // Border colors
  BETA: "#FF00FF",
  EDITING: "#0000FF",
  WRITING: "#FFA500",

  // Grid
  gridEnabled: true
};

let colores = { ...defaultColors };
let gridEnabled = true;


// --------------------------------
// LOAD SETTINGS
// --------------------------------

async function loadColors() {
  const saved = await chrome.storage.sync.get(defaultColors);

  colores = {
    ...defaultColors,
    ...saved
  };

  gridEnabled = saved.gridEnabled ?? true;

  applyColors();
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

    if (gridEnabled) {

      if (window.innerWidth > 2000) {

        grid.style.gridTemplateColumns =
          "repeat(6, minmax(0, 1fr))";

      } else {

        grid.style.gridTemplateColumns =
          "repeat(4, minmax(0, 1fr))";

      }

    } else {

      // Restore Ellipsus's normal grid
      grid.style.gridTemplateColumns = "";

    }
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


    articulo.style.minWidth = "18%";


    // --------------------------------
    // GET TAGS
    // --------------------------------

    const texto = hijo[0].textContent;

    const etiquetas = [
      ...texto.matchAll(/\[([^\]]+)\]/g)
    ].map(m => m[1]);


    // --------------------------------
    // BACKGROUND
    // --------------------------------

    articulo.style.backgroundColor = "";

    for (const et of etiquetas) {

      if (
        et === "hk" ||
        et === "pl" ||
        et === "at" ||
        et === "ut" ||
        et === "omr"
      ) {

        articulo.style.backgroundColor =
          colores[et];

        break;
      }
    }


    // --------------------------------
    // BORDER
    // --------------------------------

    // Clear the previous border first
    articulo.style.border = "";
    articulo.style.borderRadius = "";


    if (etiquetas.includes("BETA")) {

      articulo.style.border =
        `2px solid ${colores.BETA}`;

      articulo.style.borderRadius =
        "15px";

    }

    else if (etiquetas.includes("EDITING")) {

      articulo.style.border =
        `2px solid ${colores.EDITING}`;

      articulo.style.borderRadius =
        "15px";

    }

    else if (etiquetas.includes("WRITING")) {

      articulo.style.border =
        `2px solid ${colores.WRITING}`;

      articulo.style.borderRadius =
        "15px";

    }
  }
}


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

chrome.runtime.onMessage.addListener((message) => {

  if (
    message.type === "colorsUpdated" ||
    message.type === "settingsUpdated"
  ) {

    loadColors();

  }

});


// --------------------------------
// INITIAL LOAD
// --------------------------------

loadColors();



/*

{
    "manifest_version": 3,
    "name": "EllipsusColors",
    "description": "Change the colors of your works on Ellipsus main page",
    "version": "1.0",

    "content_scripts": [{
        "matches": ["https://write.ellipsus.com/?view=owned"],
        "js": ["index.js"]
    }]
}

*/