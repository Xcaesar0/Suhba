import { useEffect, useRef } from 'react';
import closeAuthIcon from '../../assets/icons/close-auth.svg';
import chevronLeftIcon from '../../assets/icons/chevron-left-rtl.svg';
import uploadImageIcon from '../../assets/icons/upload-image.svg';
import googleSyncIcon from '../../assets/icons/google-sync.svg';
import trashPhotoIcon from '../../assets/icons/trash-photo.svg';
import userIcon from '../../assets/icons/user.svg';

export interface EditPhotoSheetProps {
  open: boolean;
  isGuest: boolean;
  initial: string;
  avatarUrl?: string | null;
  hasPhoto?: boolean;
  uploading?: boolean;
  onClose: () => void;
  onUploadDevice: () => void;
  onFileSelected?: (file: File) => void;
  onSyncGoogle?: () => void;
  onRemovePhoto: () => void;
}

export function EditPhotoSheet({
  open,
  isGuest,
  initial,
  avatarUrl,
  uploading = false,
  onClose,
  onUploadDevice,
  onFileSelected,
  onSyncGoogle,
  onRemovePhoto,
}: EditPhotoSheetProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="auth-backdrop"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="photo-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-sheet-title"
      >
        <div className="photo-sheet__handle-wrap" aria-hidden="true">
          <span className="photo-sheet__handle" />
        </div>

        <div className="photo-sheet__header">
          <h2 id="photo-sheet-title" className="photo-sheet__title">
            تغيير الصورة
          </h2>
          <button
            type="button"
            className="photo-sheet__close rim-button"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <img src={closeAuthIcon} alt="" width={15} height={15} aria-hidden="true" />
          </button>
        </div>

        <div
          className={`photo-sheet__avatar-ring ${isGuest ? 'rim-subtle' : 'photo-sheet__avatar-ring--emerald'}`}
        >
          <div className={`photo-sheet__avatar ${isGuest ? 'photo-sheet__avatar--guest' : ''}`}>
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt=""
                referrerPolicy="no-referrer"
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
              />
            ) : isGuest ? (
              <img src={userIcon} alt="" width={30} height={30} aria-hidden="true" />
            ) : (
              <span className="photo-sheet__avatar-letter">{initial}</span>
            )}
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file && onFileSelected) onFileSelected(file);
          }}
        />

        {/* Options Card — Per note 63:718, Guest sees upload + remove only (NO Google sync) */}
        <div className="photo-sheet__options rim-card">
          <button
            type="button"
            className="photo-sheet__option"
            disabled={uploading}
            onClick={() => {
              if (uploading) return;
              if (onFileSelected) fileInputRef.current?.click();
              else onUploadDevice();
            }}
          >
            <span className="photo-sheet__option-main">
              <span className="photo-sheet__option-badge rim-emerald" aria-hidden="true">
                <img src={uploadImageIcon} alt="" width={16} height={16} />
              </span>
              <span className="photo-sheet__option-label">
                {uploading ? 'جارٍ رفع الصورة...' : 'رفع صورة من الجهاز'}
              </span>
            </span>
            <img
              src={chevronLeftIcon}
              alt=""
              width={15}
              height={15}
              aria-hidden="true"
              className="photo-sheet__chevron"
            />
          </button>

          {!isGuest && (
            <>
              <div className="vote-hairline" aria-hidden="true" />
              <button
                type="button"
                className="photo-sheet__option"
                disabled={uploading}
                onClick={() => {
                  if (!uploading) onSyncGoogle?.();
                }}
              >
                <span className="photo-sheet__option-main">
                  <span className="photo-sheet__option-badge photo-sheet__option-badge--google rim-subtle" aria-hidden="true">
                    <img src={googleSyncIcon} alt="" width={16} height={16} />
                  </span>
                  <span className="photo-sheet__option-copy">
                    <span className="photo-sheet__option-label">مزامنة من حساب Google</span>
                    <span className="photo-sheet__option-sub">استخدام صورة حسابك الحالية</span>
                  </span>
                </span>
                <img
                  src={chevronLeftIcon}
                  alt=""
                  width={15}
                  height={15}
                  aria-hidden="true"
                  className="photo-sheet__chevron"
                />
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          className="photo-sheet__remove"
          disabled={uploading}
          onClick={() => {
            if (!uploading) onRemovePhoto();
          }}
        >
          <img src={trashPhotoIcon} alt="" width={15} height={15} aria-hidden="true" />
          <span>حذف الصورة الحالية</span>
        </button>
      </div>
    </div>
  );
}

export default EditPhotoSheet;
