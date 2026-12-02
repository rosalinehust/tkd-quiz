<script>
  import { topScores } from './supabase.js';

  let { deck, onexit } = $props();

  let rows = $state([]);
  let status = $state('loading'); // loading | ready | error
  let error = $state('');

  async function load() {
    status = 'loading';
    try {
      rows = await topScores(deck.id);
      status = 'ready';
    } catch (e) {
      error = e.message;
      status = 'error';
    }
  }
  load();

  const seconds = (ms) => (ms / 1000).toFixed(1) + 's';
</script>

<header class="flex items-center justify-between">
  <button class="btn" onclick={onexit}>Tillbaka</button>
  <h1 class="text-lg font-bold">Topplista</h1>
  <span class="text-sm text-ink-soft">{deck.title}</span>
</header>

<section class="index-card px-5 pb-6 pt-14">
  {#if status === 'loading'}
    <p class="text-ink-soft">Laddar poäng…</p>
  {:else if status === 'error'}
    <p class="text-ink-soft">Kunde inte läsa in poäng: {error}</p>
    <button class="btn mt-3 font-sans" onclick={load}>Försök igen</button>
  {:else if rows.length === 0}
    <p class="text-ink-soft">Inga poäng än. Spela en rankad utmaning för att bli den första.</p>
  {:else}
    <div class="overflow-x-auto">
      <table class="w-full text-left">
        <thead>
          <tr class="text-sm text-ink-soft">
            <th class="py-1 pr-3">Rang</th><th class="pr-3">Spelare</th><th class="pr-3">Poäng</th><th class="pr-3">Rätt</th><th>Tid</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as r, i}
            <tr class="h-8">
              <td class="pr-3">{i + 1}</td>
              <td class="pr-3 font-semibold">{r.player_name}</td>
              <td class="pr-3">{r.score}</td>
              <td class="pr-3">{r.correct}/{r.total}</td>
              <td>{seconds(r.duration_ms)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</section>
