import { useState, type FormEvent } from 'react'
import { Loader2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import {
  acceptFriendRequest,
  removeFriendship,
  sendFriendRequestByTag,
  type PendingRequestRecord,
} from '../lib/friendsApi'
import { Avatar } from './Avatar'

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
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507d6] px-[16px] backdrop-blur-[7px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="إضافة صديق"
            className="figma-rim-gold relative flex max-h-[90dvh] w-full max-w-[358px] flex-col gap-[16px] overflow-y-auto rounded-[26px] bg-[#0d0d12f0] p-[20px] text-right shadow-[0_24px_24px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(253,230,138,0.2)] backdrop-blur-[12px] md:max-w-[440px]"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal_Header */}
            <div className="flex w-full items-center justify-between">
              <h2 className="text-[18px] font-bold leading-normal text-white">
                إضافة صديق
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-[32px] w-[32px] items-center justify-center rounded-full border border-[#ffffff24] bg-[#ffffff0d] text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-[14px] w-[14px]" />
              </button>
            </div>

            {/* Card_MyFriendCode */}
            <div className="flex items-center justify-between rounded-[14px] border border-[#ffffff14] bg-[#050507b3] px-[14px] py-[12px]">
              <div className="flex flex-col gap-[2px]">
                <p className="text-[11px] font-normal leading-normal text-[#a1a1aa]">
                  رمزك الشخصي
                </p>
                <code
                  dir="ltr"
                  className="tabular-nums text-[15px] font-bold leading-normal text-white"
                >
                  {profile?.tag ?? '#SUH-0000'}
                </code>
              </div>

              <button
                type="button"
                onClick={handleCopyOwnTag}
                className="rounded-full border border-[#f59e0b66] bg-[#f59e0b24] px-[12px] py-[5px] text-[11px] font-bold leading-normal text-[#fcd34d] transition hover:bg-[#f59e0b38]"
              >
                {copied ? 'تم النسخ' : 'نسخ'}
              </button>
            </div>

            {/* Send Request Form */}
            <form onSubmit={handleSend} className="flex flex-col gap-[12px]">
              <input
                id="friend-tag-input"
                type="text"
                value={tagInput}
                onChange={(e) => {
                  setTagInput(e.target.value)
                  if (feedback) setFeedback(null)
                }}
                placeholder="أدخل رمز الصديق (مثال: #SUH-9042)"
                className="tabular-nums h-[46px] w-full rounded-full border border-[#ffffff1f] bg-[#050507b3] px-[16px] text-[12px] font-normal leading-normal text-white placeholder:text-[#71717a] focus:border-[#f59e0b73] focus:outline-none"
              />

              {feedback && (
                <p
                  className={`text-[11px] font-medium ${
                    feedback.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={sending || !tagInput.trim()}
                className="btn-gold-3d flex h-[48px] w-full items-center justify-center px-[18px] text-[14px] font-bold leading-normal disabled:opacity-50"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'إرسال طلب صداقة'
                )}
              </button>
            </form>

            <div className="h-px w-full bg-[#ffffff14]" />

            {/* Incoming Pending Requests */}
            <div className="flex flex-col gap-[10px]">
              <h3 className="tabular-nums text-[13px] font-bold leading-normal text-[#fde68a]">
                طلبات الصداقة ({incomingRequests.length})
              </h3>

              {incomingRequests.length === 0 ? (
                <p className="rounded-[14px] border border-[#ffffff14] bg-[#ffffff0a] p-[12px] text-center text-[11px] text-[#71717a]">
                  لا توجد طلبات صداقة معلّقة حالياً.
                </p>
              ) : (
                <div className="flex max-h-[192px] flex-col gap-[8px] overflow-y-auto">
                  {incomingRequests.map(({ friendshipId, requester }) => (
                    <div
                      key={friendshipId}
                      className="flex h-[60px] items-center justify-between gap-[8px] rounded-[14px] border border-[#ffffff14] bg-[#ffffff0a] py-[8px] pr-[12px] pl-[10px]"
                    >
                      <div className="flex min-w-0 items-center gap-[10px]">
                        <Avatar avatarId={requester.avatar_id} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-bold leading-normal text-white">
                            {requester.nickname}
                          </p>
                          <code
                            dir="ltr"
                            className="tabular-nums block text-[11px] font-normal leading-normal text-[#71717a]"
                          >
                            {requester.tag}
                          </code>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-[6px]">
                        <button
                          type="button"
                          disabled={actingId === friendshipId}
                          onClick={() => handleAccept(friendshipId)}
                          className="rounded-full border border-[#10b98180] bg-[#10b9812e] px-[10px] py-[6px] text-[11px] font-bold leading-normal text-[#6ee7b7] transition hover:bg-[#10b98145]"
                        >
                          ✓ قبول
                        </button>
                        <button
                          type="button"
                          disabled={actingId === friendshipId}
                          onClick={() => handleReject(friendshipId)}
                          className="rounded-full border border-[#ffffff1f] bg-[#ffffff0f] px-[10px] py-[6px] text-[11px] font-medium leading-normal text-[#a1a1aa] transition hover:bg-white/15"
                        >
                          ✕ رفض
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
