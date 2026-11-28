export function shuffle(ids, random = Math.random) {
  const shuffled = [...ids];
  for (let position = shuffled.length - 1; position > 0; position -= 1) {
    const other = Math.floor(random() * (position + 1));
    [shuffled[position], shuffled[other]] = [shuffled[other], shuffled[position]];
  }
  return shuffled;
}

export function drawOrientation(random = Math.random) {
  return random() < 0.5 ? "upright" : "reversed";
}
