/* Reelnest frontend - talks to the Express API; Supabase JS is used only for sign-in/up. */
const $ = (s) => document.querySelector(s);
const state = { movies: [], list: new Set(), genre: 'All', q: '', session: null, current: null, signup: false };
let sb;

const api = async (path, opts = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (state.session) headers.Authorization = `Bearer ${state.session.access_token}`;
  const res = await fetch(`/api${path}`, { ...opts, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Request failed.');
  return body;
};

const toast = (msg) => {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), 2200);
};
const bg = (m) => m.poster_url ? `url(${m.poster_url})` : `linear-gradient(155deg, ${m.color_a}, ${m.color_b})`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Rendering ---------- */
function card(m) {
  return `<div class="card" tabindex="0" role="button" data-id="${m.id}" aria-label="${esc(m.title)}" style="background-image:${bg(m)}">
    <span class="r">${m.rating}</span><span class="t">${esc(m.title)}</span></div>`;
}
const row = (title, items) => items.length
  ? `<section class="row"><h2>${esc(title)}</h2><div class="track">${items.map(card).join('')}</div></section>` : '';

function render() {
  const filtered = state.movies.filter((m) =>
    (state.genre === 'All' || m.genre === state.genre) && m.title.toLowerCase().includes(state.q.toLowerCase()));
  const searching = state.q || state.genre !== 'All';
  const feat = state.movies.find((m) => m.featured) || state.movies[0];

  $('#hero').hidden = !!searching || !feat;
  if (feat && !searching) {
    $('#hero').style.background = `radial-gradient(ellipse at 75% 30%, ${feat.color_a}, transparent 60%), ${feat.color_b}`;
    $('#hero').innerHTML = `<div class="hero-copy">
      <p class="meta">${feat.release_year} &middot; ${feat.genre} &middot; ${feat.maturity} &middot; ${feat.duration_min} min</p>
      <h1>${esc(feat.title)}</h1><p>${esc(feat.description)}</p>
      <div class="actions"><button class="btn primary" data-play="${feat.id}">Play</button>
      <button class="btn ghost" data-id="${feat.id}">More info</button></div></div>`;
  }

  let html = '';
  if (searching) {
    html = filtered.length
      ? `<div class="search-results">${row(state.q ? `Results for "${state.q}"` : state.genre, filtered)}</div>`
      : `<p class="empty search-results">No titles match. Try another search or genre.</p>`;
  } else {
    if (state.session) {
      const mine = state.movies.filter((m) => state.list.has(m.id));
      html += mine.length ? row('My List', mine) : '';
    }
    html += row('Top rated', [...state.movies].slice(0, 10));
    html += row('New releases', [...state.movies].sort((a, b) => b.release_year - a.release_year).slice(0, 10));
    [...new Set(state.movies.map((m) => m.genre))].forEach((g) => {
      html += row(g, state.movies.filter((m) => m.genre === g));
    });
  }
  $('#rows').innerHTML = html;
}

function renderGenres() {
  const genres = ['All', ...new Set(state.movies.map((m) => m.genre))];
  $('#genreNav').innerHTML = genres.map((g) => `<button class="${g === state.genre ? 'on' : ''}" data-genre="${g}">${g}</button>`).join('');
}

/* ---------- Movie modal ---------- */
function openMovie(id, autoplay = false) {
  const m = state.movies.find((x) => x.id === Number(id)); if (!m) return;
  state.current = m;
  const l = $('#ytLink'); if (l) l.style.display = 'none';
  $('#player').innerHTML = '';
  $('#player').style.backgroundImage = bg(m);
  $('#player').innerHTML = `<span class="ptitle">${esc(m.title)}</span>`;
  $('#mTitle').textContent = m.title;
  $('#mMeta').textContent = `${m.release_year} \u00b7 ${m.genre} \u00b7 ${m.maturity} \u00b7 ${m.duration_min} min \u00b7 Rated ${m.rating}`;
  $('#mDesc').textContent = m.description;
  syncListBtn();
  $('#movieModal').hidden = false;
  if (autoplay) play();
}
function showWatchLink(url) {
  let a = $('#ytLink');
  if (!a) {
    a = document.createElement('a');
    a.id = 'ytLink';
    a.className = 'btn ghost';
    a.target = '_blank';
    a.rel = 'noopener';
    a.style.textDecoration = 'none';
    a.textContent = 'Watch trailer';
    document.querySelector('#movieModal .actions').appendChild(a);
  }
  a.href = url || '#';
  a.style.display = url ? 'inline-block' : 'none';
}
function play() {
  const m = state.current; if (!m) return;
  const p = $('#player');
  const url = m.video_url;
  if (!url) { p.innerHTML = '<span class="ptitle">No trailer added for this title yet.</span>'; showWatchLink(''); return; }
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
    p.innerHTML = `<video src="${esc(url)}" controls autoplay playsinline></video>`;
  } else {
    p.innerHTML = '<span class="ptitle">Trailer opened in a new tab.</span>';
    window.open(url, '_blank', 'noopener');
  }
  showWatchLink(url);
}
const syncListBtn = () => {
  $('#mList').textContent = state.list.has(state.current?.id) ? 'Remove from My List' : 'Add to My List';
};
function closeModals() {
  document.querySelectorAll('.modal').forEach((m) => (m.hidden = true));
  $('#player').innerHTML = '';
}

