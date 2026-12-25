import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import Account from './Account'
import GameDetails from './GameDetails'
import Play from './Play'
import { GAME_FIELDS, friendly, supabase, thumbnailUrl, type Category, type Game } from './supabase'

type View = { name: 'home' } | { name: 'account' } | { name: 'game'; game: Game } | { name: 'play'; game: Game }

function Catalog({ onOpen }: { onOpen: (game: Game) => void }) {
  const [games, setGames] = useState<Game[] | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    setGames(null)
    const [list, kinds] = await Promise.all([
      supabase.from('games').select(GAME_FIELDS).eq('status', 'published').order('updated_at', { ascending: false }).limit(100),
      supabase.from('categories').select('id,name').order('name')
    ])
    // A failed request must never look like an empty catalog.
    if (list.error) { setError(friendly(list.error)); return }
    setGames(list.data as unknown as Game[])
    setCategories(kinds.data ?? [])
  }, [])

  useEffect(() => { void load() }, [load])

  if (error) return <div className="empty"><p role="alert">{error}</p><button className="primary" onClick={load}>Retry</button></div>
  if (!games) return <p className="muted">Loading games…</p>
  if (games.length === 0) return (
    <div className="empty">
      <svg viewBox="0 0 120 90" width="150" aria-hidden="true">
        <rect x="14" y="24" width="92" height="52" rx="26" fill="#1d2c52" stroke="#d4af37" strokeWidth="3" />
        <path d="M34 50h18M43 41v18" stroke="#d4af37" strokeWidth="5" strokeLinecap="round" />
        <circle cx="78" cy="44" r="5" fill="#d4af37" /><circle cx="88" cy="56" r="5" fill="#d4af37" />
      </svg>
      <h1>NEXORA Releases</h1>
      <h2>No Games Available yet</h2>
      <p>Be the first developer to publish a game on NEXORA.</p>
      <p className="muted">Open NEXORA Studio and tap Publish.</p>
      <button className="link" onClick={load}>Refresh</button>
    </div>
  )

  const shown = games.filter(game => (!category || game.category_id === category)
    && game.title.toLowerCase().includes(search.trim().toLowerCase()))
  return (
    <>
      <input type="search" aria-label="Search games" placeholder="Search games" value={search} onChange={e => setSearch(e.target.value)} />
      <div className="chips">
        {[{ id: '', name: 'All' }, ...categories].map(item => (
          <button key={item.id} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{item.name}</button>
        ))}
      </div>
      {shown.length === 0 && <p className="muted">No games match.</p>}
      <div className="grid">
        {shown.map(game => (
          <button key={game.id} className="tile" onClick={() => onOpen(game)}>
            {game.thumbnail_path ? <img src={thumbnailUrl(game.thumbnail_path)} alt="" /> : <div className="placeholder">N</div>}
            <b>{game.title}</b>
            <span className="muted">{game.developer?.display_name} · ♥ {game.like_count}</span>
          </button>
        ))}
      </div>
    </>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [view, setView] = useState<View>({ name: 'home' })

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    const back = (event: PopStateEvent) => setView((event.state as View | null) ?? { name: 'home' })
    window.addEventListener('popstate', back)
    return () => { data.subscription.unsubscribe(); window.removeEventListener('popstate', back) }
  }, [])

  // History entries let Android's Back button move between screens.
  const go = (next: View) => { window.history.pushState(next, ''); setView(next) }
  const open = (game: Game) => go({ name: 'game', game })

  if (view.name === 'play') return <Play game={view.game} onExit={() => window.history.back()} />

  return (
    <>
      <header>
        <button className="brand" onClick={() => go({ name: 'home' })}>NEXORA <span>Releases</span></button>
        <button onClick={() => go({ name: 'account' })}>{session ? 'Profile' : 'Sign in'}</button>
      </header>
      <main>
        {view.name === 'home' && <Catalog onOpen={open} />}
        {view.name === 'account' && <Account session={session} onOpen={open} />}
        {view.name === 'game' && <GameDetails key={view.game.id} game={view.game} session={session} onSignIn={() => go({ name: 'account' })} onPlay={() => go({ name: 'play', game: view.game })} />}
      </main>
    </>
  )
}
