require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const { SUPABASE_URL, SUPABASE_ANON_KEY, PORT = 3000 } = process.env;
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json());

// Anonymous client for public reads; per-request client acts as the signed-in user so RLS applies
const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const asUser = (token) =>
  createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } } });

async function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Sign in to continue.' });
  const { data, error } = await anon.auth.getUser(token);
  if (error || !data.user) return res.status(401).json({ error: 'Your session has expired. Sign in again.' });
  req.user = data.user;
  req.db = asUser(token);
  next();
}

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => res.status(500).json({ error: e.message || 'Something went wrong.' }));

app.get('/api/config', (_req, res) => res.json({ supabaseUrl: SUPABASE_URL, supabaseAnonKey: SUPABASE_ANON_KEY }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.get('/api/movies', wrap(async (req, res) => {
  let query = anon.from('movies').select('*').order('rating', { ascending: false });
  if (req.query.genre) query = query.eq('genre', req.query.genre);
  if (req.query.q) query = query.ilike('title', `%${req.query.q}%`);
  const { data, error } = await query;
  if (error) throw error;
  res.json(data);
}));

app.get('/api/movies/:id', wrap(async (req, res) => {
  const { data, error } = await anon.from('movies').select('*').eq('id', req.params.id).single();
  if (error) return res.status(404).json({ error: 'Title not found.' });
  res.json(data);
}));

app.get('/api/watchlist', requireAuth, wrap(async (req, res) => {
  const { data, error } = await req.db.from('watchlist').select('movie_id, movies(*)').order('added_at', { ascending: false });
  if (error) throw error;
  res.json(data.map((r) => r.movies));
}));

app.post('/api/watchlist', requireAuth, wrap(async (req, res) => {
  const { movie_id } = req.body;
  if (!movie_id) return res.status(400).json({ error: 'movie_id is required.' });
  const { error } = await req.db.from('watchlist').upsert({ user_id: req.user.id, movie_id });
  if (error) throw error;
  res.status(201).json({ added: movie_id });
}));

app.delete('/api/watchlist/:movie_id', requireAuth, wrap(async (req, res) => {
  const { error } = await req.db.from('watchlist').delete().eq('movie_id', req.params.movie_id);
  if (error) throw error;
  res.json({ removed: Number(req.params.movie_id) });
}));

app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.listen(PORT, () => console.log(`Reelnest running at http://localhost:${PORT}`));
