import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { drawOrientation, shuffle } from "../draw.js";

const cards = JSON.parse(readFileSync(new URL("../cards.json", import.meta.url), "utf8"));
const ids = cards.map(({ id }) => id);

test("deck contains 54 unique IDs with nine cards per group and five words per orientation", () => {
  assert.deepEqual([...ids].sort(), Array.from({ length: 54 }, (_, i) => String(i + 1).padStart(2, "0")));
  const groups = new Map();
  for (const card of cards) {
    groups.set(card.group, (groups.get(card.group) ?? 0) + 1);
    assert.equal(card.upright.length, 5, card.id);
    assert.equal(card.reversed.length, 5, card.id);
    assert.ok([...card.upright, ...card.reversed].every((word) => typeof word === "string" && word.trim()));
  }
  assert.equal(groups.size, 6);
  assert.ok([...groups.values()].every((count) => count === 9));
});

test("Fisher–Yates visits every slot except the first and preserves the source", () => {
  let calls = 0;
  assert.deepEqual(shuffle(ids, () => { calls += 1; return 0; }), [...ids.slice(1), ids[0]]);
  assert.equal(calls, 53);
  assert.deepEqual(shuffle(ids, () => 1 - Number.EPSILON), ids);
  assert.deepEqual(ids, cards.map(({ id }) => id));
});

test("three cards yield all six permutations across the possible swap choices", () => {
  const outcomes = new Set();
  for (const first of [0, 0.4, 0.8]) {
    for (const second of [0, 0.5]) {
      const draws = [first, second];
      outcomes.add(shuffle(["A", "B", "C"], () => draws.shift()).join(""));
    }
  }
  assert.equal(outcomes.size, 6);
});

test("orientation changes at exactly 0.5", () => {
  assert.equal(drawOrientation(() => 0), "upright");
  assert.equal(drawOrientation(() => 0.5 - Number.EPSILON), "upright");
  assert.equal(drawOrientation(() => 0.5), "reversed");
  assert.equal(drawOrientation(() => 1 - Number.EPSILON), "reversed");
});
