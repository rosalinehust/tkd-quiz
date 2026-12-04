<script>
  import { deckList, hasQuiz, categories, filterDeck } from './lib/decks.js';
  import { deckStats } from './lib/progress.js';
  import { leaderboardEnabled } from './lib/supabase.js';
  import Study from './lib/Study.svelte';
  import Quiz from './lib/Quiz.svelte';
  import Leaderboard from './lib/Leaderboard.svelte';

  let view = $state({ name: 'home' });
  const home = () => (view = { name: 'home' });
  let category = $state(''); // '' = all categories
  // Decks narrowed to the chosen category; decks with no matching cards are hidden.
  const shownDecks = $derived(
    deckList.map((d) => filterDeck(d, category)).filter((d) => d.cards.length)
  );
  const deckOf = (id) => shownDecks.find((d) => d.id === id);
  let selDeck = $state(''); // all decks
  const selectedDeck = $derived(
    shownDecks.find((d) => d.id === selDeck) ?? shownDecks[0]
  );
</script>

<main class="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-4 py-8">
  {#if view.name === 'home'}
    <header class="panel">
      <h1 class="text-3xl font-bold tracking-tight">TKD quiz</h1>
      <p class="mt-1 text-ink-soft">Välj kup. Kort du missar kommer tillbaka tidigare.</p>
    </header>

    <div class="panel flex flex-row flex-wrap gap-4 font-sans">
      {#if shownDecks.length}
          <label class="flex items-center gap-2 text-sm font-semibold">
            Kortlek
            <select class="rounded-lg border-2 border-ink bg-card px-3 py-2 font-normal" 
              value={selectedDeck?.id}
              onchange={(e) => (selDeck = e.currentTarget.value)}
            >
              {#each shownDecks as d (d.id)}<option value={d.id}>{d.title}</option>{/each}
            </select>
          </label>
      {/if}

      {#if categories.length}
          <label class="flex items-center gap-2 text-sm font-semibold">
            Kategori
            <select class="rounded-lg border-2 border-ink bg-card px-3 py-2 font-normal" bind:value={category}>
              <option value="">Alla kategorier</option>
              {#each categories as c}<option value={c}>{c}</option>{/each}
            </select>
          </label>
          {#if category && leaderboardEnabled}
            <p class="text-xs text-ink-soft">Rankade utmaningar döljs när en kategori är vald, så att poängen förblir jämförbara.</p>
          {/if}
      {/if}
    </div>


    <ul class="flex flex-col gap-4">
       {#if selectedDeck}
        {@const s = deckStats(selectedDeck)}
        <li class="index-card px-5 pb-5 pt-14">
          <h2 class="text-xl font-bold">{selectedDeck.title}</h2>
          {#if selectedDeck.description}<p class="text-ink-soft">{selectedDeck.description}</p>{/if}
          <p class="mt-2 text-sm text-ink-soft">
            {s.total} kort, {s.due} att göra, {s.mastered} bemästrade
          </p>
          <div class="mt-4 flex flex-wrap gap-2 font-sans">
            <button class="btn btn-solid" onclick={() => (view = { name: 'study', id: selectedDeck.id })}>Plugga</button>
            {#if hasQuiz(selectedDeck)}
              <button class="btn" onclick={() => (view = { name: 'quiz', id: selectedDeck.id, ranked: false })}>Övningsquiz</button>
            {/if}
            {#if leaderboardEnabled && !category && hasQuiz(selectedDeck)}
              <button class="btn" onclick={() => (view = { name: 'quiz', id: selectedDeck.id, ranked: true })}>Rankad utmaning</button>
              <button class="btn" onclick={() => (view = { name: 'board', id: selectedDeck.id })}>Topplista</button>
            {/if}
          </div>
        </li>
        {/if}
    </ul>
  {:else}
    {#key view.name + view.id + view.ranked}
      {#if view.name === 'study'}
        <Study deck={deckOf(view.id)} onexit={home} />
      {:else if view.name === 'quiz'}
        <Quiz
          deck={deckOf(view.id)}
          ranked={view.ranked}
          onexit={home}
          onboard={() => (view = { name: 'board', id: view.id })}
        />
      {:else if view.name === 'board'}
        <Leaderboard deck={deckOf(view.id)} onexit={home} />
      {/if}
    {/key}
  {/if}
</main>
