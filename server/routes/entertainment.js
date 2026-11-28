const express = require('express');
const router = express.Router();

const TMDB_KEY = 'e7db3a3c0e678db81b80238ab2bf0afa';
const TMDB_BASE = 'https://api.themoviedb.org/3';
const OMDB_KEY = '20baf694';
const YT_KEY = 'AIzaSyAemxTq2LZLRnFc_rAuB57RSbfWixLtZgI';

/* ── TMDB Genre Map ── */
let genreMap = null;
async function getGenreMap() {
  if (genreMap) return genreMap;
  try {
    const resp = await fetch(`${TMDB_BASE}/genre/movie/list?api_key=${TMDB_KEY}&language=en-US`);
    if (!resp.ok) return {};
    const json = await resp.json();
    genreMap = {};
    (json.genres || []).forEach((g) => { genreMap[g.id] = g.name; });
    return genreMap;
  } catch { return {}; }
}

function mapMovie(m, gm) {
  return {
    id: `tmdb-${m.id}`,
    tmdbId: m.id,
    title: m.title,
    genres: (m.genre_ids || []).map((id) => gm[id] || '').filter(Boolean),
    genre: gm[m.genre_ids?.[0]] || '',
    rating: m.vote_average ? Number(m.vote_average.toFixed(1)) : 0,
    image: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : '',
    backdrop: m.backdrop_path ? `https://image.tmdb.org/t/p/w1280${m.backdrop_path}` : '',
    venue: 'Now Showing',
    date: m.release_date || '',
    desc: m.overview || '',
    voteCount: m.vote_count || 0,
  };
}

/* ── TMDB Now Playing + Popular (fallback) ── */
router.get('/tmdb/movies', async (req, res) => {
  try {
    const page = req.query.page || 1;
    let resp = await fetch(`${TMDB_BASE}/movie/now_playing?api_key=${TMDB_KEY}&language=en-US&page=${page}`);
    if (!resp.ok) throw new Error(`TMDB ${resp.status}`);
    let json = await resp.json();
    let results = json.results || [];

    /* if now_playing returns very few, mix in popular */
    if (results.length < 5) {
      const popResp = await fetch(`${TMDB_BASE}/movie/popular?api_key=${TMDB_KEY}&language=en-US&page=${page}`);
      if (popResp.ok) {
        const popJson = await popResp.json();
        const existing = new Set(results.map((r) => r.id));
        const extras = (popJson.results || []).filter((r) => !existing.has(r.id));
        results = [...results, ...extras];
      }
    }

    const gm = await getGenreMap();
    const movies = results.slice(0, 20).map((m) => mapMovie(m, gm));
    res.json({ movies, totalPages: json.total_pages || 1, page: Number(page) });
  } catch (err) {
    res.json({ movies: fallbackMovies(), totalPages: 1, page: 1 });
  }
});

/* ── TMDB Search ── */
router.get('/tmdb/search', async (req, res) => {
  try {
    const q = encodeURIComponent(req.query.q || '');
    const page = req.query.page || 1;
    if (!q) return res.json({ movies: [], totalPages: 1, page: 1 });
    const resp = await fetch(`${TMDB_BASE}/search/movie?api_key=${TMDB_KEY}&language=en-US&query=${q}&page=${page}`);
    if (!resp.ok) throw new Error(`TMDB ${resp.status}`);
    const json = await resp.json();
    const gm = await getGenreMap();
    const movies = (json.results || []).slice(0, 20).map((m) => mapMovie(m, gm));
    res.json({ movies, totalPages: json.total_pages || 1, page: Number(page) });
  } catch (err) {
    res.status(500).json({ error: 'Search failed' });
  }
});

