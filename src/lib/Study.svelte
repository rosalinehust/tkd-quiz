<script>
  import { dueCards, record, shuffle } from './progress.js';

  let { deck, onexit } = $props();

  let queue = $state([]);
  let flipped = $state(false);
  let done = $state(0);
  let total = $state(0);

  function start(all = false) {
    const pool = all ? shuffle(deck.cards.map((card, i) => ({ card, i }))) : dueCards(deck);
    queue = pool.slice(0, 20);
    total = queue.length;
    done = 0;
    flipped = false;
  }
  start();

  const current = $derived(queue[0]);

  function answer(ok) {
    const item = queue[0];
    record(deck.id, item.card, item.i, ok);
    // A miss goes to the back of this session's queue.
    queue = ok ? queue.slice(1) : [...queue.slice(1), item];
    if (ok) done += 1;
    flipped = false;
  }

  function onkey(e) {
    if (!current) return;
    const onButton = e.target instanceof Element && e.target.closest('button');
    if (e.code === 'Space' && !onButton) { e.preventDefault(); flipped = !flipped; }
    else if (flipped && e.key === '1') answer(false);
    else if (flipped && e.key === '2') answer(true);
  }
</script>

<svelte:window onkeydown={onkey} />

<header class="flex items-center justify-between">
  <button class="btn" onclick={onexit}>Tillbaka</button>
  <h1 class="text-lg font-bold">{deck.title}</h1>
  <span class="text-sm text-ink-soft" aria-live="polite">{done} / {total}</span>
</header>

{#if current}
  <button class="flip" onclick={() => (flipped = !flipped)} aria-label={flipped ? 'Visa fråga' : 'Visa svar'}>
    <div class="flip-inner index-card-wrap" class:is-flipped={flipped}>
      <div class="face index-card"><p class="text-center text-3xl leading-snug">{current.card.q}</p></div>
      <div class="face back index-card"><p class="text-center text-3xl leading-snug">{current.card.a}</p></div>
    </div>
  </button>

  {#if flipped}
    <div class="grid grid-cols-2 gap-3">
      <button class="btn" onclick={() => answer(false)}>Igen (1)</button>
      <button class="btn btn-solid" onclick={() => answer(true)}>Fattar (2)</button>
    </div>
  {:else}
    <p class="text-center text-sm text-ink-soft">Tryck på kortet eller tryck på mellanslag för att vända.</p>
  {/if}
{:else}
  <section class="index-card px-5 pb-6 pt-14 text-center">
    <h2 class="text-2xl font-bold">{total ? 'Sessionen avslutad' : 'Inget som ska göras just nu'}</h2>
    <p class="mt-2 text-ink-soft">
      {total ? `Du recenserade ${total} kort.` : 'Kom tillbaka senare, eller gå igenom hela kortleken igen.'}
    </p>
    <div class="mt-5 flex justify-center gap-3 font-sans">
      <button class="btn" onclick={() => start(true)}>Gå igenom alla kort</button>
      <button class="btn btn-solid" onclick={onexit}>Tillbaka</button>
    </div>
  </section>
{/if}
