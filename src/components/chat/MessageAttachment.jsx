import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import SimpleLightboxGallery from './SimpleLightboxGallery';
import { useAuth } from '@/hooks/useAuth';
import { toAbsoluteUrl } from '@/services/api';

// Hook to detect reduced motion preference for weak devices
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

// Hook to detect low-end device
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

const MessageAttachment = ({ attachment, isOwn, message, allMessages, onMessageDelete, onPreviewChange }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef(null);
  const intervalRef = useRef(null);
  const [isSeeking, setIsSeeking] = useState(false);
  const [wasPlayingBeforeSeek, setWasPlayingBeforeSeek] = useState(false);
  const progressBarRef = useRef(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const speedOptions = [0.5, 1, 1.5, 2];
  const cycleSpeed = () => {
    const idx = speedOptions.indexOf(playbackRate);
    const next = speedOptions[(idx + 1) % speedOptions.length];
    setPlaybackRate(next);
  };
  const { user } = useAuth();
  
  // Performance optimizations for weak devices
  const prefersReducedMotion = useReducedMotion();
  const isLowEndDevice = useIsLowEndDevice();
  const shouldReduceAnimations = prefersReducedMotion || isLowEndDevice;

  // Safe check for attachment
  if (!attachment) {
    console.warn('No attachment found for message:', message?._id);
    return null;
  }

  // Get all images in the same batch (for grouped display)
  const getBatchImages = () => {
    if (attachment.fileType !== 'image') return [message];
    if (!allMessages || allMessages.length === 0) return [message];
    
    const batchId = attachment.batchId;
    
    // If no batchId, this is a single image - return only this message
    if (!batchId) return [message];
    
    // Find all messages with the same batchId, sorted by batchIndex
    const batchImages = allMessages
      .filter(m => m.attachment?.batchId === batchId)
      .sort((a, b) => (a.attachment?.batchIndex || 0) - (b.attachment?.batchIndex || 0));
    
    return batchImages.length > 0 ? batchImages : [message];
  };

  // For image files - handle both single and batched images
  if (attachment.fileType === 'image') {
    const batchId = attachment.batchId;
    const batchIndex = attachment.batchIndex;
    
    // If this is part of a batch but NOT the first image (index 0), don't render
    // The first image in the batch will render the entire grid
    if (batchId && batchIndex !== undefined && batchIndex > 0) {
      return null;
    }
    
    const batchImages = getBatchImages();
    
    return (
      <SimpleLightboxGallery 
        images={batchImages} 
        isOwn={isOwn} 
        currentMessage={message}
        isBatch={!!batchId && batchImages.length > 1}
        onDelete={onMessageDelete}
        onPreviewChange={onPreviewChange}
      />
    );
  }

  // For audio files - ENHANCED VOICE MESSAGES WITH REAL-TIME PROGRESS
  if (attachment.fileType === 'audio') {
    const audioUrl = toAbsoluteUrl(attachment.fileUrl);
    // Get duration from server (stored in DB) or from frontend (set during recording/sending)
    const initialDuration = Number(attachment.duration) || Number(attachment.initialDuration) || 0;

    // Initialize state with initial duration if available
    useEffect(() => {
      if (attachment.fileType === 'audio') {
        if (initialDuration > 0) {
          setDuration(initialDuration);
          setIsLoading(false);
        } else {
          setIsLoading(true);
        }
        setCurrentTime(0);
        setProgress(0);
      }
    }, [attachment.fileType, initialDuration]);

    // Main audio event handling
    useEffect(() => {
      if (attachment.fileType !== 'audio' || !audioRef.current) return;
      
      const audio = audioRef.current;
      setError(null);

      const handleError = () => {
        setError('Cannot play this audio format');
        setIsPlaying(false);
        setIsLoading(false);
      };

      const handleCanPlayThrough = () => {
        setIsLoading(false);
        // Update duration from audio if valid and we don't have initial
        const audioDur = audio.duration;
        if (audioDur > 0 && isFinite(audioDur) && initialDuration === 0) {
          setDuration(audioDur);
        }
      };

      const handleEnded = () => {
        setIsPlaying(false);
        setCurrentTime(0);
        setProgress(0);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      };

      const handlePlay = () => {
        setIsPlaying(true);
      };

      const handlePause = () => {
        setIsPlaying(false);
      };

      audio.addEventListener('error', handleError);
      audio.addEventListener('canplaythrough', handleCanPlayThrough);
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('play', handlePlay);
      audio.addEventListener('pause', handlePause);

      return () => {
        audio.removeEventListener('error', handleError);
        audio.removeEventListener('canplaythrough', handleCanPlayThrough);
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('play', handlePlay);
        audio.removeEventListener('pause', handlePause);
      };
    }, [attachment.fileType, initialDuration]);

    // High-frequency progress updates while playing
    // Optimized: lower frequency for weak devices (100ms vs 50ms)
    useEffect(() => {
      if (!isPlaying || !audioRef.current) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        return;
      }

      // Use initialDuration for progress calculation (WebM duration is often Infinity until end)
      const effectiveDuration = initialDuration > 0 ? initialDuration : (audioRef.current.duration || 1);
      
      // Lower update frequency for weak devices to reduce CPU usage
      const updateInterval = shouldReduceAnimations ? 100 : 50;

      intervalRef.current = setInterval(() => {
        if (audioRef.current && !audioRef.current.paused) {
          const current = audioRef.current.currentTime || 0;
          setCurrentTime(current);
          // Calculate progress using effective duration
          const prog = effectiveDuration > 0 ? (current / effectiveDuration) * 100 : 0;
          setProgress(Math.min(prog, 100));
        }
      }, updateInterval);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      };
    }, [isPlaying, initialDuration, shouldReduceAnimations]);

    // Playback rate effect
    useEffect(() => {
      if (audioRef.current) {
        audioRef.current.playbackRate = playbackRate;
      }
    }, [playbackRate]);

    // Global audio play event (pause other audios)
    useEffect(() => {
      const onGlobalAudioPlay = (e) => {
        if (e.detail?.messageId !== message._id) {
          if (audioRef.current && !audioRef.current.paused) {
            audioRef.current.pause();
          }
        }
      };
      window.addEventListener('chat:audio-play', onGlobalAudioPlay);
      return () => window.removeEventListener('chat:audio-play', onGlobalAudioPlay);
    }, [message._id]);

    const togglePlayPause = () => {
      if (!audioRef.current || error) return;
      
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        window.dispatchEvent(new CustomEvent('chat:audio-play', { detail: { messageId: message._id } }));
        audioRef.current.play().catch(err => {
          setError('Playback failed: ' + err.message);
          setIsPlaying(false);
        });
      }
    };

    const getSeekPercent = (clientX) => {
      if (!progressBarRef.current) return 0;
      const rect = progressBarRef.current.getBoundingClientRect();
      return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    };

    const seekToPercent = (percent) => {
      if (!audioRef.current) return;
      // Use initialDuration for seeking if audio.duration is not valid
      const audioDur = audioRef.current.duration;
      const effectiveDur = (audioDur > 0 && isFinite(audioDur)) ? audioDur : initialDuration;
      if (effectiveDur <= 0) return;
      
      const seekTime = percent * effectiveDur;
      audioRef.current.currentTime = seekTime;
      setCurrentTime(seekTime);
      setProgress(percent * 100);
    };

    const handleSeekStart = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX);
      if (clientX == null) return;

      const wasPlaying = isPlaying;
      setIsSeeking(true);

      if (audioRef.current && isPlaying) {
        audioRef.current.pause();
      }

      const startPercent = getSeekPercent(clientX);
      seekToPercent(startPercent);

      const move = (ev) => {
        ev.preventDefault();
        const x = ev.clientX ?? (ev.touches && ev.touches[0]?.clientX);
        if (x == null) return;
        seekToPercent(getSeekPercent(x));
      };

      const up = () => {
        setIsSeeking(false);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('touchmove', move);
        window.removeEventListener('touchend', up);
        if (wasPlaying && audioRef.current) {
          audioRef.current.play().catch(() => {});
        }
      };

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('touchmove', move, { passive: false });
      window.addEventListener('touchend', up);
    };
    const formatTime = (time) => {
      if (isNaN(time) || time === Infinity) return '0:00';
      const minutes = Math.floor(time / 60);
      const seconds = Math.floor(time % 60);
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    // Generate voice wave bars with proper animation control
    // Optimized for weak devices - fewer bars and simpler animations
    const generateVoiceWaveBars = () => {
      // Reduce bar count for weak devices (16 → 8)
      const barCount = shouldReduceAnimations ? 8 : 16;
      const wavePatternFull = [4, 8, 12, 16, 20, 16, 12, 8, 4, 6, 10, 14, 18, 14, 10, 6];
      const wavePatternReduced = [6, 12, 18, 14, 8, 14, 18, 10];
      const wavePattern = shouldReduceAnimations ? wavePatternReduced : wavePatternFull;
      
      return Array.from({ length: barCount }, (_, i) => {
        const baseHeight = wavePattern[i] || 10;
        
        // Disable sine wave animation for weak devices - just use static heights
        const animatedHeight = shouldReduceAnimations
          ? baseHeight
          : (isPlaying ? baseHeight + Math.sin(Date.now() / 200 + i * 0.5) * 4 : baseHeight);

        return (
          <div
            key={i}
            className={`
              ${shouldReduceAnimations ? 'w-2' : 'w-1.5'} rounded-full
              ${isOwn ? 'bg-primary-foreground/80' : 'bg-foreground/70'}
            `}
            style={{
              height: `${animatedHeight}px`,
              transition: shouldReduceAnimations ? 'none' : (isPlaying ? 'height 0.3s ease' : 'height 0.5s ease')
            }}
          />
        );
      });
    };

    return (
      <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
        <div className={`
          rounded-2xl px-6 py-4 flex items-center space-x-4
          min-w-[280px] max-w-[400px] w-full
          ${isOwn
            ? 'bg-primary text-primary-foreground voice-message-own shadow-md'
            : 'bg-muted text-foreground voice-message-other shadow-sm'
          }
        `}>
          {/* Enhanced Play/Pause Button with Loading State */}
          <div
            className={`
              play_contain_small ${isPlaying ? 'trigger' : ''} 
              ${isLoading ? 'opacity-50' : ''}
              transition-all duration-200
            `}
            onClick={togglePlayPause}
            style={{
              cursor: error || isLoading ? 'not-allowed' : 'pointer',
              opacity: error || isLoading ? 0.6 : 1
            }}
            title={isLoading ? 'Loading...' : isPlaying ? 'Pause' : 'Play'}
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></div>
            ) : (
              <div className="play_btn_small">
                <span></span>
                <span></span>
                <span></span>
              </div>
            )}
          </div>

          {/* Enhanced Voice Wave Visualization */}
          <div className="flex-1 min-w-0">
  <div className="flex items-center justify-between mb-2">
    {/* Animated Voice Wave Bars - Only animate when playing */}
    <div className="flex items-end space-x-1 h-8 flex-1 mr-4">
      {generateVoiceWaveBars()}
    </div>

              {/* Real-time Duration Display */}
    <span className={`
      text-sm font-medium min-w-[45px] text-right transition-colors duration-200
      ${isOwn ? 'text-primary-foreground/90' : 'text-muted-foreground'}
    `}>
      {formatTime(currentTime)}
    </span>
  </div>

            {/* Enhanced Progress Bar with Seek - Force LTR for consistent behavior */}
            <div className="relative group audio-progress-bar" dir="ltr" data-audio-progress="true">
              <div className={`
                h-2 rounded-full overflow-hidden transition-all duration-200
                ${isOwn ? 'bg-primary-foreground/30' : 'bg-muted-foreground/30'}
                group-hover:h-3
              `}>
                <div
                  className={`
                    h-full rounded-full transition-all duration-100
                    ${isOwn ? 'bg-primary-foreground' : 'bg-foreground'}
                  `}
                  style={{ width: `${progress}%` }}
                />
              </div>

              {/* Enhanced Seek Handle (drag-to-seek) */}
              <div
                ref={progressBarRef}
                className="absolute top-0 left-0 w-full h-2 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                onPointerDown={handleSeekStart}
              >
                <div className="relative w-full h-2">
                  <div
                    className={`
                      absolute top-1/2 w-4 h-4 rounded-full -mt-2 -ml-2 transition-all duration-200
                      ${isOwn ? 'bg-primary-foreground' : 'bg-foreground'}
                      group-hover:scale-110
                    `}
                    style={{ left: `${progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Enhanced Footer with Total Duration and Actions */}
            <div className="flex justify-between items-center mt-2">
              <span className={`
                text-xs transition-colors duration-200
                ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}
              `}>
                {formatTime(duration)}
              </span>

              {/* Action Buttons */}
              <div className="flex items-center space-x-1">
                {/* Speed Toggle */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={cycleSpeed}
                  className={`
                    h-6 px-2 opacity-80 hover:opacity-100 transition-all duration-200 rounded-md
                    ${isOwn
                      ? 'text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/20'
                      : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                    }
                  `}
                  title="Playback speed"
                >
                  {playbackRate}x
                </Button>

                {/* Download Button */}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = audioUrl;
                    link.download = attachment.fileName || 'voice-message.ogg';
                    link.click();
                  }}
                  className={`
                    h-6 w-6 opacity-60 hover:opacity-100 transition-all duration-200
                    ${isOwn
                      ? 'text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/20'
                      : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                    }
                  `}
                  title="Download"
                >
                  <DownloadIcon className="h-3 w-3" />
                </Button>

                              </div>
            </div>

            {/* Enhanced Error Message */}
            {error && (
              <p className={`
                text-xs mt-2 text-center p-2 rounded-lg transition-all duration-200
                ${isOwn 
                  ? 'text-primary-foreground/80 bg-primary-foreground/10' 
                  : 'text-destructive bg-destructive/10'
                }
              `}>
                {error}
              </p>
            )}
          </div>

          {/* Hidden Audio Element - Events handled in useEffect */}
          <audio
            ref={audioRef}
            src={audioUrl}
            preload="metadata"
            crossOrigin="anonymous"
          />
        </div>
      </div>
    );
  }

  // For video files
  if (attachment.fileType === 'video') {
    const videoUrl = toAbsoluteUrl(attachment.fileUrl);
    
    return (
      <div className={`max-w-md ${isOwn ? 'ml-auto' : 'mr-auto'}`}>
        <div className={`
          rounded-2xl overflow-hidden shadow-lg
          ${isOwn ? 'bg-primary/10 border border-primary/20' : 'bg-muted/50 border border-border'}
        `}>
          <video
            controls
            className="w-full max-h-64 object-contain bg-black"
            poster={attachment.thumbnail ? toAbsoluteUrl(attachment.thumbnail) : undefined}
            preload="metadata"
          >
            <source src={videoUrl} type={attachment.mimeType || 'video/mp4'} />
            Your browser does not support the video tag.
          </video>
          <div className="p-3">
            <div className="flex items-center justify-between">
              <span className={`
                text-sm font-medium truncate flex-1
                ${isOwn ? 'text-primary-foreground' : 'text-foreground'}
              `}>
                {attachment.fileName || 'Video'}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = videoUrl;
                  link.download = attachment.fileName || 'video.mp4';
                  link.click();
                }}
                className={`
                  h-7 w-7 ml-2
                  ${isOwn 
                    ? 'text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/20' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                  }
                `}
                title="Download"
              >
                <DownloadIcon className="h-4 w-4" />
              </Button>
            </div>
            <p className={`
              text-xs mt-1
              ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}
            `}>
              {formatFileSize(attachment.fileSize)} • Video
            </p>
          </div>
        </div>
      </div>
    );
  }

  // For other file types (documents, etc.)
  const getFileIcon = () => {
    switch (attachment.fileType) {
      case 'pdf': return '📄';
      case 'word': return '📝';
      case 'excel': return '📊';
      case 'text': return '📄';
      case 'zip': return '📦';
      case 'file':
      default: 
        if (attachment.mimeType === 'application/pdf') return '📄';
        if (attachment.mimeType?.includes('word')) return '📝';
        if (attachment.mimeType?.includes('excel') || attachment.mimeType?.includes('sheet')) return '📊';
        if (attachment.mimeType?.includes('text')) return '📄';
        if (attachment.mimeType?.includes('zip') || attachment.mimeType?.includes('compressed')) return '📦';
        return '📎';
    }
  };

  const getFileTypeName = () => {
    switch (attachment.fileType) {
      case 'pdf': return 'PDF Document';
      case 'word': return 'Word Document';
      case 'excel': return 'Excel Spreadsheet';
      case 'text': return 'Text File';
      case 'zip': return 'Compressed File';
      default: return attachment.fileType || 'File';
    }
  };

  return (
    <div className={`max-w-xs ${isOwn ? 'ml-auto' : 'mr-auto'}`}>
      <div className={`
        p-4 rounded-2xl border-2 transition-all duration-200 hover:shadow-md
        ${isOwn
          ? 'bg-primary/20 border-primary/30 text-primary-foreground hover:bg-primary/30'
          : 'bg-muted/50 border-border text-foreground hover:bg-muted/70'
        }
      `}>
        <div className="flex items-center space-x-3">
          <div className="text-2xl">{getFileIcon()}</div>
          <div className="flex-1 min-w-0">
            <p className={`
              text-sm font-medium truncate mb-1
              ${isOwn ? 'text-primary-foreground' : 'text-foreground'}
            `}>
              {attachment.fileName || 'Unnamed File'}
            </p>
            <p className={`
              text-xs
              ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}
            `}>
              {formatFileSize(attachment.fileSize)} • {getFileTypeName()}
            </p>
          </div>
        </div>
        <div className="flex space-x-2 mt-3">
          <Button
            variant={isOwn ? "default" : "outline"}
            size="sm"
            onClick={() => {
              const link = document.createElement('a');
              link.href = toAbsoluteUrl(attachment.fileUrl);
              link.download = attachment.fileName || 'file';
              link.click();
            }}
            className={`
              flex-1
              ${isOwn
                ? 'bg-primary hover:bg-primary/90 text-primary-foreground'
                : 'border-border hover:bg-accent'
              }
            `}
          >
            Download
          </Button>
          {isOwn && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onMessageDelete && onMessageDelete(message._id)}
              className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
            >
              <TrashIcon className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

// Enhanced Icons
const DownloadIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

const TrashIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default MessageAttachment;