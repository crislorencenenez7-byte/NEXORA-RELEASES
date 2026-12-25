import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://mxcbrzdrnuornsezxljp.supabase.co',
  'sb_publishable_rr8vAhdLz4KW7GeWFvz-xQ_YgRNND6A' // public by design; database rules control access
)

export type Game = {
  id: string; title: string; description: string; category_id: string; thumbnail_path: string | null
  like_count: number; updated_at: string; current_version_id: string | null
  developer: { username: string; display_name: string } | null
}
export type Category = { id: string; name: string }
export type Profile = { id: string; username: string; display_name: string; created_at: string }

export const GAME_FIELDS = 'id,title,description,category_id,thumbnail_path,like_count,updated_at,current_version_id,' +
  'developer:profiles!games_developer_id_fkey(username,display_name)'

export const thumbnailUrl = (path: string) => supabase.storage.from('thumbnails').getPublicUrl(path).data.publicUrl

// Accounts are username + password. The address is a placeholder that receives no mail.
export async function signIn(username: string, password: string, create: boolean): Promise<string> {
  const name = username.trim().toLowerCase()
  if (create) {
    const made = await supabase.functions.invoke('register', { body: { username: name, password } })
    if (made.error) {
      const detail = await (made.error as { context?: Response }).context?.json?.().catch(() => null)
      return detail?.error ?? friendly(made.error)
    }
  }
  const { error } = await supabase.auth.signInWithPassword({ email: `${name}@players.nexora.invalid`, password })
  if (!error) return ''
  return error.code === 'invalid_credentials' ? 'Wrong username or password.' : friendly(error)
}

export function friendly(error: { message?: string; code?: string }) {
  const message = error.message ?? ''
  if (/fetch|network/i.test(message)) return 'Cannot reach the server. Check your internet connection.'
  return message || 'Something went wrong.'
}
