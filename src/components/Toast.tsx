import checkToastIcon from '../assets/icons/check-toast.svg';

export type ToastType = 'success' | 'info' | 'error';

export interface ToastProps {
  message?: string;
  type?: ToastType;
  className?: string;
}

export function Toast({
  message = 'تم نسخ الرمز',
  type = 'success',
  className = '',
}: ToastProps) {
  const classes = ['suhba-toast', `suhba-toast--${type}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} role="status" aria-live="polite">
      {type === 'success' && (
        <img
          src={checkToastIcon}
          alt=""
          width={13}
          height={13}
          aria-hidden="true"
          className="suhba-toast__icon"
        />
      )}
      <span className="suhba-toast__text">{message}</span>
    </div>
  );
}

export default Toast;
