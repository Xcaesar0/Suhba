import { useState, type FormEvent } from 'react'
import { Check, Loader2, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  acceptFriendRequest,
  removeFriendship,
  sendFriendRequestByTag,
  type PendingRequestRecord,
} from '../lib/friendsApi'
import { Avatar } from './Avatar'
import { Modal } from './Modal'

interface AddFriendModalProps {
  open: boolean
  onClose: () => void
  incomingRequests: PendingRequestRecord[]
  onChanged: () => void
}

export function AddFriendModal({
  open,
  onClose,
  incomingRequests,
  onChanged,
}: AddFriendModalProps) {
  const { user, profile } = useAuth()
  const [tagInput, setTagInput] = useState('')
  const [copied, setCopied] = useState(false)
  const [sending, setSending] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [actingId, setActingId] = useState<string | null>(null)

  const handleCopyOwnTag = async () => {
    if (!profile?.tag) return
    await navigator.clipboard.writeText(profile.tag)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleSend = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSending(true)
    setFeedback(null)
    const res = await sendFriendRequestByTag(user.id, tagInput)
    setSending(false)
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error })
      return
    }
    setTagInput('')
    setFeedback({ type: 'success', text: 'تم إرسال طلب الصداقة بنجاح.' })
    onChanged()
  }

  const handleAccept = async (friendshipId: string) => {
    setActingId(friendshipId)
    await acceptFriendRequest(friendshipId)
    setActingId(null)
    onChanged()
  }

  const handleReject = async (friendshipId: string) => {
    setActingId(friendshipId)
    await removeFriendship(friendshipId)
    setActingId(null)
    onChanged()
  }

  return (
    <Modal open={open} onClose={onClose} title="إضافة صديق">
      <div className="space-y-4">
        {/* Own Personal Tag Box */}
        <div className="flex items-center justify-between rounded-2xl border border-white/12 bg-[#08080C] px-4 py-3">
          <div>
            <p className="text-[11px] text-slate-400">رمزك الشخصي</p>
            <code dir="ltr" className="tabular-nums text-sm font-extrabold text-white">
              {profile?.tag ?? '#SUH-0000'}
            </code>
          </div>
          <button
            type="button"
            onClick={handleCopyOwnTag}
            className="rounded-full border border-[#F59E0B]/45 bg-[#F59E0B]/10 px-4 py-1 text-xs font-bold text-[#FCD34D] transition hover:bg-[#F59E0B]/20"
          >
            {copied ? 'تم النسخ' : 'نسخ'}
          </button>
        </div>

        {/* Send Request Form */}
        <form onSubmit={handleSend} className="space-y-3">
          <input
            id="friend-tag-input"
            type="text"
            value={tagInput}
            onChange={(e) => {
              setTagInput(e.target.value)
              if (feedback) setFeedback(null)
            }}
            placeholder="أدخل رمز الصديق (مثال: #SUH-9042)"
            className="tabular-nums w-full rounded-full border border-white/15 bg-[#08080C] px-4 py-3 text-xs text-white placeholder:text-slate-500 focus:border-[#F59E0B]/60 focus:outline-none"
          />

          {feedback && (
            <p
              className={`text-xs font-medium ${
                feedback.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={sending || !tagInput.trim()}
            className="btn-gold-3d flex w-full items-center justify-center py-3.5 text-sm disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'إرسال طلب صداقة'
            )}
          </button>
        </form>

        <div className="border-t border-white/10 pt-3">
          <h3 className="tabular-nums mb-2.5 text-xs font-bold text-[#FCD34D]">
            طلبات الصداقة ({incomingRequests.length})
          </h3>

          {incomingRequests.length === 0 ? (
            <p className="rounded-2xl border border-white/8 bg-[#08080C] p-3 text-center text-xs text-slate-500">
              لا توجد طلبات صداقة معلّقة حالياً.
            </p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {incomingRequests.map(({ friendshipId, requester }) => (
                <div
                  key={friendshipId}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#08080C] px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar avatarId={requester.avatar_id} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">
                        {requester.nickname}
                      </p>
                      <code
                        dir="ltr"
                        className="tabular-nums block text-[10px] text-slate-400"
                      >
                        {requester.tag}
                      </code>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={actingId === friendshipId}
                      onClick={() => handleAccept(friendshipId)}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500/25"
                    >
                      <Check className="h-3 w-3" />
                      <span>قبول</span>
                    </button>
                    <button
                      type="button"
                      disabled={actingId === friendshipId}
                      onClick={() => handleReject(friendshipId)}
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300 transition hover:bg-white/10"
                    >
                      <X className="h-3 w-3" />
                      <span>رفض</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
