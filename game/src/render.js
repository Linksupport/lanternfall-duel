import { ELEMENTS } from "./cards.js";

export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function setPress(node, onClick) {
  if (typeof onClick === "function") {
    node.addEventListener("click", onClick);
    node.style.cursor = "pointer";
  }
}

function makeArt(card) {
  const element = ELEMENTS[card.element];
  const art = el("div", "card-art");
  if (element && element.icon) art.innerHTML = element.icon;
  return art;
}

function keywordLabel(card) {
  if (!Array.isArray(card.keywords) || !card.keywords.length) return "";
  return card.keywords
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" · ");
}

function spellText(card) {
  const amount = Number(card.amount) || 0;
  const bonusAttack = Number(card.bonusAttack) || 0;
  const bonusHealth = Number(card.bonusHealth) || 0;
  switch (card.spell) {
    case "damage":
      return `Deal <b>${amount}</b> damage to an enemy.`;
    case "heal":
      return `Restore <b>${amount}</b> life to your hero.`;
    case "draw":
      return `Draw <b>${amount}</b> cards.`;
    case "buff":
      return `Give a friendly creature <b>+${bonusAttack}/+${bonusHealth}</b>.`;
    default:
      return card.flavor || "";
  }
}

function addStats(node, attack, health, healthClass) {
  node.append(el("div", "card-attack", attack));
  const hp = el("div", "card-health" + (healthClass ? " " + healthClass : ""), health);
  node.append(hp);
}

function addCardFace(node, card) {
  node.dataset.cardId = card.id;
  node.append(el("div", "card-cost", card.cost));
  node.append(makeArt(card));
  const keyword = keywordLabel(card);
  if (keyword) node.append(el("div", "card-keyword", keyword));
  node.append(el("div", "card-name", card.name));
  const text = el("div", "card-text");
  if (card.type === "spell") text.innerHTML = spellText(card);
  else text.textContent = card.flavor || "";
  node.append(text);
  node.append(el("div", "card-type", card.type === "spell" ? "Spell" : "Creature"));
}

export function cardEl(card, opts = {}) {
  const classes = ["card", "el-" + card.element];
  if (card.type === "spell") classes.push("spell");
  if (opts.playable) classes.push("playable");
  if (opts.playable === false) classes.push("not-playable");
  if (opts.selected) classes.push("selected");
  if (opts.dim) classes.push("dim");
  const node = el("div", classes.join(" "));
  addCardFace(node, card);
  if (card.type !== "spell") addStats(node, card.attack, card.health, "");
  setPress(node, opts.onClick);
  return node;
}

export function creatureEl(unit, opts = {}) {
  if (!unit || !unit.card) {
    const cls = "board-slot empty" + (opts.targetable ? " targetable" : "");
    const slot = el("div", cls);
    setPress(slot, opts.onClick);
    return slot;
  }
  const card = unit.card;
  const attack = unit.atk ?? card.attack;
  const hp = unit.hp ?? card.health;
  const maxHp = unit.maxHp ?? card.health;
  const sleepy = Boolean(unit.sleepy) || !unit.ready;
  const classes = ["card", "el-" + card.element];
  if (opts.enemy) classes.push("enemy");
  classes.push(sleepy ? "sleepy" : "ready");
  if (opts.selected) classes.push("selected");
  if (opts.targetable) classes.push("targetable");
  if (opts.attacking) classes.push("attacking");
  const node = el("div", classes.join(" "));
  addCardFace(node, card);
  let healthClass = "";
  if (hp < maxHp) healthClass = "hurt";
  else if (maxHp > card.health) healthClass = "buffed";
  addStats(node, attack, hp, healthClass);
  if (sleepy) node.append(el("div", "card-notice", "zzz"));
  setPress(node, opts.onClick);
  return node;
}

export function cardBackEl() {
  const back = el("div", "card-back");
  back.setAttribute("aria-hidden", "true");
  return back;
}

export function manaEl(container, pool) {
  if (typeof container === "string") container = document.getElementById(container);
  const data = pool || (container && container.dataset) || {};
  const cur = Math.max(0, Number(data.cur) || 0);
  const max = Math.max(0, Number(data.max) || 0);
  const count = Math.max(8, max);
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    let cls = "mana-crystal";
    if (i < cur) cls += " full";
    else if (i >= max) cls += " empty";
    frag.append(el("span", cls));
  }
  if (!container) return frag;
  container.replaceChildren(frag);
  container.dataset.cur = cur;
  container.dataset.max = max;
  return container;
}

export function floatNum(layer, text, cls, xPct, yPct) {
  const host = typeof layer === "string" ? document.getElementById(layer) : layer;
  if (!host) return null;
  const node = el("div", "float-num" + (cls ? " " + cls : ""), text);
  node.style.left = `${Number(xPct) || 0}%`;
  node.style.top = `${Number(yPct) || 0}%`;
  host.append(node);
  const remove = () => node.remove();
  node.addEventListener("animationend", remove, { once: true });
  setTimeout(remove, 1050);
  return node;
}

export default {
  el,
  cardEl,
  creatureEl,
  cardBackEl,
  manaEl,
  floatNum,
};
