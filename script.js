const API = 'https://api.jikan.moe/v4';

/* ─── UTILS ──────────────────────────────────────────────────────── */
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function showToast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function formatEpisodes(ep) {
  if (!ep) return 'Ongoing';
  return `EP ${ep}`;
}

function formatScore(score) {
  if (!score) return 'N/A';
  return `★ ${score.toFixed(1)}`;
}

function buildGenreLabel(genres) {
  if (!genres || !genres.length) return '';
  return genres.slice(0, 2).map(g => g.name).join(' / ');
}

/* ─── CARD BUILDER ───────────────────────────────────────────────── */
function createCard(anime) {
  const card = document.createElement('div');
  card.className = 'anime-card';
  card.innerHTML = `
    <div class="card-img-wrap">
      <img class="card-img" src="${anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || ''}" alt="${anime.title}" loading="lazy" />
      <div class="card-img-fade"></div>
      <span class="card-score">${formatScore(anime.score)}</span>
      <span class="card-ep">${formatEpisodes(anime.episodes)}</span>
    </div>
    <div class="card-info">
      <div class="card-title">${anime.title}</div>
      <div class="card-genre">${buildGenreLabel(anime.genres)}</div>
    </div>
  `;
  card.addEventListener('click', () => openModal(anime));
  return card;
}

function renderCards(containerId, animeList, useGrid = false) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (useGrid) {
    container.innerHTML = '';
    animeList.forEach(a => container.appendChild(createCard(a)));
  } else {
    const row = document.createElement('div');
    row.className = 'cards-row';
    animeList.forEach(a => row.appendChild(createCard(a)));
    container.innerHTML = '';
    container.appendChild(row);
  }
}

/* ─── HERO ───────────────────────────────────────────────────────── */
let heroAnimes = [];
let heroIndex = 0;
let heroTimer = null;

function setHero(anime) {
  const title    = document.getElementById('hero-title');
  const desc     = document.getElementById('hero-desc');
  const meta     = document.getElementById('hero-meta');
  const img      = document.getElementById('hero-img');
  const watch    = document.getElementById('hero-watch');
  const placeholder = document.getElementById('hero-placeholder');

  title.textContent = anime.title;
  desc.textContent  = anime.synopsis
    ? anime.synopsis.slice(0, 160) + (anime.synopsis.length > 160 ? '…' : '')
    : '';

  const score  = anime.score ? `★ ${anime.score.toFixed(1)}` : '';
  const eps    = anime.episodes ? `${anime.episodes} Episodes` : 'Ongoing';
  const genre  = buildGenreLabel(anime.genres);
  const year   = anime.aired?.prop?.from?.year || '';
  meta.textContent = [score, eps, genre, year].filter(Boolean).join('   •   ');

  const imgSrc = anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || '';
  if (imgSrc) {
    img.src = imgSrc;
    img.style.opacity = '0';
    img.onload = () => { img.style.opacity = '1'; };
    placeholder.style.display = 'none';
  } else {
    img.src = '';
    placeholder.style.display = 'flex';
  }

  watch.href = anime.url || '#';
}

function buildHeroDots(count) {
  const dotsEl = document.getElementById('hero-dots');
  dotsEl.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('button');
    dot.className = 'hero-dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', `Hero ${i + 1}`);
    dot.addEventListener('click', () => { clearInterval(heroTimer); goHero(i); startHeroTimer(); });
    dotsEl.appendChild(dot);
  }
}

function updateHeroDots(index) {
  document.querySelectorAll('.hero-dot').forEach((d, i) => {
    d.classList.toggle('active', i === index);
  });
}

function goHero(index) {
  heroIndex = (index + heroAnimes.length) % heroAnimes.length;
  setHero(heroAnimes[heroIndex]);
  updateHeroDots(heroIndex);
}

function startHeroTimer() {
  heroTimer = setInterval(() => goHero(heroIndex + 1), 6000);
}

/* ─── MODAL ──────────────────────────────────────────────────────── */
function openModal(anime) {
  document.getElementById('modal-img').src     = anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || '';
  document.getElementById('modal-title').textContent  = anime.title;
  document.getElementById('modal-status').textContent = anime.status || '';
  document.getElementById('modal-type').textContent   = anime.type || '';
  document.getElementById('modal-synopsis').textContent = anime.synopsis || 'No synopsis available.';
  document.getElementById('modal-link').href          = anime.url || '#';

  const score = anime.score ? `★ ${anime.score.toFixed(1)}` : '';
  const eps   = anime.episodes ? `${anime.episodes} eps` : 'Ongoing';
  const year  = anime.aired?.prop?.from?.year || '';
  const studios = (anime.studios || []).map(s => s.name).join(', ');
  document.getElementById('modal-meta').textContent =
    [score, eps, year, studios].filter(Boolean).join('  •  ');

  const genresEl = document.getElementById('modal-genres');
  genresEl.innerHTML = (anime.genres || [])
    .map(g => `<span class="genre-tag">${g.name}</span>`)
    .join('');

  document.getElementById('modal-overlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
  document.body.style.overflow = '';
}

document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ─── SEARCH ─────────────────────────────────────────────────────── */
let searchTimer = null;

const searchInput   = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  const q = searchInput.value.trim();
  if (q.length < 2) { searchResults.classList.add('hidden'); return; }
  searchTimer = setTimeout(() => runSearch(q), 400);
});

searchInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') { clearTimeout(searchTimer); runSearch(searchInput.value.trim()); }
});

document.addEventListener('click', e => {
  if (!e.target.closest('.search-wrapper')) searchResults.classList.add('hidden');
});

async function runSearch(q) {
  if (!q) return;
  searchResults.innerHTML = '<div class="search-empty">Searching…</div>';
  searchResults.classList.remove('hidden');

  try {
    const data = await fetchJSON(`${API}/anime?q=${encodeURIComponent(q)}&limit=8&sfw=true`);
    const list = data.data || [];
    if (!list.length) {
      searchResults.innerHTML = '<div class="search-empty">No results found.</div>';
      return;
    }
    searchResults.innerHTML = '';
    list.forEach(anime => {
      const item = document.createElement('div');
      item.className = 'search-item';
      item.innerHTML = `
        <img src="${anime.images?.jpg?.image_url || ''}" alt="${anime.title}" />
        <div class="search-item-info">
          <div class="search-item-title">${anime.title}</div>
          <div class="search-item-sub">${anime.type || ''} ${anime.aired?.prop?.from?.year || ''}</div>
        </div>
        <div class="search-item-score">${anime.score ? '★ ' + anime.score.toFixed(1) : ''}</div>
      `;
      item.addEventListener('click', () => {
        searchResults.classList.add('hidden');
        searchInput.value = '';
        openModal(anime);
      });
      searchResults.appendChild(item);
    });
  } catch {
    searchResults.innerHTML = '<div class="search-empty">Error fetching results.</div>';
  }
}

/* ─── GENRES ─────────────────────────────────────────────────────── */
document.querySelectorAll('.genre-btn').forEach(btn => {
  btn.addEventListener('click', async () => {
    const genreId   = btn.dataset.genreId;
    const genreName = btn.dataset.genre;

    document.querySelectorAll('.genre-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const genreSection = document.getElementById('genre-results');
    const genreTitle   = document.getElementById('genre-results-title');
    const genreCards   = document.getElementById('genre-cards');

    genreTitle.textContent = genreName;
    genreCards.innerHTML   = '<div class="skeleton-row" style="display:grid;grid-template-columns:repeat(6,1fr);gap:18px"><div class="card-skeleton" style="width:100%"></div><div class="card-skeleton" style="width:100%"></div><div class="card-skeleton" style="width:100%"></div><div class="card-skeleton" style="width:100%"></div><div class="card-skeleton" style="width:100%"></div><div class="card-skeleton" style="width:100%"></div></div>';
    genreSection.classList.remove('hidden');

    try {
      const data = await fetchJSON(`${API}/anime?genres=${genreId}&order_by=score&sort=desc&limit=12&sfw=true`);
      renderCards('genre-cards', data.data || [], true);
    } catch {
      genreCards.innerHTML = '<p style="color:var(--text-muted);padding:20px">Failed to load genre.</p>';
    }
  });
});

document.getElementById('close-genre').addEventListener('click', () => {
  document.getElementById('genre-results').classList.add('hidden');
  document.querySelectorAll('.genre-btn').forEach(b => b.classList.remove('active'));
});

/* ─── NEWSLETTER ─────────────────────────────────────────────────── */
document.getElementById('newsletter-form').addEventListener('submit', e => {
  e.preventDefault();
  showToast('✅ You\'re subscribed! Welcome to AniVerse.');
  e.target.reset();
});

/* ─── MY LIST ────────────────────────────────────────────────────── */
document.getElementById('hero-mylist').addEventListener('click', () => {
  showToast('Added to My List!');
});

/* ─── NAV ACTIVE ─────────────────────────────────────────────────── */
const sections = ['trending', 'seasonal', 'genres'];
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      const link = document.querySelector(`.nav-link[href="#${entry.target.id}"]`);
      if (link) link.classList.add('active');
    }
  });
}, { threshold: 0.4 });

sections.forEach(id => {
  const el = document.getElementById(id);
  if (el) observer.observe(el);
});

/* ─── INIT ───────────────────────────────────────────────────────── */
async function init() {
  try {
    const [topData, seasonalData] = await Promise.all([
      fetchJSON(`${API}/top/anime?filter=airing&limit=12&sfw=true`),
      delay(350).then(() => fetchJSON(`${API}/seasons/now?limit=12&sfw=true`)),
    ]);

    const topAnimes      = topData.data || [];
    const seasonalAnimes = seasonalData.data || [];

    /* Hero */
    heroAnimes = topAnimes.slice(0, 6);
    if (heroAnimes.length) {
      setHero(heroAnimes[0]);
      buildHeroDots(heroAnimes.length);
      startHeroTimer();
    }

    /* Trending cards */
    renderCards('trending-cards', topAnimes);

    /* New Releases cards */
    renderCards('new-releases-cards', seasonalAnimes);

  } catch (err) {
    console.error('Init error:', err);
    document.getElementById('hero-title').textContent = 'AniVerse';
    document.getElementById('hero-desc').textContent  = 'Your #1 anime listing destination.';
  }
}

init();
