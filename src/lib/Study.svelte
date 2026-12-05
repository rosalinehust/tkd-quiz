<script>
  import { dueCards, record, shuffle } from './progress.js';
  import { isLongCard, isMcCard } from './decks.js';
  import Choices from './Choices.svelte';

  let { deck, onexit } = $props();

  let queue = $state([]);
  let flipped = $state(false);
  let done = $state(0);
  let total = $state(0);
  let typed = $state(''); // long cards: the learner's own attempt
  let checked = $state([]); // long cards: key points they say they covered
  let turn = $state(0); // changes every card, so a re-queued card still resets its widgets
  
  const current = $derived(queue[0]);
  const long = $derived(current ? isLongCard(current.card) : false);
  const mc = $derived(current ? isMcCard(current.card) : false);

  const FLIP_MS = 450;
  let busy = false;

  function resetCard() {
    flipped = false;
    typed = '';
    checked = [];
    turn += 1;
  }

  function start(all = false) {
    const pool = all ? shuffle(deck.cards.map((card, i) => ({ card, i }))) : dueCards(deck);
    queue = pool.slice(0, 20);
    total = queue.length;
    done = 0;
    resetCard();
  }
  start();


  // result: true (got it), false (again), 'partial' (long cards only)
  function answer(result) {
    if (busy) return;
    const item = queue[0];
    record(deck.id, item.card, item.i, result);

    const swap = () => {
      // A miss goes to the back of this session's queue.
      queue = result === false ? [...queue.slice(1), item] : queue.slice(1);
      if (result !== false) { done +=1; }
      resetCard();
      busy = false;
    }

    // Turn a flipped card face-down first, then swap in the next one
    const reduceMotion = window.matchMedia?.('(preferse-reduced-motion: reduce)').matches;
    if (flipped && !long && !mc && !reduceMotion) {
      busy = true;
      flipped = false;
      setTimeout(swap, FLIP_MS);
    } else {
      swap();
    }
  } 

  function onkey(e) {
    if (!current || busy) return;
    // Never hijack keys while the learner is typing an answer.
    if (e.target instanceof Element && e.target.closest('textarea, input')) return;
    const onButton = e.target instanceof Element && e.target.closest('button');
    if (e.code === 'Space' && !onButton && !long && !mc) { e.preventDefault(); flipped = !flipped; }
    else if (flipped && e.key === '1') answer(false);
    else if (flipped && e.key === '2') answer(long ? 'partial' : true);
    else if (flipped && long && e.key === '3') answer(true);
  }

  function onTypedKey(e) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); flipped = true; }
  }
</script>

<svelte:window onkeydown={onkey} />

<header class="flex items-center justify-between">
  <button class="btn" onclick={onexit}>Tillbaka</button>
  <h1 class="text-lg font-bold">{deck.title}</h1>
  <span class="text-sm text-ink-soft" aria-live="polite">{done} / {total}</span>
</header>

{#if current && long}
  <!-- Long-answer card: no 3D flip (the answer can be any length), so the page just grows. -->
  <section class="index-card px-5 pb-6 pt-14">
    <p class="whitespace-pre-line text-2xl leading-snug">{current.card.q}</p>
  </section>

  {#if !flipped}
    <div class="flex flex-col gap-2 font-sans">
      <label class="text-sm font-semibold" for="typed">Skriv ditt svar från minnet (frivillig)</label>
      <textarea
        id="typed"
        class="w-full rounded-lg border-2 border-ink bg-card px-3 py-2"
        rows="6"
        bind:value={typed}
        onkeydown={onTypedKey}
      ></textarea>
      <button class="btn btn-solid" onclick={() => (flipped = true)}>Visa svar</button>
      <p class="text-center text-xs text-ink-soft">Ctrl+Enter visar också svaret.</p>
    </div>
  {:else}
    {#if typed.trim()}
      <section class="rounded-lg border-2 border-rule bg-card px-4 py-3 font-sans">
        <h2 class="text-sm font-semibold text-ink-soft">Ditt svar</h2>
        <p class="mt-1 whitespace-pre-line">{typed}</p>
      </section>
    {/if}

    <section class="index-card px-5 pb-6 pt-14">
      <h2 class="sr-only">Model answer</h2>
      <p class="whitespace-pre-line text-lg leading-8">{current.card.a}</p>
      {#if current.card.points?.length}
        <h3 class="mt-4 font-sans text-sm font-semibold">Täckte du dessa?</h3>
        <ul class="mt-1 flex flex-col gap-1 font-sans">
          {#each current.card.points as point, n}
            <li>
              <label class="flex items-start gap-2">
                <input type="checkbox" class="mt-1" bind:group={checked} value={n} />
                <span>{point}</span>
              </label>
            </li>
          {/each}
        </ul>
      {/if}
    </section>

    <div class="grid grid-cols-3 gap-3">
      <button class="btn" onclick={() => answer(false)}>Igen (1)</button>
      <button class="btn" onclick={() => answer('partial')}>Delvis (2)</button>
      <button class="btn btn-solid" onclick={() => answer(true)}>Allt rätt (3)</button>
    </div>
  {/if}

{:else if current && mc}
  <!-- Multiple-choice card: tap an option, see the result, then continue. -->
  <section class="index-card px-5 pb-6 pt-14">
    <p class="text-2xl leading-snug">{current.card.q}</p>
  </section>

  {#key turn}
    <Choices card={current.card} choices={current.card.choices} onnext={answer} />
  {/key}

{:else if current}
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
