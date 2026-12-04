<script>
  import { shuffle } from './progress.js';

  // One multiple-choice question. Handles a single right answer (tap to answer) and
  // "select all that apply" (toggle options, then press Check answer). Marking is all or
  // nothing: you must pick every correct option and no wrong one.
  // The parent re-creates this component for each question (via {#key}).
  let { card, choices, nextLabel = 'Next', onnext } = $props();

  const correct = card.correct ?? [card.a];
  const multi = correct.length > 1;
  const shown = shuffle(choices);

  let selected = $state([]);
  let checked = $state(false);

  const ok = $derived(
    selected.length === correct.length && correct.every((c) => selected.includes(c))
  );

  function pick(choice) {
    if (checked) return;
    if (multi) {
      selected = selected.includes(choice) ? selected.filter((c) => c !== choice) : [...selected, choice];
    } else {
      selected = [choice];
      checked = true;
    }
  }
</script>

{#if multi}
  <p class="font-sans text-sm font-semibold text-ink-soft">Select all that apply.</p>
{/if}

<ul class="flex flex-col gap-3">
  {#each shown as choice}
    {@const isCorrect = correct.includes(choice)}
    {@const isSel = selected.includes(choice)}
    <li>
      <button
        class="btn flex w-full items-center gap-3 text-left"
        class:btn-solid={!checked && isSel}
        class:!border-right={checked && isCorrect}
        class:!bg-right={checked && isCorrect && isSel}
        class:!text-card={checked && isCorrect && isSel}
        class:!border-margin={checked && isSel && !isCorrect}
        class:!text-margin={checked && isSel && !isCorrect}
        aria-pressed={multi ? isSel : undefined}
        disabled={checked && !isCorrect && !isSel}
        onclick={() => pick(choice)}
      >
        <span>{choice}</span>
        {#if checked}
          <!-- Text cue as well as colour, so the result doesn't depend on colour vision. -->
          <span class="ml-auto text-sm font-semibold">
            {#if isCorrect && isSel}✓ correct{:else if isCorrect}{multi ? 'missed' : '✓ the answer'}{:else if isSel}✗ not correct{/if}
          </span>
        {/if}
      </button>
    </li>
  {/each}
</ul>

{#if checked}
  <p class="font-semibold" aria-live="polite">
    {#if ok}Rätt.{:else if multi}Fel. De rätta svaren är {correct.join(', ')}.{:else}Fel. Rätt svar är {correct[0]}.{/if}
  </p>
  {#if card.explanation}<p class="text-ink-soft">{card.explanation}</p>{/if}
  <button class="btn btn-solid" onclick={() => onnext(ok)}>{nextLabel}</button>
{:else if multi}
  <button class="btn btn-solid" disabled={!selected.length} onclick={() => (checked = true)}>Kontrollera svar</button>
{/if}
