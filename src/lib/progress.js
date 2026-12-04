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

/** result: true (got it), false (missed), or 'partial' (long cards: knew some of it). */
export function record(deckId, card, i, result) {
  const data = load();
  const k = keyFor(deckId, card, i);
  const prev = data[k]?.box ?? 1;
  if (result === 'partial') {
    // Drop one box and review again on that box's schedule.
    const box = Math.max(1, prev - 1);
    data[k] = { box, due: Date.now() + Math.max(INTERVAL_DAYS[box], 1) * DAY };
  } else if (result) {
    const box = Math.min(5, prev + 1);
    data[k] = { box, due: Date.now() + INTERVAL_DAYS[box] * DAY };
  } else {
    // A miss comes back in 2 minutes.
    data[k] = { box: 1, due: Date.now() + 2 * 60_000 };
  }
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
