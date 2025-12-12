import React, { useMemo, memo, useState, useRef, useEffect, useCallback } from 'react';
import { toAbsoluteUrl } from '@/services/api';
import { useAuth } from '@/hooks/useAuth';
import ImagePreviewModal from './ImagePreviewModal';
import Stack from './Stack';

// Hook to detect reduced motion preference
const useReducedMotion = () => {
  const [reduced, setReduced] = useState(false);
  
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mediaQuery.matches);
    
    const handler = (e) => setReduced(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);
  
  return reduced;
};

const SimpleLightboxGallery = memo(({ images, isOwn, currentMessage, isBatch = false, onDelete, onPreviewChange }) => {
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id;
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [sourceRect, setSourceRect] = useState(null);
  const imageRef = useRef(null);
  const stackRef = useRef(null);
  
  // Performance optimizations
  const prefersReducedMotion = useReducedMotion();
  
  // Responsive size for stack
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);
  
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Notify parent when preview state changes
  const handlePreviewOpen = (index, rect) => {
    setSourceRect(rect);
    setPreviewIndex(index);
    setPreviewOpen(true);
    onPreviewChange?.(true);
  };

  const handlePreviewClose = () => {
    setPreviewOpen(false);
    onPreviewChange?.(false);
  };

  // All valid images for the preview
  const validImages = useMemo(() => {
    return images.filter(img => 
      img && 
      img.attachment && 
      img.attachment.fileType === 'image' &&
      img.attachment.fileUrl
    );
  }, [images]);

  if (validImages.length === 0) return null;

  // Capture source element position for animation
  const handleClick = (index, event) => {
    let rect = null;
    
    // Get the clicked element's bounding rect
    if (event?.currentTarget) {
      rect = event.currentTarget.getBoundingClientRect();
    } else if (imageRef.current) {
      rect = imageRef.current.getBoundingClientRect();
    } else if (stackRef.current) {
      rect = stackRef.current.getBoundingClientRect();
    }
    
    handlePreviewOpen(index, rect);
  };

  // Convert images to Stack format
  const stackImages = useMemo(() => {
    return validImages.map((img, index) => ({
      id: img._id || img.id || index,
      img: toAbsoluteUrl(img.attachment.fileUrl)
    }));
  }, [validImages]);

  // Render Stack for batched images (2+ images)
  const renderStackBatch = () => {
    // Responsive sizes: smaller on mobile, larger on desktop
    const stackMaxSize = isMobile 
      ? { width: 120, height: 160 } 
      : { width: 180, height: 240 };
    
    return (
      <div ref={stackRef} className={`relative ${isOwn ? 'pl-2 sm:pl-4' : 'pr-2 sm:pr-4'}`}>
        <Stack
          randomRotation={true}
          sensitivity={isMobile ? 80 : 120}
          sendToBackOnClick={true}
          maxSize={stackMaxSize}
          cardsData={stackImages}
          onImageClick={(index) => {
            const rect = stackRef.current?.getBoundingClientRect();
            handlePreviewOpen(index, rect);
          }}
        />
      </div>
    );
  };

  // Handle close - modal handles its own animation, we just need to sync visibility
  const handleClose = () => {
    // Modal already animated back to thumbnail position
    // Just close and show thumbnail
    handlePreviewClose();
  };

  // Render single image
  const renderSingleImage = () => {
    const image = validImages[0];
    return (
      <div 
        ref={imageRef}
        className={`rounded-2xl overflow-hidden cursor-pointer w-full shadow-lg ${
          prefersReducedMotion ? '' : 'active:scale-[0.98] transition-transform duration-150'
        }`}
        style={{ opacity: previewOpen ? 0 : 1 }}
        onClick={(e) => handleClick(0, e)}
      >
        <img
          src={toAbsoluteUrl(image.attachment.fileUrl)}
          alt={image.attachment.fileName || 'Image'}
          className="w-full h-auto object-cover"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.target.style.backgroundColor = '#f8fafc';
          }}
        />
      </div>
    );
  };

  // Container fits parent - no fixed width, just 100%
  return (
    <>
      <div className="w-full">
        {/* Visible content - Stack for batch (2+), single image for individual */}
        {isBatch && validImages.length > 1 ? renderStackBatch() : renderSingleImage()}
      </div>

      {/* Premium Cinematic Image Preview Modal with expand/collapse animation */}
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
