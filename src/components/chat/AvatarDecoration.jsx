import React, { useState, useEffect, memo, useRef } from 'react';
import { getDecorationUrl } from '@/services/api';

// Simple in-memory cache for loaded decorations
const loadedCache = new Set();

/**
 * AvatarDecoration - Simple avatar decoration overlay with lazy loading
 *
 * @param {string} decorationId - The decoration ID (e.g., 'confetti_festive')
 * @param {string} size - Size class: 'sm' (32px), 'md' (48px), 'lg' (64px), 'xl' (96px), '2xl' (128px)
 * @param {string} className - Additional classes for the container
 */
const AvatarDecoration = memo(
  ({ decorationId, size = 'md', className = '' }) => {
    const url = getDecorationUrl(decorationId);
    const containerRef = useRef(null);
    const [isLoaded, setIsLoaded] = useState(() => url && loadedCache.has(url));
    const [shouldLoad, setShouldLoad] = useState(() => url && loadedCache.has(url));

    // Lazy loading with IntersectionObserver
    useEffect(() => {
      if (!url || loadedCache.has(url)) {
        setShouldLoad(true);
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            setShouldLoad(true);
            observer.disconnect();
          }
        },
        { rootMargin: '100px', threshold: 0 }
      );

      if (containerRef.current) {
        observer.observe(containerRef.current);
      }

      return () => observer.disconnect();
    }, [url]);

    if (!decorationId || !url) return null;

    const sizeClasses = {
      sm: 'w-8 h-8',
      md: 'w-12 h-12',
      lg: 'w-16 h-16',
      xl: 'w-24 h-24',
      '2xl': 'w-32 h-32',
    };

    const sizeClass = sizeClasses[size] || sizeClasses.md;

    return (
      <div
        ref={containerRef}
        className={`absolute inset-0 flex items-center justify-center pointer-events-none z-10 ${className}`}
        style={{ transform: 'scale(1.4)' }}
      >
        {shouldLoad && (
          <img
            src={url}
            alt=""
            className={`${sizeClass} object-contain transition-opacity duration-200 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
            loading="lazy"
            decoding="async"
            onLoad={() => {
              loadedCache.add(url);
              setIsLoaded(true);
            }}
          />
        )}
      </div>
    );
  },
  (prev, next) => prev.decorationId === next.decorationId && prev.size === next.size
);

AvatarDecoration.displayName = 'AvatarDecoration';

export default AvatarDecoration;
