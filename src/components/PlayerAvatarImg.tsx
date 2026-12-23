import { useState, type CSSProperties, type ReactNode } from 'react';

export interface PlayerAvatarImgProps {
  src?: string | null;
  alt: string;
  fallback: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function PlayerAvatarImg({
  src,
  alt,
  fallback,
  className,
  style,
}: PlayerAvatarImgProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleanSrc = typeof src === 'string' ? src.trim() : '';

  if (!cleanSrc || failedSrc === cleanSrc) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(cleanSrc)}
      className={className}
      style={
        className
          ? style
          : {
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: '50%',
              display: 'block',
              ...style,
            }
      }
    />
  );
}

export default PlayerAvatarImg;
