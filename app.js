import { drawOrientation, shuffle } from "./draw.js";

const byId = (id) => document.getElementById(id);
const sections = ["cover", "waiting", "selection", "reveal", "error"];
const deck = byId("deck");
const flip = byId("flip");
const artwork = byId("artwork");
const result = byId("result");
const announcement = byId("announcement");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const imageBase = new URL("./", import.meta.url);
let state = "cover";
let cards;
let positions = [];

const motifs = {
  "天象": '<circle cx="60" cy="60" r="23"/><path d="M60 37a23 23 0 0 1 0 46c12-12 12-34 0-46ZM60 25v6m0 58v6M25 60h6m58 0h6"/>',
  "生類": '<path d="M60 83 31 52l7-18 22 14 22-14 7 18Zm0 0V60M42 55l10 5m26-5-10 5"/>',
  "草木": '<path d="M60 89V53m0 6c-27 0-28-19-18-24 5-3 13 3 18 11 5-8 13-14 18-11 10 5 9 24-18 24Zm0 20c-14 0-21-6-24-12 12-2 21 4 24 12Zm0 0c14 0 21-6 24-12-12-2-21 4-24 12Z"/>',
  "器物": '<circle cx="60" cy="44" r="12"/><path d="M60 56v30h13m-13-9h10"/><circle cx="60" cy="44" r="5"/>',
  "境界": '<path d="M41 84V52a19 19 0 0 1 38 0v32M34 85h52M50 84V52a10 10 0 0 1 20 0v32m-10-24v9"/>',
  "幽玄": '<path d="M60 30c0 19 11 30 30 30-19 0-30 11-30 30 0-19-11-30-30-30 19 0 30-11 30-30Z"/><circle cx="60" cy="60" r="6"/>',
};
const individualMotifs = {
  "01": '<circle cx="60" cy="53" r="20"/><path d="M45 80h30m-26 6h22m-15 6h8"/>',
  "33": '<circle cx="50" cy="60" r="15"/><circle cx="70" cy="60" r="15"/>',
  "45": '<path d="M60 63 38 41m22 22 22-22M60 63v24M38 51V41h10m24 0h10v10m-29 29 7 7 7-7"/>',
};

function show(section, focusTarget) {
  state = section;
  for (const name of sections) byId(name).hidden = name !== section;
  if (focusTarget) {
    // Safari can leave focus on a now-hidden button after a touch activation.
    window.scrollTo(0, 0);
    focusTarget.focus({ preventScroll: true });
  }
}

function checkedCards(data) {
  if (!Array.isArray(data) || data.length !== 54) throw new Error("Expected 54 cards");
  const groups = new Map();
  const byNumber = new Map();
  for (const card of data) {
    if (
      !card || typeof card.id !== "string" || !/^(0[1-9]|[1-4][0-9]|5[0-4])$/.test(card.id) ||
      byNumber.has(card.id) || !Object.hasOwn(motifs, card.group) ||
      ![card.name, card.poem, card.image].every((value) => typeof value === "string" && value.length > 0) ||
      !["upright", "reversed"].every((key) => Array.isArray(card[key]) && card[key].length === 5 &&
        card[key].every((word) => typeof word === "string" && word.trim()))
    ) throw new Error("Invalid card data");
    byNumber.set(card.id, card);
    groups.set(card.group, (groups.get(card.group) ?? 0) + 1);
  }
  if (groups.size !== 6 || [...groups.values()].some((count) => count !== 9)) {
    throw new Error("Expected nine cards in each group");
  }
  return byNumber;
}

