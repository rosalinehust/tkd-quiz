import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY; // public by design; RLS + functions protect the data

export const leaderboardEnabled = Boolean(url && key);
const sb = leaderboardEnabled ? createClient(url, key) : null;

export async function startChallenge(deckId) {
  const { data, error } = await sb.rpc('start_challenge', { p_deck: deckId });
  if (error) throw new Error(error.message);
  return data; // session id (uuid)
}

export async function submitScore({ sessionId, name, correct, total }) {
  const { data, error } = await sb.rpc('submit_score', {
    p_session: sessionId, p_name: name, p_correct: correct, p_total: total
  });
  if (error) throw new Error(error.message);
  return data; // final score computed by the server
}

export async function topScores(deckId) {
  const { data, error } = await sb
    .from('scores')
    .select('player_name, score, correct, total, duration_ms')
    .eq('deck_id', deckId)
    .order('score', { ascending: false })
    .limit(20);
  if (error) throw new Error(error.message);
  return data;
}
