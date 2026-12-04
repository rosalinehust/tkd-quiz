// Every JSON file in /decks is bundled at build time. Add a file, push, done.
const files = import.meta.glob('/decks/*.json', { eager: true, import: 'default' });

// A multiple-choice card ("type": "mc") has `options` and `answer`: the index of the right
// option, or an array of indexes when several are right ("select all that apply").
// Fill in `choices` (what is shown), `correct` (every right option) and `a` (for display).
function normalize(card) {
  if (card.type !== 'mc') return card;
  const options = card.options ?? [];
  const correct = [].concat(card.answer ?? []).map((i) => options[i]).filter((o) => o !== undefined);
  if (!correct.length) console.warn('Quizloop: mc card has no valid options/answer', card);
  return { ...card, choices: options, correct, a: correct.join(', ') };
}

export const decks = Object.entries(files)
  .map(([path, deck]) => ({
    ...deck,
    id: deck.id ?? path.split('/').pop().replace('.json', ''),
    // A card's own `category` wins; otherwise it inherits the deck's.
    cards: deck.cards.map((card) => normalize({ category: deck.category, ...card }))
  }))
  .sort((a, b) => a.title.localeCompare(b.title));

// Virtual deck pooling every card. Each card remembers its source deck and index,
// so progress is shared with the individual decks.
export const ALL_DECKS_ID = 'all-decks';
export const allDeck = {
  id: ALL_DECKS_ID,
  title: 'Alla kortlek',
  description: 'En mix av varje kort från alla kortlek.',
  cards: decks.flatMap((d) => d.cards.map((card, idx) => ({ ...card, deckId: d.id, idx })))
};
export const deckList = decks.length > 1 ? [allDeck, ...decks] : decks;

// A card is a short card unless it says `"type": "long"`. Long cards have paragraph-length
// answers: they are for Study mode only and never appear in quizzes or ranked challenges.
export const isLongCard = (card) => card.type === 'long';
export const isMcCard = (card) => card.type === 'mc';
export const hasQuiz = (deck) => deck.cards.some((c) => !isLongCard(c));

export const categories = [
  ...new Set(decks.flatMap((d) => d.cards.map((c) => c.category)).filter(Boolean))
].sort((a, b) => a.localeCompare(b));

// A copy of the deck holding only one category. Every card is tagged with its source deck and
// original position, so progress is shared with the unfiltered deck. `pool` keeps the whole
// deck so quiz distractors don't run dry in a small category.
export function filterDeck(deck, category) {
  if (!category) return deck;
  const tagged = deck.cards.map((card, idx) => ({
    ...card,
    deckId: card.deckId ?? deck.id,
    idx: card.idx ?? idx
  }));
  return {
    ...deck,
    title: `${deck.title} · ${category}`,
    cards: tagged.filter((c) => c.category === category),
    pool: tagged
  };
}
