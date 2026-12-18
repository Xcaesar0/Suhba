import { useState, type FormEvent } from 'react'
import { Check, Copy, Loader2, UserPlus, X } from 'lucide-react'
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
      <div className="space-y-5">
        {/* Own Tag */}
        <div className="glass-card flex items-center justify-between rounded-2xl px-4 py-3">
          <div>
            <p className="text-[11px] text-slate-400">وسمك الخاص</p>
            <code className="tabular-nums text-sm font-bold text-[#E5C158]">
              {profile?.tag ?? '#SUH-0000'}
            </code>
          </div>
          <button
            type="button"
            onClick={handleCopyOwnTag}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#E5C158]" />
                <span>نسخ</span>
              </>
            )}
          </button>
        </div>

        {/* Send Request Form */}
        <form onSubmit={handleSend} className="space-y-2.5">
          <label htmlFor="friend-tag-input" className="block text-xs font-semibold text-slate-300">
            أدخل وسم الصديق
          </label>
          <div className="flex gap-2">
            <input
              id="friend-tag-input"
              type="text"
              dir="ltr"
              value={tagInput}
              onChange={(e) => {
                setTagInput(e.target.value)
                if (feedback) setFeedback(null)
              }}
              placeholder="#SUH-1234"
              className="tabular-nums w-full rounded-xl border border-white/12 bg-[#08080C] px-3.5 py-2.5 text-sm uppercase text-white placeholder:text-slate-500 focus:border-[#E5C158]/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !tagInput.trim()}
              className="btn-gold-3d inline-flex shrink-0 items-center gap-1.5 px-4 py-2.5 text-xs disabled:opacity-50"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>إرسال</span>
                </>
              )}
            </button>
          </div>
          {feedback && (
            <p
              className={`text-xs font-medium ${
                feedback.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </form>

        {/* Incoming Pending Requests */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-300">طلبات الصداقة الواردة</h3>
            <span className="tabular-nums rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
              {incomingRequests.length}
            </span>
          </div>

          {incomingRequests.length === 0 ? (
            <p className="rounded-xl border border-white/8 bg-[#08080C] p-3 text-center text-xs text-slate-500">
              لا توجد طلبات صداقة معلّقة حالياً.
            </p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {incomingRequests.map(({ friendshipId, requester }) => (
                <div
                  key={friendshipId}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#08080C] px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar avatarId={requester.avatar_id} size="sm" />
                    <div>
                      <p className="text-xs font-bold text-white">{requester.nickname}</p>
                      <code className="tabular-nums text-[11px] text-[#E5C158]">
                        {requester.tag}
                      </code>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={actingId === friendshipId}
                      onClick={() => handleAccept(friendshipId)}
                      aria-label="قبول"
                      className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 p-1.5 text-emerald-300 transition hover:bg-emerald-500/25"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={actingId === friendshipId}
                      onClick={() => handleReject(friendshipId)}
                      aria-label="رفض"
                      className="rounded-lg border border-rose-500/30 bg-rose-500/15 p-1.5 text-rose-300 transition hover:bg-rose-500/25"
                    >
                      <X className="h-4 w-4" />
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
