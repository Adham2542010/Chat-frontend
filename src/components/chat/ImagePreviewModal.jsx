import React, { useEffect, useRef, useCallback, useState, memo, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight, Download, Trash2 } from 'lucide-react';
import { toAbsoluteUrl } from '@/services/api';

// Detect if device prefers reduced motion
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

// Detect low-end device for performance optimization
const useIsLowEndDevice = () => {
  const [isLowEnd, setIsLowEnd] = useState(false);
  
  useEffect(() => {
    const cores = navigator.hardwareConcurrency || 4;
    const memory = navigator.deviceMemory || 4;
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    setIsLowEnd(cores < 4 || memory < 4 || (isMobile && cores < 6));
  }, []);
  
  return isLowEnd;
};

const ImagePreviewModal = memo(({ 
  images: initialImages, 
  initialIndex = 0, 
  isOpen, 
  onClose, 
  onDelete, 
  currentUserId,
  sourceRect
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [showControls, setShowControls] = useState(false);
  const containerRef = useRef(null);
  const imageWrapperRef = useRef(null);
  const lastTap = useRef(0);
  const dragState = useRef({ startY: 0, startX: 0, currentY: 0, isDragging: false });
  const isAnimating = useRef(false);
  const hasOpened = useRef(false);
  
  // Performance optimization for weak devices
  const prefersReducedMotion = useReducedMotion();
  const isLowEndDevice = useIsLowEndDevice();
  const shouldReduceAnimations = prefersReducedMotion || isLowEndDevice;
  const animationDuration = shouldReduceAnimations ? '0.15s' : '0.3s';

  const images = initialImages || [];
  const currentImage = images[currentIndex];
  const imageUrl = currentImage?.attachment?.fileUrl ? toAbsoluteUrl(currentImage.attachment.fileUrl) : null;

  // Calculate transforms - scale should match thumbnail to modal image size ratio
  const getSourceTransform = useCallback(() => {
    if (!sourceRect) return { x: 0, y: 0, scale: 1 };
    
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const thumbCenterX = sourceRect.left + sourceRect.width / 2;
    const thumbCenterY = sourceRect.top + sourceRect.height / 2;
    const screenCenterX = viewportW / 2;
    const screenCenterY = viewportH / 2;
    
    // The modal image will be displayed at max 92vw x 85vh
    // We need to calculate what size it will actually be
    // For now, use thumbnail width as the target scale reference
    // Scale = thumbnail size / modal image size
    // Since modal image fills most of screen, use thumbnail width ratio
    const thumbSize = Math.max(sourceRect.width, sourceRect.height);
    const modalSize = Math.min(viewportW * 0.92, viewportH * 0.85);
    const scale = thumbSize / modalSize;
    
    return {
      x: thumbCenterX - screenCenterX,
      y: thumbCenterY - screenCenterY,
      scale: Math.max(scale, 0.15) // Minimum scale to prevent too small
    };
  }, [sourceRect]);

  // Opening animation
  useEffect(() => {
    if (!isOpen || !imageWrapperRef.current || !containerRef.current) return;
    
    const wrapper = imageWrapperRef.current;
    const container = containerRef.current;
    const source = getSourceTransform();
    
    // Set initial state (at thumbnail position)
    wrapper.style.transition = 'none';
    wrapper.style.transform = `translate(${source.x}px, ${source.y}px) scale(${source.scale})`;
    wrapper.style.opacity = '1';
    wrapper.style.borderRadius = '16px';
    container.style.transition = 'none';
    container.style.backgroundColor = 'rgba(0,0,0,0)';
    
    // Force reflow
    wrapper.offsetHeight;
    
    // Animate to center - use faster animations for reduced motion preference
    isAnimating.current = true;
    wrapper.style.transition = `transform ${animationDuration} cubic-bezier(0.4, 0, 0.2, 1), border-radius ${animationDuration} ease`;
    wrapper.style.transform = 'translate(0, 0) scale(1)';
    wrapper.style.borderRadius = '12px';
    container.style.transition = `background-color ${animationDuration} ease`;
    container.style.backgroundColor = 'rgba(0,0,0,0.95)';
    
    const timer = setTimeout(() => {
      isAnimating.current = false;
      hasOpened.current = true;
    }, 300);
    
    return () => clearTimeout(timer);
  }, [isOpen, getSourceTransform]);

  // Reset on open
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      setShowControls(false);
      hasOpened.current = false;
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen, initialIndex]);

  // Keyboard
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') animateClose();
      if (e.key === 'ArrowLeft' && currentIndex > 0) setCurrentIndex(i => i - 1);
      if (e.key === 'ArrowRight' && currentIndex < images.length - 1) setCurrentIndex(i => i + 1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, currentIndex, images.length]);

  // Animate close - back to thumbnail position (no fade, just scale and move)
  // Optimized for weak devices with faster/simpler animations
  const animateClose = useCallback(() => {
    if (isAnimating.current || !imageWrapperRef.current || !containerRef.current) {
      onClose();
      return;
    }
    
    const wrapper = imageWrapperRef.current;
    const container = containerRef.current;
    const source = getSourceTransform();
    
    isAnimating.current = true;
    
    // Use faster, simpler animations for weak devices
    const duration = shouldReduceAnimations ? '0.15s' : '0.3s';
    const easing = shouldReduceAnimations ? 'ease-out' : 'cubic-bezier(0.4, 0, 0.2, 1)';
    
    // Animate back to source position - keep opacity at 1, only transform
    wrapper.style.transition = `transform ${duration} ${easing}, border-radius ${duration} ease`;
    wrapper.style.transform = `translate(${source.x}px, ${source.y}px) scale(${source.scale})`;
    wrapper.style.opacity = '1'; // Keep visible!
    wrapper.style.borderRadius = '16px';
    container.style.transition = `background-color ${duration} ease`;
    container.style.backgroundColor = 'rgba(0,0,0,0)';
    
    const closeDelay = shouldReduceAnimations ? 150 : 300;
    setTimeout(() => {
      isAnimating.current = false;
      onClose();
    }, closeDelay);
  }, [onClose, getSourceTransform, shouldReduceAnimations]);

  // Pointer handlers for drag (vertical = close, horizontal = switch images)
  const handlePointerDown = useCallback((e) => {
    if (e.target.closest('button') || isAnimating.current) return;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
    const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
    dragState.current = { 
      startY: clientY, 
      startX: clientX, 
      currentY: 0, 
      currentX: 0,
      isDragging: false,
      direction: null // 'vertical' or 'horizontal'
    };
  }, []);

  const handlePointerMove = useCallback((e) => {
    if (!dragState.current.startY || isAnimating.current) return;
    
    const clientY = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
    const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
    const deltaY = clientY - dragState.current.startY;
    const deltaX = clientX - dragState.current.startX;
    
    // Determine direction on first significant movement
    if (!dragState.current.direction && (Math.abs(deltaY) > 10 || Math.abs(deltaX) > 10)) {
      dragState.current.direction = Math.abs(deltaX) > Math.abs(deltaY) ? 'horizontal' : 'vertical';
      dragState.current.isDragging = true;
    }
    
    if (!dragState.current.isDragging || !imageWrapperRef.current || !containerRef.current) return;
    
    dragState.current.currentY = deltaY;
    dragState.current.currentX = deltaX;
    
    if (dragState.current.direction === 'horizontal' && images.length > 1) {
      // Horizontal swipe - move image left/right
      imageWrapperRef.current.style.transition = 'none';
      imageWrapperRef.current.style.transform = `translateX(${deltaX}px) scale(1)`;
    } else if (dragState.current.direction === 'vertical') {
      // Vertical drag - close gesture
      const progress = Math.min(Math.abs(deltaY) / 250, 1);
      imageWrapperRef.current.style.transition = 'none';
      imageWrapperRef.current.style.transform = `translate(${deltaX * 0.4}px, ${deltaY}px) scale(${1 - progress * 0.15})`;
      imageWrapperRef.current.style.borderRadius = `${12 + progress * 8}px`;
      containerRef.current.style.transition = 'none';
      containerRef.current.style.backgroundColor = `rgba(0,0,0,${0.95 - progress * 0.6})`;
    }
  }, [images.length]);

  const handlePointerUp = useCallback(() => {
    if (isAnimating.current) return;
    
    if (!dragState.current.isDragging) {
      // Tap handling
      const now = Date.now();
      if (now - lastTap.current < 300) {
        lastTap.current = 0;
        // Double tap - could add zoom here
      } else {
        lastTap.current = now;
        setTimeout(() => {
          if (lastTap.current !== 0 && hasOpened.current) {
            setShowControls(s => !s);
          }
        }, 280);
      }
    } else if (dragState.current.direction === 'horizontal' && images.length > 1) {
      // Horizontal swipe - switch images
      const threshold = 50;
      const deltaX = dragState.current.currentX;
      const screenWidth = window.innerWidth;
      
      if (deltaX < -threshold && currentIndex < images.length - 1) {
        // Swipe left - animate out to left, then show next image
        if (imageWrapperRef.current) {
          imageWrapperRef.current.style.transition = 'transform 0.2s ease-out, opacity 0.2s ease-out';
          imageWrapperRef.current.style.transform = `translateX(${-screenWidth}px) scale(0.9)`;
          imageWrapperRef.current.style.opacity = '0';
        }
        setTimeout(() => {
          setCurrentIndex(i => i + 1);
          if (imageWrapperRef.current) {
            // Reset from right side
            imageWrapperRef.current.style.transition = 'none';
            imageWrapperRef.current.style.transform = `translateX(${screenWidth}px) scale(0.9)`;
            imageWrapperRef.current.style.opacity = '0';
            // Force reflow
            imageWrapperRef.current.offsetHeight;
            // Animate in from right
            imageWrapperRef.current.style.transition = 'transform 0.2s ease-out, opacity 0.2s ease-out';
            imageWrapperRef.current.style.transform = 'translate(0, 0) scale(1)';
            imageWrapperRef.current.style.opacity = '1';
          }
        }, 200);
      } else if (deltaX > threshold && currentIndex > 0) {
        // Swipe right - animate out to right, then show previous image
        if (imageWrapperRef.current) {
          imageWrapperRef.current.style.transition = 'transform 0.2s ease-out, opacity 0.2s ease-out';
          imageWrapperRef.current.style.transform = `translateX(${screenWidth}px) scale(0.9)`;
          imageWrapperRef.current.style.opacity = '0';
        }
        setTimeout(() => {
          setCurrentIndex(i => i - 1);
          if (imageWrapperRef.current) {
            // Reset from left side
            imageWrapperRef.current.style.transition = 'none';
            imageWrapperRef.current.style.transform = `translateX(${-screenWidth}px) scale(0.9)`;
            imageWrapperRef.current.style.opacity = '0';
            // Force reflow
            imageWrapperRef.current.offsetHeight;
            // Animate in from left
            imageWrapperRef.current.style.transition = 'transform 0.2s ease-out, opacity 0.2s ease-out';
            imageWrapperRef.current.style.transform = 'translate(0, 0) scale(1)';
            imageWrapperRef.current.style.opacity = '1';
          }
        }, 200);
      } else {
        // Snap back to center (didn't swipe far enough)
        if (imageWrapperRef.current) {
          imageWrapperRef.current.style.transition = 'transform 0.25s ease-out';
          imageWrapperRef.current.style.transform = 'translate(0, 0) scale(1)';
        }
      }
    } else if (dragState.current.direction === 'vertical' && Math.abs(dragState.current.currentY) > 80) {
      // Vertical drag enough - close
      animateClose();
    } else {
      // Snap back to center
      if (imageWrapperRef.current && containerRef.current) {
        imageWrapperRef.current.style.transition = 'transform 0.25s ease-out, border-radius 0.25s ease';
        imageWrapperRef.current.style.transform = 'translate(0, 0) scale(1)';
        imageWrapperRef.current.style.borderRadius = '12px';
        containerRef.current.style.transition = 'background-color 0.25s ease';
        containerRef.current.style.backgroundColor = 'rgba(0,0,0,0.95)';
      }
    }
    
    dragState.current = { startY: 0, startX: 0, currentY: 0, isDragging: false };
  }, [animateClose, currentIndex, images.length]);

  const handleDownload = useCallback((e) => {
    e.stopPropagation();
    if (!imageUrl) return;
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = currentImage?.attachment?.fileName || 'image';
    link.click();
  }, [imageUrl, currentImage]);

  const handleDelete = useCallback((e) => {
    e.stopPropagation();
    if (!currentImage || !onDelete) return;
    const messageId = currentImage._id || currentImage.id;
    if (!messageId) return;
    
    if (images.length === 1) {
      onDelete(messageId);
      animateClose();
    } else {
      onDelete(messageId);
      if (currentIndex >= images.length - 1) setCurrentIndex(i => Math.max(0, i - 1));
    }
  }, [currentImage, onDelete, images.length, currentIndex, animateClose]);

  const isOwnImage = useCallback(() => {
    if (!currentUserId || !currentImage) return false;
    const senderId = typeof currentImage.sender === 'string' 
      ? currentImage.sender 
      : (currentImage.sender?._id || currentImage.sender?.id);
    return senderId === currentUserId;
  }, [currentImage, currentUserId]);

  if (!isOpen || !imageUrl) return null;

  return createPortal(
    <div 
      ref={containerRef}
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{ touchAction: 'none', backgroundColor: 'rgba(0,0,0,0)' }}
      onMouseDown={handlePointerDown}
      onMouseMove={handlePointerMove}
      onMouseUp={handlePointerUp}
      onMouseLeave={handlePointerUp}
      onTouchStart={handlePointerDown}
      onTouchMove={handlePointerMove}
      onTouchEnd={handlePointerUp}
    >
      {/* Top controls */}
      <div 
        className={`absolute top-0 left-0 right-0 z-30 p-4 flex justify-between items-center bg-gradient-to-b from-black/70 to-transparent transition-all duration-200 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={e => e.stopPropagation()}
      >
        <div>
          {images.length > 1 && (
            <span className="text-white text-sm bg-white/15 px-3 py-1.5 rounded-full backdrop-blur-sm">
              {currentIndex + 1} / {images.length}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={handleDownload} className="p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 backdrop-blur-sm">
            <Download className="w-5 h-5" />
          </button>
          {isOwnImage() && onDelete && (
            <button onClick={handleDelete} className="p-2.5 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 backdrop-blur-sm">
              <Trash2 className="w-5 h-5" />
            </button>
          )}
          <button onClick={(e) => { e.stopPropagation(); animateClose(); }} className="p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 backdrop-blur-sm">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Navigation */}
      {images.length > 1 && (
        <>
          {currentIndex > 0 && (
            <button 
              onClick={(e) => { e.stopPropagation(); setCurrentIndex(i => i - 1); }}
              className={`absolute left-3 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-black/50 text-white backdrop-blur-sm transition-opacity duration-200 ${showControls ? 'opacity-90 hover:opacity-100' : 'opacity-0 pointer-events-none'}`}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}
          {currentIndex < images.length - 1 && (
            <button 
              onClick={(e) => { e.stopPropagation(); setCurrentIndex(i => i + 1); }}
              className={`absolute right-3 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-black/50 text-white backdrop-blur-sm transition-opacity duration-200 ${showControls ? 'opacity-90 hover:opacity-100' : 'opacity-0 pointer-events-none'}`}
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </>
      )}

      {/* Image wrapper - this is what animates */}
      <div
        ref={imageWrapperRef}
        className="overflow-hidden"
        style={{ 
          borderRadius: '16px',
          opacity: 1,
        }}
      >
        <img
          src={imageUrl}
          alt={currentImage?.attachment?.fileName || 'Image'}
          className="max-w-[92vw] max-h-[85vh] object-contain select-none"
          style={{ pointerEvents: 'none' }}
          draggable={false}
        />
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div 
          className={`absolute bottom-0 left-0 right-0 z-30 p-4 flex justify-center gap-2 overflow-x-auto bg-gradient-to-t from-black/70 to-transparent transition-all duration-200 scrollbar-hide ${
            showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={e => e.stopPropagation()}
        >
          {images.map((img, idx) => (
            <button
              key={img._id || img.id || idx}
              onClick={() => setCurrentIndex(idx)}
              className={`w-12 h-12 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all duration-150 ${
                idx === currentIndex ? 'border-white scale-110' : 'border-white/30 opacity-60 hover:opacity-90'
              }`}
            >
              <img src={toAbsoluteUrl(img.attachment.fileUrl)} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
});

ImagePreviewModal.displayName = 'ImagePreviewModal';

export default ImagePreviewModal;