/* ── TMDB Movie Details (for trailer) ── */
router.get('/tmdb/movie/:tmdbId', async (req, res) => {
  try {
    const resp = await fetch(`${TMDB_BASE}/movie/${req.params.tmdbId}?api_key=${TMDB_KEY}&language=en-US&append_to_response=videos,credits`);
    if (!resp.ok) throw new Error(`TMDB ${resp.status}`);
    const json = await resp.json();
    const trailer = json.videos?.results?.find((v) => v.type === 'Trailer' && v.site === 'YouTube')
      || json.videos?.results?.find((v) => v.site === 'YouTube');
    res.json({
      tmdbId: json.id,
      title: json.title,
      overview: json.overview,
      rating: json.vote_average,
      runtime: json.runtime,
      genres: json.genres?.map((g) => g.name) || [],
      poster: json.poster_path ? `https://image.tmdb.org/t/p/w500${json.poster_path}` : '',
      backdrop: json.backdrop_path ? `https://image.tmdb.org/t/p/w1280${json.backdrop_path}` : '',
      trailerKey: trailer?.key || null,
      trailerSite: trailer?.site || null,
      cast: json.credits?.cast?.slice(0, 5).map((c) => c.name) || [],
      releaseDate: json.release_date,
      imdbId: json.imdb_id,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch movie details' });
  }
});

/* ── OMDB Details ── */
router.get('/omdb/:imdbId', async (req, res) => {
  try {
    const resp = await fetch(`https://www.omdbapi.com/?i=${req.params.imdbId}&apikey=${OMDB_KEY}`);
    if (!resp.ok) throw new Error(`OMDB ${resp.status}`);
    const json = await resp.json();
    if (json.Response === 'False') return res.status(404).json({ error: json.Error });
    res.json({
      imdbRating: json.imdbRating,
      rated: json.Rated,
      released: json.Released,
      runtime: json.Runtime,
      genre: json.Genre,
      director: json.Director,
      writer: json.Writer,
      actors: json.Actors,
      plot: json.Plot,
      awards: json.Awards,
      metascore: json.Metascore,
      boxOffice: json.BoxOffice,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch OMDB details' });
  }
});

/* ── YouTube Search ── */
router.get('/yt/search', async (req, res) => {
  try {
    const q = encodeURIComponent(req.query.q || '');
    if (!q) return res.status(400).json({ error: 'Missing query' });
    const resp = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&q=${q}+trailer&key=${YT_KEY}&maxResults=3&type=video`);
    if (!resp.ok) throw new Error(`YT ${resp.status}`);
    const json = await resp.json();
    res.json((json.items || []).map((item) => ({
      videoId: item.id?.videoId,
      title: item.snippet?.title,
      thumbnail: item.snippet?.thumbnails?.high?.url,
      channel: item.snippet?.channelTitle,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to search YouTube' });
  }
});

/* ── Seeded data ── */
const moviesSeeded = [
  { id: 'm1', title: 'Rwanda Rising', genre: 'Documentary', rating: 4.8, image: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=400&auto=format&fit=crop', venue: 'Kigali Cinemateque', date: '2026-06-15', time: '19:00', price: 5000, desc: 'An inspiring documentary tracing Rwanda\'s remarkable journey of unity and development over the past three decades.' },
  { id: 'm2', title: 'Gorilla Kingdom', genre: 'Nature', rating: 4.6, image: 'https://images.unsplash.com/photo-1545418290-790be8e8c83c?q=80&w=400&auto=format&fit=crop', venue: 'Century Cinemas', date: '2026-06-20', time: '16:30', price: 7000, desc: 'A breathtaking nature documentary filmed in Volcanoes National Park following a family of mountain gorillas.' },
  { id: 'm3', title: 'Kigali Nights', genre: 'Drama', rating: 4.3, image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=400&auto=format&fit=crop', venue: 'Cineplex Kigali', date: '2026-06-18', time: '20:00', price: 6000, desc: 'A gripping drama exploring the lives of five young professionals navigating love and ambition in modern Kigali.' },
  { id: 'm4', title: 'Lake Kivu Serenade', genre: 'Romance', rating: 4.5, image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop', venue: 'Kigali Cinemateque', date: '2026-06-22', time: '18:00', price: 5500, desc: 'A heartwarming romance set against the stunning backdrop of Lake Kivu\'s shores and rolling hills.' },
];
function fallbackMovies() { return moviesSeeded; }

const musicEvents = [
  { id: 'mu1', artist: 'The Good Ones', genre: 'Traditional', date: '2026-06-25', venue: 'Petit Stade', time: '19:00', price: 15000, image: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?q=80&w=400&auto=format&fit=crop', desc: 'Rwanda\'s most beloved traditional music group performing live with full indigenous instrumentation.' },
  { id: 'mu2', artist: 'Kina Music Festival', genre: 'Afrobeat / Hip-Hop', date: '2026-07-02', venue: 'BK Arena', time: '14:00', price: 25000, image: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=400&auto=format&fit=crop', desc: 'The biggest music festival in East Africa featuring top regional and international Afrobeat artists.' },
  { id: 'mu3', artist: 'Bruce Melodie', genre: 'Afrobeat', date: '2026-06-28', venue: 'K-Club', time: '21:00', price: 10000, image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?q=80&w=400&auto=format&fit=crop', desc: 'Intimate acoustic set from one of Rwanda\'s biggest musical exports.' },
  { id: 'mu4', artist: 'Jazz en Kigali', genre: 'Jazz', date: '2026-07-05', venue: 'Ubumwe Hotel', time: '18:30', price: 12000, image: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?q=80&w=400&auto=format&fit=crop', desc: 'An elegant evening of smooth jazz featuring musicians from Rwanda, Kenya, and South Africa.' },
];
const events = [
  { id: 'e1', name: 'Rwanda Film Festival', date: '2026-07-10', venue: 'Various Cinemas', price: 20000, image: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=400&auto=format&fit=crop', desc: 'Week-long celebration of Rwandan and African cinema with screenings, workshops, and networking.' },
  { id: 'e2', name: 'Umuganda Community Day', date: '2026-06-27', venue: 'All Sectors Nationwide', price: 0, image: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?q=80&w=400&auto=format&fit=crop', desc: 'Join your community for the monthly Umuganda — a national day of community service and clean-up.' },
  { id: 'e3', name: 'Kigali Fashion Week', date: '2026-08-15', venue: 'Kigali Convention Centre', price: 30000, image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=400&auto=format&fit=crop', desc: 'Showcasing top Rwandan designers and models on the runway with vibrant collections.' },
  { id: 'e4', name: 'Rwanda Arts Biennale', date: '2026-09-05', venue: 'Niyo Arts Gallery', price: 10000, image: 'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?q=80&w=400&auto=format&fit=crop', desc: 'Contemporary visual arts exhibition featuring painters, sculptors, and mixed-media artists from across Africa.' },
];
const nightlife = [
  { id: 'n1', name: 'K-Club', location: 'Kacyiru, Kigali', vibe: 'VIP Lounge', rating: 4.7, image: 'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?q=80&w=400&auto=format&fit=crop', desc: 'Premium nightclub with state-of-the-art sound system, VIP sections, and resident DJs playing Afrobeat and Amapiano.' },
  { id: 'n2', name: 'Cabanas Lounge', location: 'Kiyovu, Kigali', vibe: 'Rooftop Bar', rating: 4.5, image: 'https://images.unsplash.com/photo-1572116469696-31de0a17cc34?q=80&w=400&auto=format&fit=crop', desc: 'Rooftop lounge with panoramic Kigali views, craft cocktails, and live acoustic sets every weekend.' },
  { id: 'n3', name: 'Indooroopily Beach Club', location: 'Lake Kivu, Rubavu', vibe: 'Beach Party', rating: 4.6, image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?q=80&w=400&auto=format&fit=crop', desc: 'Lakeside beach club with DJs, swimming, and bonfire parties every Saturday evening.' },
  { id: 'n4', name: 'Papyrus Lounge', location: 'Remera, Kigali', vibe: 'Karaoke Bar', rating: 4.3, image: 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?q=80&w=400&auto=format&fit=crop', desc: 'Popular karaoke spot with private rooms, live band backing, and a wide song selection.' },
];
const sports = [
  { id: 's1', name: 'APR FC vs Rayon Sport', date: '2026-06-21', venue: 'Amahoro Stadium', sport: 'Football', price: 5000, image: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?q=80&w=400&auto=format&fit=crop', desc: 'The biggest rivalry in Rwandan football — APR FC takes on Rayon Sport in an electrifying league match.' },
  { id: 's2', name: 'Rwanda Cycling Challenge', date: '2026-07-08', venue: 'Kigali to Musanze', sport: 'Cycling', price: 0, image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=400&auto=format&fit=crop', desc: 'Annual cycling race from Kigali to Musanze through the beautiful Northern Province hills.' },
  { id: 's3', name: 'Gorilla Basketball Tournament', date: '2026-06-30', venue: 'Petit Stade', sport: 'Basketball', price: 3000, image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?q=80&w=400&auto=format&fit=crop', desc: 'Inter-school basketball tournament featuring top high school teams from all provinces.' },
  { id: 's4', name: 'Rwanda Open Tennis', date: '2026-07-15', venue: 'Kigali Tennis Club', sport: 'Tennis', price: 8000, image: 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?q=80&w=400&auto=format&fit=crop', desc: 'Professional tennis tournament attracting players from across East Africa for the championship title.' },
];

router.get('/movies', (req, res) => res.json(moviesSeeded));
router.get('/music', (req, res) => res.json(musicEvents));
router.get('/events', (req, res) => res.json(events));
router.get('/nightlife', (req, res) => res.json(nightlife));
router.get('/sports', (req, res) => res.json(sports));

module.exports = router;
