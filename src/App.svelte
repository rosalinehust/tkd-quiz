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
</script>

<main class="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-4 py-8">
  {#if view.name === 'home'}
    <header>
      <h1 class="text-3xl font-bold tracking-tight">TKD quiz</h1>
      <p class="mt-1 text-ink-soft">Välj kup. Kort du missar kommer tillbaka tidigare.</p>
    </header>

    {#if categories.length}
      <div class="flex flex-col gap-1 font-sans">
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
      </div>
    {/if}

    <ul class="flex flex-col gap-4">
      {#each deckList as deck (deck.id)}
        {@const s = deckStats(deck)}
        <li class="index-card px-5 pb-5 pt-14">
          <h2 class="text-xl font-bold">{deck.title}</h2>
          {#if deck.description}<p class="text-ink-soft">{deck.description}</p>{/if}
          <p class="mt-2 text-sm text-ink-soft">
            {s.total} kort, {s.due} att göra, {s.mastered} bemästrade
          </p>
          <div class="mt-4 flex flex-wrap gap-2 font-sans">
            <button class="btn btn-solid" onclick={() => (view = { name: 'study', id: deck.id })}>Plugga</button>
            {#if hasQuiz(deck)}
              <button class="btn" onclick={() => (view = { name: 'quiz', id: deck.id, ranked: false })}>Övningsquiz</button>
            {/if}
            {#if leaderboardEnabled && !category && hasQuiz(deck)}
              <button class="btn" onclick={() => (view = { name: 'quiz', id: deck.id, ranked: true })}>Rankad utmaning</button>
              <button class="btn" onclick={() => (view = { name: 'board', id: deck.id })}>Topplista</button>
            {/if}
          </div>
        </li>
      {:else}
        <li class="text-ink-soft">Inga kortlekar än.</li>
      {/each}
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
