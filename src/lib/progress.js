// Leitner boxes (1-5) kept in localStorage. Higher box = longer wait before review.
const KEY = 'tkd-quiz:progress:v1';
const INTERVAL_DAYS = [0, 1, 2, 4, 8, 16]; // index = box
const DAY = 86_400_000;

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
}
function save(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
}
const keyFor = (deckId, card, i) => `${card.deckId ?? deckId}:${card.id ?? card.idx ?? i}`;

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function record(deckId, card, i, correct) {
  const data = load();
  const k = keyFor(deckId, card, i);
  const box = correct ? Math.min(5, (data[k]?.box ?? 1) + 1) : 1;
  // A miss comes back in 10 minutes; a hit waits according to its new box.
  data[k] = { box, due: Date.now() + (correct ? INTERVAL_DAYS[box] * DAY : 10 * 60_000) };
  save(data);
}

/** Cards that are new or due, weakest first. */
export function dueCards(deck) {
  const data = load();
  const now = Date.now();
  return deck.cards
    .map((card, i) => ({ card, i, st: data[keyFor(deck.id, card, i)] }))
    .filter((x) => !x.st || x.st.due <= now)
    .sort((a, b) => (a.st?.box ?? 0) - (b.st?.box ?? 0));
}

export function deckStats(deck) {
  const data = load();
  const now = Date.now();
  let due = 0, mastered = 0;
  deck.cards.forEach((card, i) => {
    const st = data[keyFor(deck.id, card, i)];
    if (!st || st.due <= now) due++;
    if (st && st.box >= 4) mastered++;
  });
  return { due, mastered, total: deck.cards.length };
}
