import React, { useMemo, memo, useState, useCallback } from 'react';
import { toAbsoluteUrl } from '@/services/api';
import { useAuth } from '@/hooks/useAuth';
import ImagePreviewModal from './ImagePreviewModal';
import { Maximize2 } from 'lucide-react';

const ImageTile = memo(({ image, index, className = '', overlayCount = 0, onOpen }) => {
  const [loaded, setLoaded] = useState(false);
  const url = toAbsoluteUrl(image.attachment.fileUrl);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen(index, e.currentTarget.getBoundingClientRect());
      }}
      className={`group/img relative overflow-hidden bg-surface-subtle cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
      aria-label={image.attachment.fileName || `View image ${index + 1}`}
    >
      {!loaded && <div className="absolute inset-0 animate-pulse bg-muted/70" />}
      <img
        src={url}
        alt={image.attachment.fileName || 'Image attachment'}
        className={`w-full h-full object-cover transition-all duration-300 group-hover/img:scale-[1.03] ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
      />

      {/* Subtle hover affordance */}
      {overlayCount === 0 && (
        <div className="pointer-events-none absolute inset-0 bg-black/0 group-hover/img:bg-black/15 transition-colors flex items-end justify-end p-2">
          <span className="opacity-0 group-hover/img:opacity-100 transition-opacity rounded-full bg-black/55 backdrop-blur-sm text-white p-1.5 shadow-sm">
            <Maximize2 className="h-3.5 w-3.5" />
          </span>
        </div>
      )}

      {/* +N remaining count badge on 4th tile */}
      {overlayCount > 0 && (
        <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex items-center justify-center">
          <span className="text-white text-xl font-bold tracking-tight">+{overlayCount}</span>
        </div>
      )}
    </button>
  );
});

ImageTile.displayName = 'ImageTile';

const SimpleLightboxGallery = memo(({ images, isBatch = false, onDelete, onPreviewChange }) => {
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id;
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [sourceRect, setSourceRect] = useState(null);
  const [singleLoaded, setSingleLoaded] = useState(false);

  const validImages = useMemo(() => {
    return (images || []).filter(
      (img) => img && img.attachment && img.attachment.fileType === 'image' && img.attachment.fileUrl
    );
  }, [images]);

  const handleOpen = useCallback(
    (index, rect) => {
      setSourceRect(rect || null);
      setPreviewIndex(index);
      setPreviewOpen(true);
      onPreviewChange?.(true);
    },
    [onPreviewChange]
  );

  const handleClose = useCallback(() => {
    setPreviewOpen(false);
    onPreviewChange?.(false);
  }, [onPreviewChange]);

  if (validImages.length === 0) return null;

  const count = validImages.length;

  // Single image layout
  if (!isBatch || count === 1) {
    const image = validImages[0];
    const url = toAbsoluteUrl(image.attachment.fileUrl);
    return (
      <>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleOpen(0, e.currentTarget.getBoundingClientRect());
          }}
          className="group/img relative block w-full max-w-[280px] sm:max-w-[320px] rounded-2xl overflow-hidden border border-border/50 bg-surface-subtle shadow-soft cursor-pointer active:scale-[0.985] transition-transform"
          aria-label={image.attachment.fileName || 'View image'}
        >
          {!singleLoaded && <div className="w-60 h-44 animate-pulse bg-muted/70" />}
          <img
            src={url}
            alt={image.attachment.fileName || 'Image'}
            className={`w-full max-h-[340px] object-cover transition-all duration-300 group-hover/img:scale-[1.02] ${
              singleLoaded ? 'opacity-100' : 'opacity-0 absolute inset-0'
            }`}
            loading="lazy"
            decoding="async"
            onLoad={() => setSingleLoaded(true)}
          />
          <div className="pointer-events-none absolute inset-0 bg-black/0 group-hover/img:bg-black/15 transition-colors flex items-end justify-end p-2.5">
            <span className="opacity-0 group-hover/img:opacity-100 transition-opacity rounded-full bg-black/55 backdrop-blur-sm text-white p-1.5 shadow-sm">
              <Maximize2 className="h-3.5 w-3.5" />
            </span>
          </div>
        </button>

        <ImagePreviewModal
          images={validImages}
          initialIndex={previewIndex}
          isOpen={previewOpen}
          onClose={handleClose}
          onDelete={onDelete}
          currentUserId={currentUserId}
          sourceRect={sourceRect}
        />
      </>
    );
  }

  // Multi-image responsive collage (2, 3, 4, or 5+)
  const visibleImages = validImages.slice(0, 4);
  const extraCount = count > 4 ? count - 4 : 0;

  return (
    <>
      <div className="w-[250px] sm:w-[300px] rounded-2xl overflow-hidden border border-border/50 bg-card shadow-soft">
        {count === 2 && (
          <div className="grid grid-cols-2 gap-0.5 h-[180px] sm:h-[200px]">
            {visibleImages.map((img, idx) => (
              <ImageTile key={img._id || idx} image={img} index={idx} onOpen={handleOpen} />
            ))}
          </div>
        )}

        {count === 3 && (
          <div className="grid grid-cols-2 grid-rows-2 gap-0.5 h-[220px] sm:h-[250px]">
            <ImageTile
              image={visibleImages[0]}
              index={0}
              className="row-span-2"
              onOpen={handleOpen}
            />
            <ImageTile image={visibleImages[1]} index={1} onOpen={handleOpen} />
            <ImageTile image={visibleImages[2]} index={2} onOpen={handleOpen} />
          </div>
        )}

        {count >= 4 && (
          <div className="grid grid-cols-2 grid-rows-2 gap-0.5 h-[230px] sm:h-[260px]">
            {visibleImages.map((img, idx) => (
              <ImageTile
                key={img._id || idx}
                image={img}
                index={idx}
                overlayCount={idx === 3 ? extraCount : 0}
                onOpen={handleOpen}
              />
            ))}
          </div>
        )}
      </div>

      <ImagePreviewModal
        images={validImages}
        initialIndex={previewIndex}
        isOpen={previewOpen}
        onClose={handleClose}
        onDelete={onDelete}
        currentUserId={currentUserId}
        sourceRect={sourceRect}
      />
    </>
  );
});

SimpleLightboxGallery.displayName = 'SimpleLightboxGallery';

export default SimpleLightboxGallery;
