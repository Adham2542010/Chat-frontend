import React, { useEffect, useRef, useCallback, useState, memo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { toAbsoluteUrl } from '@/services/api';
import { useToast } from '@/components/ui/toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

const ImagePreviewModal = memo(
  ({ images: initialImages, initialIndex = 0, isOpen, onClose, onDelete, currentUserId }) => {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [showControls, setShowControls] = useState(true);
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [swipeOffset, setSwipeOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const { toast } = useToast();

    const dragRef = useRef({
      active: false,
      startX: 0,
      startY: 0,
      originPanX: 0,
      originPanY: 0,
      axis: null, // 'x' | 'y'
      moved: false,
    });
    const lastTapRef = useRef(0);
    const thumbsRef = useRef(null);

    const images = initialImages || [];
    const currentImage = images[currentIndex];
    const imageUrl = currentImage?.attachment?.fileUrl
      ? toAbsoluteUrl(currentImage.attachment.fileUrl)
      : null;

    const resetTransform = useCallback(() => {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setSwipeOffset({ x: 0, y: 0 });
    }, []);

    useEffect(() => {
      if (isOpen) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCurrentIndex(initialIndex);
        setShowControls(true);
        setConfirmDeleteOpen(false);
        resetTransform();
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
      return () => {
        document.body.style.overflow = '';
      };
    }, [isOpen, initialIndex, resetTransform]);

    const goToIndex = useCallback(
      (nextIdx) => {
        if (nextIdx < 0 || nextIdx >= images.length) return;
        setCurrentIndex(nextIdx);
        resetTransform();
      },
      [images.length, resetTransform]
    );

    const adjustZoom = useCallback((delta) => {
      setZoom((prev) => {
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((prev + delta).toFixed(2))));
        if (next === 1) setPan({ x: 0, y: 0 });
        return next;
      });
    }, []);

    // Keyboard shortcuts
    useEffect(() => {
      if (!isOpen || confirmDeleteOpen) return;
      const handleKey = (e) => {
        if (e.key === 'Escape') onClose();
        else if (e.key === 'ArrowLeft') goToIndex(currentIndex - 1);
        else if (e.key === 'ArrowRight') goToIndex(currentIndex + 1);
        else if (e.key === '+' || e.key === '=') adjustZoom(0.5);
        else if (e.key === '-') adjustZoom(-0.5);
        else if (e.key === '0') resetTransform();
      };
      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, confirmDeleteOpen, currentIndex, goToIndex, onClose, adjustZoom, resetTransform]);

    // Auto-scroll active thumbnail into view
    useEffect(() => {
      if (!thumbsRef.current) return;
      const activeThumb = thumbsRef.current.children[currentIndex];
      activeThumb?.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }, [currentIndex]);

    const handleWheel = useCallback(
      (e) => {
        if (!isOpen) return;
        e.preventDefault();
        adjustZoom(e.deltaY < 0 ? 0.35 : -0.35);
      },
      [isOpen, adjustZoom]
    );

    const handlePointerDown = useCallback(
      (e) => {
        if (confirmDeleteOpen || e.target.closest('button, a')) return;
        const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
        const clientY = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
        dragRef.current = {
          active: true,
          startX: clientX,
          startY: clientY,
          originPanX: pan.x,
          originPanY: pan.y,
          axis: null,
          moved: false,
        };
        setIsDragging(true);
      },
      [confirmDeleteOpen, pan]
    );

    const handlePointerMove = useCallback(
      (e) => {
        if (!dragRef.current.active) return;
        const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
        const clientY = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
        const dx = clientX - dragRef.current.startX;
        const dy = clientY - dragRef.current.startY;

        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
          dragRef.current.moved = true;
        }

        if (zoom > 1) {
          // Pan zoomed image
          setPan({
            x: dragRef.current.originPanX + dx,
            y: dragRef.current.originPanY + dy,
          });
          return;
        }

        if (!dragRef.current.axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
          dragRef.current.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        }

        if (dragRef.current.axis === 'x' && images.length > 1) {
          setSwipeOffset({ x: dx, y: 0 });
        } else if (dragRef.current.axis === 'y') {
          setSwipeOffset({ x: dx * 0.25, y: dy });
        }
      },
      [zoom, images.length]
    );

    const handlePointerUp = useCallback(
      (e) => {
        if (!dragRef.current.active) return;
        const { moved, axis } = dragRef.current;
        dragRef.current.active = false;
        setIsDragging(false);

        if (!moved) {
          // If clicked outside the image itself, close modal
          if (!e.target.closest('[data-preview-image]')) {
            onClose();
            return;
          }

          // Double-tap / double-click toggles zoom
          const now = Date.now();
          if (now - lastTapRef.current < 280) {
            lastTapRef.current = 0;
            if (zoom > 1) resetTransform();
            else setZoom(2.25);
          } else {
            lastTapRef.current = now;
            setShowControls((s) => !s);
          }
          return;
        }

        if (zoom > 1) return;

        if (axis === 'x' && images.length > 1) {
          if (swipeOffset.x < -55 && currentIndex < images.length - 1) {
            goToIndex(currentIndex + 1);
          } else if (swipeOffset.x > 55 && currentIndex > 0) {
            goToIndex(currentIndex - 1);
          } else {
            setSwipeOffset({ x: 0, y: 0 });
          }
        } else if (axis === 'y') {
          if (Math.abs(swipeOffset.y) > 90) {
            onClose();
          } else {
            setSwipeOffset({ x: 0, y: 0 });
          }
        } else {
          setSwipeOffset({ x: 0, y: 0 });
        }
      },
      [zoom, images.length, swipeOffset, currentIndex, goToIndex, onClose, resetTransform]
    );

    const handleDownload = useCallback(
      (e) => {
        e.stopPropagation();
        if (!imageUrl) return;
        const link = document.createElement('a');
        link.href = imageUrl;
        link.download = currentImage?.attachment?.fileName || 'image';
        link.click();
      },
      [imageUrl, currentImage]
    );

    const handleDeleteRequest = useCallback((e) => {
      e.stopPropagation();
      if (!currentImage || !onDelete) return;
      setConfirmDeleteOpen(true);
    }, [currentImage, onDelete]);

    const handleConfirmDelete = useCallback(() => {
      if (!currentImage || !onDelete) return;
      const messageId = currentImage._id || currentImage.id;
      if (!messageId) return;
      setConfirmDeleteOpen(false);
      onDelete(messageId);
      toast('Photo deleted', { variant: 'info' });
      if (images.length <= 1) {
        onClose();
      } else if (currentIndex >= images.length - 1) {
        goToIndex(Math.max(0, currentIndex - 1));
      }
    }, [currentImage, onDelete, toast, images.length, currentIndex, onClose, goToIndex]);

    const isOwnImage = (() => {
      if (!currentUserId || !currentImage) return false;
      const senderId =
        typeof currentImage.sender === 'string'
          ? currentImage.sender
          : currentImage.sender?._id || currentImage.sender?.id;
      return senderId?.toString() === currentUserId.toString();
    })();

    const senderName =
      typeof currentImage?.sender === 'object'
        ? currentImage.sender.displayName || currentImage.sender.username
        : '';
    const timeLabel = currentImage?.createdAt
      ? new Date(currentImage.createdAt).toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

    const backdropAlpha =
      zoom === 1 && swipeOffset.y !== 0
        ? Math.max(0.35, 0.92 - Math.abs(swipeOffset.y) / 360)
        : 0.92;

    return createPortal(
      <AnimatePresence>
        {isOpen && imageUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[80] flex items-center justify-center select-none"
            style={{
              touchAction: 'none',
              backgroundColor: `rgba(8, 10, 16, ${backdropAlpha})`,
              backdropFilter: 'blur(12px)',
            }}
            onWheel={handleWheel}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onTouchStart={handlePointerDown}
            onTouchMove={handlePointerMove}
            onTouchEnd={handlePointerUp}
          >
            {/* Top floating glass bar */}
            <AnimatePresence>
              {showControls && (
                <motion.header
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.18 }}
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-0 inset-x-0 z-30 p-3 sm:p-5 flex items-center justify-between gap-3 bg-gradient-to-b from-black/75 via-black/35 to-transparent"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {images.length > 1 && (
                      <span className="shrink-0 rounded-full bg-white/14 border border-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md tabular-nums">
                        {currentIndex + 1} / {images.length}
                      </span>
                    )}
                    <div className="min-w-0 text-white">
                      {senderName && (
                        <p className="text-xs sm:text-sm font-semibold truncate">{senderName}</p>
                      )}
                      {timeLabel && (
                        <p className="text-[11px] text-white/65 truncate">{timeLabel}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-full bg-white/12 border border-white/15 p-1 backdrop-blur-md">
                    <button
                      type="button"
                      onClick={() => adjustZoom(-0.5)}
                      disabled={zoom <= MIN_ZOOM}
                      className="cursor-pointer p-2 rounded-full text-white hover:bg-white/15 disabled:opacity-35 transition-colors"
                      title="Zoom out"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={resetTransform}
                      className="cursor-pointer px-2 text-[11px] font-semibold text-white/90 hover:text-white tabular-nums"
                      title="Reset zoom"
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustZoom(0.5)}
                      disabled={zoom >= MAX_ZOOM}
                      className="cursor-pointer p-2 rounded-full text-white hover:bg-white/15 disabled:opacity-35 transition-colors"
                      title="Zoom in"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    {zoom > 1 && (
                      <button
                        type="button"
                        onClick={resetTransform}
                        className="cursor-pointer p-2 rounded-full text-white hover:bg-white/15 transition-colors"
                        title="Reset"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}

                    <div className="w-px h-4 bg-white/20 mx-0.5" />

                    <button
                      type="button"
                      onClick={handleDownload}
                      className="cursor-pointer p-2 rounded-full text-white hover:bg-white/15 transition-colors"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    {isOwnImage && onDelete && (
                      <button
                        type="button"
                        onClick={handleDeleteRequest}
                        className="cursor-pointer p-2 rounded-full text-rose-300 hover:text-rose-200 hover:bg-rose-500/25 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                      }}
                      className="cursor-pointer p-2 rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
                      title="Close (Esc)"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </motion.header>
              )}
            </AnimatePresence>

            {/* Prev / Next arrows */}
            {showControls && images.length > 1 && (
              <>
                {currentIndex > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      goToIndex(currentIndex - 1);
                    }}
                    className="cursor-pointer hidden sm:flex items-center justify-center absolute start-4 top-1/2 -translate-y-1/2 z-20 h-11 w-11 rounded-full bg-white/14 border border-white/15 text-white hover:bg-white/25 backdrop-blur-md transition-all"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}
                {currentIndex < images.length - 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      goToIndex(currentIndex + 1);
                    }}
                    className="cursor-pointer hidden sm:flex items-center justify-center absolute end-4 top-1/2 -translate-y-1/2 z-20 h-11 w-11 rounded-full bg-white/14 border border-white/15 text-white hover:bg-white/25 backdrop-blur-md transition-all"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </>
            )}

            {/* Main image stage */}
            <motion.div
              key={currentImage?._id || imageUrl}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex items-center justify-center max-w-[94vw] max-h-[82vh]"
            >
              <img
                data-preview-image="true"
                src={imageUrl}
                alt={currentImage?.attachment?.fileName || 'Preview'}
                draggable={false}
                className={`max-w-[94vw] max-h-[82vh] object-contain rounded-2xl shadow-2xl ${
                  zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
                } ${isDragging ? '' : 'transition-transform duration-200 ease-out'}`}
                style={{
                  transform: `translate3d(${zoom > 1 ? pan.x : swipeOffset.x}px, ${
                    zoom > 1 ? pan.y : swipeOffset.y
                  }px, 0) scale(${
                    zoom > 1 ? zoom : Math.max(0.82, 1 - Math.abs(swipeOffset.y) / 900)
                  })`,
                }}
              />
              {/* Delete confirmation dialog */}
            <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
              <AlertDialogContent
                className="z-[110] rounded-3xl border-border/80"
                onClick={(e) => e.stopPropagation()}
              >
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete photo?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {images.length > 1
                      ? 'This photo will be permanently removed from this group of photos. This action cannot be undone.'
                      : 'This photo will be permanently deleted. This action cannot be undone.'}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleConfirmDelete}
                    className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </motion.div>

            {/* Bottom thumbnail strip */}
            <AnimatePresence>
              {showControls && images.length > 1 && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.18 }}
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-0 inset-x-0 z-30 p-4 flex justify-center bg-gradient-to-t from-black/75 via-black/35 to-transparent"
                >
                  <div
                    ref={thumbsRef}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md overflow-x-auto max-w-full scrollbar-hide"
                  >
                    {images.map((img, idx) => {
                      const active = idx === currentIndex;
                      return (
                        <button
                          key={img._id || img.id || idx}
                          type="button"
                          onClick={() => goToIndex(idx)}
                          className={`cursor-pointer w-12 h-12 rounded-xl overflow-hidden shrink-0 transition-all ${
                            active
                              ? 'ring-2 ring-white scale-105 opacity-100'
                              : 'opacity-55 hover:opacity-90'
                          }`}
                        >
                          <img
                            src={toAbsoluteUrl(img.attachment.fileUrl)}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                  {/* Delete confirmation dialog */}
            <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
              <AlertDialogContent
                className="z-[110] rounded-3xl border-border/80"
                onClick={(e) => e.stopPropagation()}
              >
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete photo?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {images.length > 1
                      ? 'This photo will be permanently removed from this group of photos. This action cannot be undone.'
                      : 'This photo will be permanently deleted. This action cannot be undone.'}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleConfirmDelete}
                    className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </motion.div>
              )}
            </AnimatePresence>
            {/* Delete confirmation dialog */}
            <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
              <AlertDialogContent
                className="z-[110] rounded-3xl border-border/80"
                onClick={(e) => e.stopPropagation()}
              >
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete photo?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {images.length > 1
                      ? 'This photo will be permanently removed from this group of photos. This action cannot be undone.'
                      : 'This photo will be permanently deleted. This action cannot be undone.'}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleConfirmDelete}
                    className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
    );
  }
);

ImagePreviewModal.displayName = 'ImagePreviewModal';

export default ImagePreviewModal;
