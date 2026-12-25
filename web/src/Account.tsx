import { useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { GAME_FIELDS, friendly, signIn, supabase, type Game, type Profile } from './supabase'

function SignIn() {
  const [creating, setCreating] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const problem = await signIn(username, password, creating)
    if (problem) setMessage(problem)
    setBusy(false)
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>{creating ? 'Create your account' : 'Sign in'}</h2>
      <label>Username<input required autoCapitalize="none" autoComplete="username" pattern="[A-Za-z0-9_]{3,20}" maxLength={20}
        value={username} onChange={e => setUsername(e.target.value)} /></label>
      <label>Password<input type="password" required minLength={8} autoComplete={creating ? 'new-password' : 'current-password'}
        value={password} onChange={e => setPassword(e.target.value)} /></label>
      {creating && <small className="muted">Keep your password safe. There is no email, so it cannot be reset.</small>}
      {message && <p role="alert">{message}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Please wait…' : creating ? 'Sign up' : 'Sign in'}</button>
      <button type="button" className="link" onClick={() => { setCreating(!creating); setMessage('') }}>
        {creating ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
  )
}

export default function Account({ session, onOpen }: { session: Session | null; onOpen: (game: Game) => void }) {
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)
  const [liked, setLiked] = useState<Game[]>([])
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const userId = session?.user.id

  useEffect(() => {
    setProfile(undefined)
    setError('')
    if (!userId) return
    let current = true
    void (async () => {
      const own = await supabase.from('profiles').select('id,username,display_name,created_at').eq('id', userId).maybeSingle()
      if (!current) return
      if (own.error) { setError(friendly(own.error)); return }
      setProfile(own.data)
      const likes = await supabase.from('likes').select(`games(${GAME_FIELDS})`).order('created_at', { ascending: false })
      if (current && !likes.error) {
        setLiked((likes.data as unknown as { games: Game | null }[]).flatMap(row => row.games ? [row.games] : []))
      }
    })()
    return () => { current = false }
  }, [userId, reload])

  if (!session) return <SignIn />
  if (error) return <div className="card"><p role="alert">{error}</p><button className="primary" onClick={() => setReload(n => n + 1)}>Retry</button></div>
  if (profile === undefined) return <p className="muted">Loading…</p>
  if (profile === null) return (
    <div className="card"><p>This old account has no username.</p>
      <button className="primary" onClick={() => supabase.auth.signOut()}>Sign out and create a new one</button></div>
  )

  return (
    <div className="card">
      <h2>{profile.display_name}</h2>
      <p className="muted">@{profile.username} · joined {new Date(profile.created_at).toLocaleDateString()}</p>
      <h3>Liked games</h3>
      {liked.length === 0 ? <p className="muted">You have not liked a game yet.</p>
        : liked.map(game => <button key={game.id} className="row" onClick={() => onOpen(game)}>{game.title}</button>)}
      <button className="link" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </div>
  )
}
