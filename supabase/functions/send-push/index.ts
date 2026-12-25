import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PushClaim {
  allow: boolean;
  status?: number;
  reason?: string;
  recipient_id?: string;
  title?: string;
  body?: string;
  url?: string;
  tag?: string;
}

function json(status: number, payload: Record<string, unknown>): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// Callers may only name a row they created. Recipient, text and URL are always derived in the database.
function parseRequest(input: unknown): { kind: string; refId: string } | null {
  if (typeof input !== 'object' || input === null) return null;
  const { type, inviteId, friendshipId } = input as Record<string, unknown>;
  const refId =
    type === 'room_invite' ? inviteId : type === 'friend_request' ? friendshipId : null;
  if (typeof type !== 'string' || typeof refId !== 'string' || !UUID_RE.test(refId)) return null;
  return { kind: type, refId };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { ok: false, error: 'method_not_allowed' });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@suhba.app';
    if (!supabaseUrl || !serviceRoleKey || !vapidPublicKey || !vapidPrivateKey) {
      console.error('send-push: missing secrets');
      return json(500, { ok: false, error: 'server_misconfigured' });
    }

    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return json(401, { ok: false, error: 'unauthenticated' });

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: userError } = await admin.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user) return json(401, { ok: false, error: 'unauthenticated' });
    if (user.is_anonymous === true) return json(403, { ok: false, error: 'guest_not_allowed' });

    const parsed = parseRequest(await req.json().catch(() => null));
    if (!parsed) return json(400, { ok: false, error: 'invalid_request' });

    const { data, error: claimError } = await admin.rpc('claim_push_send', {
      p_sender_id: user.id,
      p_is_anonymous: user.is_anonymous ?? false,
      p_kind: parsed.kind,
      p_ref_id: parsed.refId,
    });
    if (claimError || !data) {
      console.error('send-push: claim failed', claimError?.message);
      return json(500, { ok: false, error: 'internal_error' });
    }

    const claim = data as PushClaim;
    if (!claim.allow) {
      const status = claim.status ?? 403;
      return status === 200
        ? json(200, { ok: true, sent: 0, skipped: claim.reason })
        : json(status, { ok: false, error: claim.reason });
    }

    const { data: subscriptions, error: subError } = await admin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', claim.recipient_id);
    if (subError) {
      console.error('send-push: subscriptions failed', subError.message);
      return json(500, { ok: false, error: 'internal_error' });
    }
    if (!subscriptions || subscriptions.length === 0) return json(200, { ok: true, sent: 0 });

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
    const message = JSON.stringify({
      title: claim.title,
      body: claim.body,
      url: claim.url,
      tag: claim.tag,
    });

    let sent = 0;
    const staleIds: string[] = [];
    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            message,
          );
          sent += 1;
        } catch (err: unknown) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) staleIds.push(sub.id);
          else console.error('send-push: delivery failed', statusCode);
        }
      }),
    );

    if (staleIds.length > 0) {
      await admin.from('push_subscriptions').delete().in('id', staleIds);
    }

    return json(200, { ok: true, sent });
  } catch (err) {
    console.error('send-push: unexpected', err instanceof Error ? err.message : err);
    return json(500, { ok: false, error: 'internal_error' });
  }
});