async function toggleList() {
  if (!state.session) { toast('Sign in to build your list.'); return openAuth(); }
  const id = state.current.id;
  try {
    if (state.list.has(id)) { await api(`/watchlist/${id}`, { method: 'DELETE' }); state.list.delete(id); toast('Removed from My List.'); }
    else { await api('/watchlist', { method: 'POST', body: JSON.stringify({ movie_id: id }) }); state.list.add(id); toast('Added to My List.'); }
    syncListBtn(); render();
  } catch (e) { toast(e.message); }
}

/* ---------- Auth ---------- */
function openAuth() {
  $('#authError').textContent = '';
  $('#aTitle').textContent = state.signup ? 'Create account' : 'Sign in';
  $('#authSubmit').textContent = state.signup ? 'Create account' : 'Sign in';
  $('#authSwitch').textContent = state.signup ? 'Have an account? Sign in' : 'New here? Create an account';
  $('#authModal').hidden = false;
}
async function submitAuth() {
  const email = $('#email').value.trim(), password = $('#password').value;
  if (!email || password.length < 6) { $('#authError').textContent = 'Enter an email and a password of at least 6 characters.'; return; }
  const { data, error } = state.signup
    ? await sb.auth.signUp({ email, password })
    : await sb.auth.signInWithPassword({ email, password });
  if (error) { $('#authError').textContent = error.message; return; }
  if (state.signup && !data.session) { $('#authError').textContent = 'Account created. Check your email to confirm, then sign in.'; return; }
  closeModals(); toast('Welcome to Reelnest.');
}
async function onSession(session) {
  state.session = session;
  $('#authBtn').textContent = session ? 'Sign out' : 'Sign in';
  state.list = new Set();
  if (session) {
    try { (await api('/watchlist')).forEach((m) => state.list.add(m.id)); } catch (e) { toast(e.message); }
  }
  render();
}

/* ---------- Events ---------- */
document.addEventListener('click', (e) => {
  const play_ = e.target.closest('[data-play]'), cardEl = e.target.closest('[data-id]'), g = e.target.closest('[data-genre]');
  if (e.target.closest('[data-close]') || e.target.classList.contains('modal')) return closeModals();
  if (play_) return openMovie(play_.dataset.play, true);
  if (g) { state.genre = g.dataset.genre; renderGenres(); return render(); }
  if (cardEl) openMovie(cardEl.dataset.id);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModals();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('card')) { e.preventDefault(); openMovie(e.target.dataset.id); }
});
window.addEventListener('scroll', () => $('#nav').classList.toggle('solid', scrollY > 30));
$('#search').addEventListener('input', (e) => { state.q = e.target.value; render(); });
$('#mPlay').addEventListener('click', play);
$('#mList').addEventListener('click', toggleList);
$('#authSubmit').addEventListener('click', submitAuth);
$('#authSwitch').addEventListener('click', () => { state.signup = !state.signup; openAuth(); });
$('#authBtn').addEventListener('click', async () => {
  if (state.session) { await sb.auth.signOut(); toast('Signed out.'); } else openAuth();
});

/* ---------- Boot ---------- */
(async function init() {
  try {
    const cfg = await api('/config');
    sb = supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    state.movies = await api('/movies');
    renderGenres(); render();
    const { data } = await sb.auth.getSession();
    await onSession(data.session);
    sb.auth.onAuthStateChange((_evt, session) => onSession(session));
  } catch (e) {
    $('#rows').innerHTML = `<p class="empty" style="padding-top:120px">Could not load titles: ${esc(e.message)}. Check that the backend is running and the database is set up.</p>`;
  }
})();
