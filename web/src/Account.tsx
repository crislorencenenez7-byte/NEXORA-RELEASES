import { useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { GAME_FIELDS, friendly, supabase, type Game, type Profile } from './supabase'

function SignIn() {
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const credentials = { email: email.trim(), password }
    const { data, error } = creating
      // Opens this app again after the email link (must be in Supabase's Redirect URLs).
      ? await supabase.auth.signUp({ ...credentials, options: { emailRedirectTo: 'nexorareleases://confirmed' } })
      : await supabase.auth.signInWithPassword(credentials)
    setBusy(false)
    if (error) setMessage(friendly(error))
    else if (!data.session) {
      setMessage('Check your email and tap the confirmation link, then sign in here.')
      setCreating(false)
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>{creating ? 'Create your account' : 'Sign in'}</h2>
      <label>Email<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>Password<input type="password" required minLength={8} autoComplete={creating ? 'new-password' : 'current-password'}
        value={password} onChange={e => setPassword(e.target.value)} /></label>
      {message && <p role="alert">{message}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Please wait…' : creating ? 'Sign up' : 'Sign in'}</button>
      <button type="button" className="link" onClick={() => { setCreating(!creating); setMessage('') }}>
        {creating ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
  )
}

function CreateProfile({ userId, onDone }: { userId: string; onDone: () => void }) {
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [message, setMessage] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const { error } = await supabase.from('profiles').insert({ id: userId, username, display_name: displayName.trim() })
    if (error) setMessage(friendly(error)); else onDone()
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Choose your name</h2>
      <label>Username<input required pattern="[a-z0-9_]{3,20}" maxLength={20} value={username}
        onChange={e => setUsername(e.target.value.toLowerCase())} /><small>3–20 letters, numbers or _</small></label>
      <label>Display name<input required maxLength={40} value={displayName} onChange={e => setDisplayName(e.target.value)} /></label>
      {message && <p role="alert">{message}</p>}
      <button className="primary">Save</button>
      <button type="button" className="link" onClick={() => supabase.auth.signOut()}>Sign out</button>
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
  if (profile === null) return <CreateProfile userId={session.user.id} onDone={() => setReload(n => n + 1)} />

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
