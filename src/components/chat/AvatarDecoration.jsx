import React, { memo } from 'react';
import { getDecorationUrl, loadedDecorationCache } from '@/services/api';

/**
 * AvatarDecoration - Avatar decoration overlay served from Cloudinary.
 * Place directly inside a `relative` container matching the avatar circle's exact size.
 * The image is drawn as soon as the first bytes arrive (no fade-in wait), so it
 * appears together with the avatar.
 */
const AvatarDecoration = memo(
  ({ decorationId, className = '', scale = 1.22 }) => {
    const url = getDecorationUrl(decorationId);

    if (!decorationId || !url) return null;

    return (
      <div
        className={`absolute inset-0 flex items-center justify-center pointer-events-none z-10 ${className}`}
        style={{ transform: `scale(${scale})` }}
      >
        <img
          src={url}
          alt=""
          className="w-full h-full object-contain"
          loading="eager"
          decoding="async"
          draggable="false"
          onLoad={() => {
            loadedDecorationCache.add(url);
          }}
        />
      </div>
    );
  },
  (prev, next) =>
    prev.decorationId === next.decorationId &&
    prev.scale === next.scale
);

AvatarDecoration.displayName = 'AvatarDecoration';

export default AvatarDecoration;
