import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

/**
 * SlideOver
 * A generic slide-over panel with overlay.
 *
 * Props:
 * - open: boolean
 * - onClose: () => void
 * - side: 'right' | 'left' | 'bottom' (default: 'right')
 * - width: Tailwind width classes for panel (default: 'w-full sm:w-[420px] md:w-[520px]')
 * - className: extra classes for panel container
 * - overlayClassName: extra classes for overlay
 * - children: panel content
 */
const SlideOver = ({
  open,
  onClose,
  side = 'right',
  width = 'w-full sm:w-[420px] md:w-[520px]',
  className = '',
  overlayClassName = '',
  children,
  showClose = true,
  title,
  description,
}) => {
  const [isRtl, setIsRtl] = useState(document.documentElement.dir === 'rtl');

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    if (open) document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  // Watch for RTL changes
  useEffect(() => {
    const checkRtl = () => setIsRtl(document.documentElement.dir === 'rtl');
    const observer = new MutationObserver(checkRtl);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    return () => observer.disconnect();
  }, []);

  // Panel transform classes based on side (RTL-aware)
  const sideClasses = {
    right: open ? 'translate-x-0' : (isRtl ? '-translate-x-full' : 'translate-x-full'),
    left: open ? 'translate-x-0' : (isRtl ? 'translate-x-full' : '-translate-x-full'),
    bottom: open ? 'translate-y-0' : 'translate-y-full',
  };

  const positionClasses = {
    right: `${isRtl ? 'left-0' : 'right-0'} top-0 h-full`,
    left: `${isRtl ? 'right-0' : 'left-0'} top-0 h-full`,
    bottom: 'left-0 bottom-0 w-full',
  };

  const sizeClasses = side === 'bottom' ? 'w-full max-h-[92vh] rounded-t-2xl' : `${width}`;

  return (
    <div
      inert={!open ? '' : undefined}
      className={`fixed inset-0 z-[70] pointer-events-none ${open ? '' : ''}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Overlay */}
      <div
        className={`absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        } ${overlayClassName}`}
        onClick={onClose}
        role="button"
        aria-label="Close overlay"
        tabIndex={-1}
        style={{ pointerEvents: open ? 'auto' : 'none' }}
      />

      {/* Panel */}
      <div
        className={`absolute ${positionClasses[side]} ${sizeClasses} bg-card/95 supports-[backdrop-filter]:bg-card/80 backdrop-blur-lg border-s border-border shadow-2xl pointer-events-auto transform transition-transform duration-300 ease-out ${
          sideClasses[side]
        } ${className}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          // Safe-area support for bottom sheet
          paddingBottom: side === 'bottom' ? 'max(env(safe-area-inset-bottom), 1rem)' : undefined,
        }}
      >
        <div className="flex items-start justify-between p-4 border-b border-border sticky top-0 bg-card/80 backdrop-blur z-10">
          <div className="min-w-0">
            {title && <h3 className="text-base sm:text-lg font-semibold truncate">{title}</h3>}
            {description && (
              <p className="text-xs sm:text-sm text-muted-foreground truncate mt-1">{description}</p>
            )}
          </div>
          {showClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground"
              aria-label="Close panel"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="overflow-y-auto max-h-[calc(100%-3.25rem)]">
          {children}
        </div>
      </div>
    </div>
  );
};

export default SlideOver;
