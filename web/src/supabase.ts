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

export function friendly(error: { message?: string; code?: string }) {
  const message = error.message ?? ''
  if (error.code === '23505') return 'That username is already taken.'
  if (error.code === 'email_address_not_authorized') return 'This email cannot receive the confirmation message yet. The test email service only sends to the project team.'
  if (error.code === 'over_email_send_rate_limit') return 'Too many emails were sent. Try again in an hour.'
  if (error.code === 'email_not_confirmed') return 'Confirm your email first, then sign in.'
  if (/fetch|network/i.test(message)) return 'Cannot reach the server. Check your internet connection.'
  return message || 'Something went wrong.'
}
