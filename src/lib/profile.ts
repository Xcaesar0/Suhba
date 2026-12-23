import { supabase, isSupabaseConfigured } from './supabase';

export async function updateDisplayName(
  userId: string,
  newName: string,
): Promise<{ ok: boolean; error?: string }> {
  const trimmed = newName.trim();
  if (!trimmed) return { ok: false, error: 'الاسم مطلوب' };
  if (!isSupabaseConfigured || !supabase) return { ok: true };

  const { error } = await supabase
    .from('profiles')
    .update({ display_name: trimmed })
    .eq('id', userId);

  return error ? { ok: false, error: error.message } : { ok: true };
}

async function syncAvatarToActiveRooms(
  userId: string,
  avatarUrl: string | null,
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase
      .from('room_players')
      .update({ avatar_url: avatarUrl })
      .eq('user_id', userId);
  } catch {
    // non-fatal: profiles.avatar_url remains the source of truth
  }
}

export async function uploadAvatar(
  userId: string,
  file: File,
): Promise<{ url: string | null; ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { url: null, ok: true };
  }

  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  const path = `${userId}/avatar.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from('avatars')
    .upload(path, file, {
      upsert: true,
      contentType: file.type || 'image/png',
      cacheControl: '3600',
    });

  if (uploadErr) {
    return { url: null, ok: false, error: uploadErr.message };
  }

  const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
  const publicUrl = `${pub.publicUrl}?t=${Date.now()}`;

  const { error: profileErr } = await supabase
    .from('profiles')
    .update({ avatar_url: publicUrl })
    .eq('id', userId);

  if (profileErr) {
    return { url: null, ok: false, error: profileErr.message };
  }

  await syncAvatarToActiveRooms(userId, publicUrl);
  return { url: publicUrl, ok: true };
}

export async function syncGoogleAvatar(
  userId: string,
): Promise<{ url: string | null; ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { url: null, ok: true };
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { url: null, ok: false, error: error?.message ?? 'تعذر جلب حساب Google' };
  }

  const meta = data.user.user_metadata ?? {};
  const googleUrl =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    (typeof meta.picture === 'string' && meta.picture) ||
    null;

  if (!googleUrl) {
    return { url: null, ok: false, error: 'لا توجد صورة في حساب Google' };
  }

  const { error: updateErr } = await supabase
    .from('profiles')
    .update({ avatar_url: googleUrl })
    .eq('id', userId);

  if (updateErr) {
    return { url: null, ok: false, error: updateErr.message };
  }

  await syncAvatarToActiveRooms(userId, googleUrl);
  return { url: googleUrl, ok: true };
}

export async function removeAvatar(
  userId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };

  // Remove any files inside user's folder cleanly (best-effort)
  const { data: list } = await supabase.storage.from('avatars').list(userId);
  if (list && list.length > 0) {
    const paths = list.map((item) => `${userId}/${item.name}`);
    await supabase.storage.from('avatars').remove(paths);
  }

  const { error } = await supabase
    .from('profiles')
    .update({ avatar_url: null })
    .eq('id', userId);

  if (error) {
    return { ok: false, error: error.message };
  }

  await syncAvatarToActiveRooms(userId, null);
  return { ok: true };
}
