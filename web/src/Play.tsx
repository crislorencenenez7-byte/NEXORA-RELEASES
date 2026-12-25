import { useEffect, useState } from 'react'
import PlayMode from './studio/PlayMode'
import { syncScene } from './studio/engine'
import { friendly, supabase, type Game } from './supabase'

/** Downloads a published game, checks it, loads it into the engine and plays it. */
export default function Play({ game, onExit }: { game: Game; onExit: () => void }) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    window.NexoraAndroid?.setPlaying?.(true)
    void (async () => {
      try {
        const version = await supabase.from('game_versions').select('package_path,checksum').eq('id', game.current_version_id!).single()
        if (version.error) throw new Error(friendly(version.error))
        const file = await supabase.storage.from('packages').download(version.data.package_path)
        if (file.error) throw new Error(friendly(file.error))
        const bytes = await file.data.arrayBuffer()
        const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('')
        if (digest !== version.data.checksum) throw new Error('The download is damaged. Try again.')
        const pack = JSON.parse(new TextDecoder().decode(bytes))
        if (!current) return
        // Loading the world first also clears whatever the previous game left behind.
        if (!pack.world || !window.NexoraAndroid?.loadWorld?.(pack.world)) throw new Error('This game needs a newer NEXORA Releases.')
        syncScene({ objects: pack.objects, scripts: pack.scripts })
        setReady(true)
      } catch (cause) {
        if (current) setError(cause instanceof Error ? cause.message : 'The game could not start.')
      }
    })()
    return () => { current = false; window.NexoraAndroid?.setPlaying?.(false) }
  }, [game.current_version_id])

  if (ready) return <PlayMode onStop={onExit} />
  return (
    <div className="empty">
      <h2>{game.title}</h2>
      <p role="status">{error || 'Loading game…'}</p>
      <button className="link" onClick={onExit}>Back</button>
    </div>
  )
}
