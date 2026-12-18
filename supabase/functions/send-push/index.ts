import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type PushCategory = 'friend_request' | 'game_invite' | 'promotion'

interface SendPushBody {
  category: PushCategory
  targetUserId?: string
  broadcastPromotion?: boolean
  title: string
  body: string
  url: string
  tag?: string
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') ?? ''
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:support@suhba.app'

    if (!vapidPublicKey || !vapidPrivateKey) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing VAPID keys' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)

    const payload = (await req.json()) as SendPushBody
    const admin = createClient(supabaseUrl, serviceRoleKey)

    // Promotions broadcast requires service-role authorization
    if (payload.broadcastPromotion || payload.category === 'promotion') {
      const authHeader = req.headers.get('Authorization') ?? ''
      if (authHeader !== `Bearer ${serviceRoleKey}`) {
        return new Response(
          JSON.stringify({ ok: false, error: 'Forbidden' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    const prefColumn =
      payload.category === 'friend_request'
        ? 'notify_friend_requests'
        : payload.category === 'game_invite'
          ? 'notify_game_invites'
          : 'notify_promotions'

    let query = admin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq(prefColumn, true)

    if (!payload.broadcastPromotion) {
      if (!payload.targetUserId) {
        return new Response(
          JSON.stringify({ ok: false, error: 'targetUserId is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      query = query.eq('user_id', payload.targetUserId)
    }

    const { data: subs, error } = await query
    if (error) {
      return new Response(
        JSON.stringify({ ok: false, error: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const pushBody = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url,
      tag: payload.tag ?? `suhba-${payload.category}`,
      icon: '/icons/icon-192.png',
    })

    let sent = 0
    const staleIds: string[] = []

    await Promise.all(
      (subs ?? []).map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            pushBody
          )
          sent += 1
        } catch (err: unknown) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? (err as { statusCode?: number }).statusCode
              : undefined
          if (statusCode === 404 || statusCode === 410) {
            staleIds.push(sub.id)
          }
        }
      })
    )

    if (staleIds.length > 0) {
      await admin.from('push_subscriptions').delete().in('id', staleIds)
    }

    return new Response(
      JSON.stringify({ ok: true, sent, pruned: staleIds.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : 'Unexpected error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
