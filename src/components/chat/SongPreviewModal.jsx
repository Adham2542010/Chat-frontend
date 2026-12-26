import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { X } from 'lucide-react';

const SongPreviewModal = ({ open, onOpenChange, song, onOpen }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [freshPreviewUrl, setFreshPreviewUrl] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const audioRef = useRef(null);

  // Fetch fresh preview URL from Deezer API
  const fetchFreshPreviewUrl = useCallback((trackId) => {
    return new Promise((resolve) => {
      const callbackName = `deezerModal_${Date.now()}`;
      const timeout = setTimeout(() => {
        delete window[callbackName];
        resolve(null);
      }, 5000);

      window[callbackName] = (data) => {
        clearTimeout(timeout);
        delete window[callbackName];
        const script = document.getElementById(callbackName);
        if (script) script.remove();
        resolve(data?.preview || null);
      };

      const script = document.createElement('script');
      script.id = callbackName;
      script.src = `https://api.deezer.com/track/${trackId}?output=jsonp&callback=${callbackName}`;
      script.onerror = () => {
        clearTimeout(timeout);
        delete window[callbackName];
        resolve(null);
      };
      document.body.appendChild(script);
    });
  }, []);

  // Notify parent and fetch fresh URL when modal opens
  useEffect(() => {
    if (open && song?.id) {
      if (onOpen) onOpen();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- loading state must start while the preview fetch is in flight
      setLoadingPreview(true);
      fetchFreshPreviewUrl(song.id).then(url => {
        setFreshPreviewUrl(url);
        setLoadingPreview(false);
      });
    } else {
      setFreshPreviewUrl(null);
    }
  }, [open, song?.id, onOpen, fetchFreshPreviewUrl]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const togglePlay = () => {
    if (!audioRef.current || loadingPreview) return;
    
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      if (freshPreviewUrl && audioRef.current.src !== freshPreviewUrl) {
        audioRef.current.src = freshPreviewUrl;
      }
      audioRef.current.play().catch(err => {
        console.error('Play error:', err);
        setIsPlaying(false);
      });
      setIsPlaying(true);
    }
  };

  const handleSeek = useCallback((e) => {
    if (!audioRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const newTime = percent * duration;
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  }, [duration]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !freshPreviewUrl) return;

    const handleLoadedMetadata = () => setDuration(audio.duration || 30);
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [freshPreviewUrl]);

  useEffect(() => {
    if (!open) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting playback state when the modal closes
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [open]);

  useEffect(() => {
    if (open && freshPreviewUrl && audioRef.current) {
      audioRef.current.src = freshPreviewUrl;
      audioRef.current.load();
    }
  }, [open, freshPreviewUrl]);

  if (!song) return null;

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden border-0 bg-transparent shadow-2xl [&>button]:hidden" overlayClassName="bg-black/80 backdrop-blur-md">
        <div className="relative rounded-2xl overflow-hidden">
          {/* Close Button */}
          <button
            onClick={() => onOpenChange(false)}
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white/80 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Blurred Background */}
          <div 
            className="absolute inset-0 scale-110"
            style={{
              backgroundImage: `url(${song.cover})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              filter: 'blur(40px) brightness(0.4)',
            }}
          />
          
          {/* Content */}
          <div className="relative p-6 flex gap-5">
            {/* Album Art */}
            <div className="flex-shrink-0">
              <div className="relative group">
                <img
                  src={song.cover}
                  alt={song.title}
                  className="w-32 h-32 sm:w-40 sm:h-40 object-cover shadow-2xl"
                  style={{
                    transform: isPlaying ? 'scale(1.1)' : 'scale(1)',
                    borderRadius: isPlaying ? '50%' : '12px',
                    transition: 'transform 0.5s ease-out, border-radius 0.5s ease-out'
                  }}
                />
                {/* Play overlay */}
                <button
                  onClick={togglePlay}
                  disabled={loadingPreview || !freshPreviewUrl}
                  className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 disabled:cursor-not-allowed"
                  style={{
                    borderRadius: isPlaying ? '50%' : '12px',
                    transition: 'border-radius 0.5s ease-out'
                  }}
                >
                  {loadingPreview ? (
                    <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <div className={`play_contain_small ${isPlaying ? 'trigger' : ''} text-white scale-150`}>
                      <div className="play_btn_small">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  )}
                </button>
              </div>
            </div>

            {/* Song Info & Controls */}
            <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
              {/* Song Details */}
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-white truncate mb-1">
                  {song.title}
                </h3>
                <p className="text-white/70 truncate text-sm sm:text-base">
                  {song.artist}
                </p>
                <p className="text-white/40 text-xs mt-1">
                  30s Preview
                </p>
              </div>

              {/* Progress & Controls */}
              <div className="mt-4">
                {/* Progress Bar */}
                <div 
                  className="h-1.5 bg-white/20 rounded-full cursor-pointer overflow-hidden group"
                  onClick={handleSeek}
                >
                  <div 
                    className="h-full bg-white rounded-full transition-all duration-100 relative"
                    style={{ width: `${progress}%` }}
                  >
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg" />
                  </div>
                </div>
                
                {/* Time */}
                <div className="flex justify-between mt-2 text-xs text-white/50">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>

                {/* Play Button */}
                <div className="flex items-center justify-center mt-4">
                  <button
                    onClick={togglePlay}
                    disabled={loadingPreview || !freshPreviewUrl}
                    className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center hover:scale-110 transition-transform shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {loadingPreview ? (
                      <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    ) : (
                      <div className={`play_contain_small ${isPlaying ? 'trigger' : ''} scale-110`}>
                        <div className="play_btn_small">
                          <span></span>
                          <span></span>
                          <span></span>
                        </div>
                      </div>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <audio ref={audioRef} className="hidden" preload="metadata" />
      </DialogContent>
    </Dialog>
  );
};

export default SongPreviewModal;