async function start() {
  if (state !== "cover" && state !== "error") return;
  show("waiting", byId("waiting-title"));
  try {
    if (!cards) {
      const response = await fetch(new URL("cards.json", imageBase), { cache: "no-cache" });
      if (!response.ok) throw new Error("Card data request failed");
      cards = checkedCards(await response.json());
    }
    positions = shuffle(cards.keys());
    const choices = positions.map((_, position) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "card-choice";
      button.setAttribute("aria-label", `裏向きのカード ${position + 1} / 54`);
      button.addEventListener("click", () => select(position));
      return button;
    });
    deck.replaceChildren(...choices);
    if (!reducedMotion.matches) await new Promise((resolve) => setTimeout(resolve, 2000));
    show("selection", byId("selection-title"));
    deck.scrollLeft = 0;
  } catch {
    show("error", byId("error-title"));
  }
}

function paint(card, orientation) {
  artwork.dataset.group = card.group;
  artwork.dataset.blank = String(card.id === "54");
  artwork.classList.toggle("is-reversed", orientation === "reversed");
  const motif = individualMotifs[card.id] ?? motifs[card.group];
  artwork.innerHTML = card.id === "54" ? "" :
    `<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="60" cy="60" r="49" opacity=".45" stroke-dasharray="1 4"/>
      <path d="m60 6 3 5-3 5-3-5Zm0 98 3 5-3 5-3-5Z" fill="currentColor"/>
      ${motif}
    </svg>`;
  const image = new Image();
  image.alt = "";
  image.addEventListener("load", () => { if (state === "reveal" && activeImage === image) artwork.append(image); }, { once: true });
  activeImage = image;
  image.src = new URL(card.image, imageBase);
}

let activeImage;
async function select(position) {
  if (state !== "selection") return;
  show("reveal");
  const card = cards.get(positions[position]);
  const orientation = drawOrientation();
  const label = orientation === "upright" ? "正位置" : "逆位置";
  paint(card, orientation);
  byId("card-meta").textContent = `No. ${card.id}　◇　${card.group}`;
  byId("card-name").textContent = card.name;
  byId("orientation").textContent = label;
  byId("keywords").replaceChildren(...card[orientation].map((word) => {
    const item = document.createElement("li");
    item.textContent = word;
    return item;
  }));
  byId("poem").textContent = card.poem;
  window.scrollTo(0, 0);
  if (!reducedMotion.matches) {
    // Allow both faces to render before starting the CSS transition.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    flip.classList.add("is-turned");
    await new Promise((resolve) => setTimeout(resolve, 700));
  } else {
    flip.classList.add("is-turned");
  }
  result.hidden = false;
  byId("card-name").focus({ preventScroll: true });
  announcement.textContent = `${card.name}、${label}。`;
}

function moveDeck(direction) {
  const card = deck.firstElementChild;
  if (!card) return;
  const stride = card.getBoundingClientRect().width + parseFloat(getComputedStyle(deck).columnGap);
  const page = Math.max(1, Math.floor(deck.clientWidth / stride));
  deck.scrollBy({ left: direction * page * stride, behavior: reducedMotion.matches ? "auto" : "smooth" });
}

byId("open").addEventListener("click", start);
byId("retry").addEventListener("click", start);
byId("previous").addEventListener("click", () => moveDeck(-1));
byId("next").addEventListener("click", () => moveDeck(1));
deck.addEventListener("keydown", (event) => {
  if (!event.target.matches(".card-choice")) return;
  const neighbors = {
    ArrowLeft: event.target.previousElementSibling,
    ArrowRight: event.target.nextElementSibling,
    Home: deck.firstElementChild,
    End: deck.lastElementChild,
  };
  if (Object.hasOwn(neighbors, event.key)) {
    event.preventDefault();
    neighbors[event.key]?.focus();
  }
});
byId("return").addEventListener("click", () => {
  positions = [];
  activeImage = undefined;
  artwork.replaceChildren();
  deck.replaceChildren();
  flip.classList.remove("is-turned");
  result.hidden = true;
  announcement.textContent = "";
  show("cover", byId("open"));
});

const back = new Image();
back.addEventListener("load", () => {
  document.documentElement.style.setProperty("--back", `url("${back.src}"), url("./assets/card-back-placeholder.svg")`);
}, { once: true });
back.src = new URL("assets/card-back.webp", imageBase);
