// Every JSON file in /decks is bundled at build time. Add a file, push, done.
const files = import.meta.glob('/decks/*.json', { eager: true, import: 'default' });

export const decks = Object.entries(files)
  .map(([path, deck]) => ({
    ...deck,
    id: deck.id ?? path.split('/').pop().replace('.json', '')
  }))
  .sort((a, b) => a.title.localeCompare(b.title));

// Virtual deck pooling every card. Each card remembers its source deck and index,
// so progress is shared with the individual decks.
export const ALL_DECKS_ID = 'all-decks';
export const allDeck = {
  id: ALL_DECKS_ID,
  title: 'All decks',
  description: 'A mix of every card from every deck.',
  cards: decks.flatMap((d) => d.cards.map((card, idx) => ({ ...card, deckId: d.id, idx })))
};
export const deckList = decks.length > 1 ? [allDeck, ...decks] : decks;
