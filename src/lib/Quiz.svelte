<script>
  import { shuffle, record } from './progress.js';
  import { startChallenge, submitScore } from './supabase.js';

  let { deck, ranked = false, onexit, onboard } = $props();

  const ROUND = 10;
  const NAME_KEY = 'tkd-quiz:name';

  let phase = $state('loading'); // loading | playing | done | error
  let questions = $state([]);
  let idx = $state(0);
  let picked = $state(null);
  let correct = $state(0);
  let error = $state('');
  let sessionId = null;

  let name = $state(localStorage.getItem(NAME_KEY) ?? '');
  let submit = $state({ status: 'idle', score: 0, error: '' }); // idle | sending | sent | error

  function build() {
    return shuffle(deck.cards.map((card, i) => ({ card, i })))
      .slice(0, ROUND)
      .map(({ card, i }) => {
        // In the combined deck, draw wrong options only from the card's own source deck.
        const pool = [...new Set(
          deck.cards.filter((c) => c.deckId === card.deckId).map((c) => c.a)
        )];
        const choices = card.choices
          ? [...new Set([...card.choices, card.a])]
          : shuffle(pool.filter((a) => a !== card.a)).slice(0, 3).concat(card.a);
        return { card, i, choices: shuffle(choices) };
      });
  }

  async function begin() {
    phase = 'loading';
    try {
      if (ranked) sessionId = await startChallenge(deck.id); // server starts the clock
      questions = build();
      idx = 0; correct = 0; picked = null;
      submit = { status: 'idle', score: 0, error: '' };
      phase = 'playing';
    } catch (e) {
      error = e.message;
      phase = 'error';
    }
  }
  begin();

  function choose(choice) {
    if (picked !== null) return;
    picked = choice;
    const q = questions[idx];
    const ok = choice === q.card.a;
    if (ok) correct += 1;
    record(deck.id, q.card, q.i, ok);
  }

  function next() {
    if (idx + 1 < questions.length) { idx += 1; picked = null; }
    else phase = 'done';
  }

  async function send() {
    submit = { status: 'sending', score: 0, error: '' };
    try {
      const trimmed = name.trim();
      localStorage.setItem(NAME_KEY, trimmed);
      const score = await submitScore({ sessionId, name: trimmed, correct, total: questions.length });
      submit = { status: 'sent', score, error: '' };
    } catch (e) {
      submit = { status: 'error', score: 0, error: e.message };
    }
  }
</script>

<header class="flex items-center justify-between">
  <button class="btn" onclick={onexit}>Tillbaka</button>
  <h1 class="text-lg font-bold">{ranked ? 'Rankad utmaning' : 'Övningsquiz'}</h1>
  <span class="text-sm text-ink-soft">{deck.title}</span>
</header>

{#if phase === 'loading'}
  <p class="text-ink-soft">Getting ready…</p>

{:else if phase === 'error'}
  <section class="index-card px-5 pb-6 pt-14">
    <h2 class="text-xl font-bold">Kunde inte starta utmaningen</h2>
    <p class="mt-2 text-ink-soft">{error}. Kontrollera din anslutning, eller prova ett övningsquiz istället.</p>
    <button class="btn btn-solid mt-4 font-sans" onclick={begin}>Försök igen</button>
  </section>

{:else if phase === 'playing'}
  {@const q = questions[idx]}
  <p class="text-sm text-ink-soft" aria-live="polite">Fråga {idx + 1} av {questions.length}</p>
  <section class="index-card px-5 pb-6 pt-14">
    <p class="text-2xl leading-snug">{q.card.q}</p>
  </section>

  <ul class="flex flex-col gap-3">
    {#each q.choices as choice}
      {@const isAnswer = choice === q.card.a}
      <li>
        <button
          class="btn w-full text-left"
          class:!border-right={picked !== null && isAnswer}
          class:!bg-right={picked !== null && isAnswer}
          class:!text-card={picked !== null && isAnswer}
          class:!border-margin={picked === choice && !isAnswer}
          class:!text-margin={picked === choice && !isAnswer}
          disabled={picked !== null && picked !== choice && !isAnswer}
          onclick={() => choose(choice)}
        >
          {choice}
        </button>
      </li>
    {/each}
  </ul>

  {#if picked !== null}
    <p class="font-semibold" aria-live="polite">
      {picked === q.card.a ? 'Rätt.' : `Fel, svaret är '${q.card.a}'.`}
    </p>
    <button class="btn btn-solid" onclick={next}>{idx + 1 < questions.length ? 'Nästa fråga' : 'Se resultat'}</button>
  {/if}

{:else}
  <section class="index-card px-5 pb-6 pt-14">
    <h2 class="text-3xl font-bold">{correct} / {questions.length} rätt</h2>

    {#if ranked}
      {#if submit.status === 'sent'}
        <p class="mt-3 text-lg">Poäng inskickad: <strong>{submit.score}</strong></p>
        <button class="btn btn-solid mt-4 font-sans" onclick={onboard}>Visa topplistan</button>
      {:else}
        <label class="mt-4 block font-sans text-sm font-semibold" for="name">Ditt namn på topplistan</label>
        <input
          id="name"
          class="mt-1 w-full rounded-lg border-2 border-ink bg-card px-3 py-2 font-sans"
          bind:value={name}
          maxlength="20"
          autocomplete="nickname"
        />
        <p class="mt-1 font-sans text-xs text-ink-soft">2–20 letters, numbers, spaces, . _ -</p>
        {#if submit.status === 'error'}
          <p class="mt-2 font-sans text-sm font-semibold text-margin" role="alert">Kunde inte skicka: {submit.error}</p>
        {/if}
        <button class="btn btn-solid mt-4 font-sans" disabled={submit.status === 'sending' || name.trim().length < 2} onclick={send}>
          {submit.status === 'sending' ? 'Skickar in…' : 'Skicka in poäng'}
        </button>
      {/if}
    {/if}

    <div class="mt-4 flex gap-3 font-sans">
      <button class="btn" onclick={begin}>Spela igen</button>
      <button class="btn" onclick={onexit}>Tillbaka</button>
    </div>
  </section>
{/if}
