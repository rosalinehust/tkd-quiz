# TKD quiz

Flashcards, quizzes and an optional leaderboard. Static site on GitHub Pages; Supabase only for the leaderboard.

- **Study mode**: flip cards with Leitner spaced repetition (progress stays in the browser)
- **Practice quiz**: 10 multiple-choice questions; distractors are generated from the deck
- **Ranked challenge + leaderboard**: appears only when Supabase is configured
- **PWA**: installable and works offline

## Run locally

```bash
npm install
npm run dev
```

## Add a deck

Drop a JSON file in `decks/`. `choices` is optional (without it, wrong options are drawn from other cards' answers).

```json
{
  "id": "my-deck",
  "title": "My deck",
  "description": "Optional",
  "cards": [
    { "q": "Question", "a": "Answer" },
    { "q": "Question 2", "a": "Answer 2", "choices": ["Wrong", "Answer 2", "Wrong", "Wrong"] }
  ]
}
```

Keep `id` stable once people have played: progress and scores are keyed by it.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repo with a `main` branch.
2. Repo **Settings > Pages > Source: GitHub Actions**.
3. Push to `main`. The workflow in `.github/workflows/deploy.yml` builds and publishes to `https://<user>.github.io/<repo>/`.

## Enable the leaderboard (Supabase)

1. Create a Supabase project.
2. **SQL Editor**: paste and run `supabase/schema.sql`.
3. **Project Settings > API**: copy the Project URL and the `anon` public key.
4. GitHub repo **Settings > Secrets and variables > Actions**: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Re-run the deploy workflow. For local dev, copy `.env.example` to `.env`.

The anon key is meant to be public. Safety comes from Row Level Security: browsers can read scores but cannot insert them directly; only the `start_challenge` / `submit_score` functions can write.

## Anti-cheat: what it does and doesn't do

The server measures elapsed time itself, issues one-time sessions, enforces name rules, and rejects impossible results (too fast, more correct than total). It cannot verify that `correct` is honest, because the answers live in the client. That is fine for a casual board. To harden it later, store answer keys in a table and have `submit_score` receive the player's answers instead of a count.

Also consider: Supabase free projects can pause after a period of inactivity, and the `sessions` table can be spammed by bots (add a periodic cleanup of old rows, or rate limiting via an Edge Function).
