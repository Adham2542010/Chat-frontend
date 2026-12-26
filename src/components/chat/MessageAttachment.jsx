import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import SimpleLightboxGallery from './SimpleLightboxGallery';
import { toAbsoluteUrl } from '@/services/api';
import { useReducedMotion, useIsLowEndDevice } from '@/hooks/useDeviceFeatures';
import { isFiniteDuration, nudgeInfiniteDuration, toProgressPercent } from '@/lib/voiceAudio';
import {
  Download,
  Trash2,
  FileText,
  FileSpreadsheet,
  FileArchive,
  Paperclip,
  Video,
} from 'lucide-react';

const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const MessageAttachment = ({
  attachment,
  isOwn,
  message,
  allMessages,
  onMessageDelete,
  onPreviewChange,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef(null);
  const intervalRef = useRef(null);
  const progressBarRef = useRef(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const speedOptions = [0.75, 1, 1.5, 2];

  const cycleSpeed = () => {
    const idx = speedOptions.indexOf(playbackRate);
    setPlaybackRate(speedOptions[(idx + 1) % speedOptions.length]);
  };

  const prefersReducedMotion = useReducedMotion();
  const isLowEndDevice = useIsLowEndDevice();
  const shouldReduceAnimations = prefersReducedMotion || isLowEndDevice;

  const audioUrl = attachment?.fileType === 'audio' ? toAbsoluteUrl(attachment.fileUrl) : null;
  const initialDuration = Number(attachment?.duration) || Number(attachment?.initialDuration) || 0;
  const messageId = message?._id;
  // Latest known length; the audio element's own duration wins once it is available.
  const durationRef = useRef(0);
  const setDurationSafe = useCallback((value) => {
    if (!isFiniteDuration(value)) return;
    durationRef.current = value;
    setDuration(value);
  }, []);

  useEffect(() => {
    if (attachment?.fileType === 'audio') {
      if (initialDuration > 0) {
        durationRef.current = initialDuration;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDuration(initialDuration);
        setIsLoading(false);
      } else {
        durationRef.current = 0;
        setDuration(0);
        setIsLoading(true);
      }
      setCurrentTime(0);
      setProgress(0);
    }
  }, [attachment?.fileType, initialDuration, audioUrl]);

  useEffect(() => {
    if (attachment?.fileType !== 'audio' || !audioRef.current) return undefined;
    const audio = audioRef.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);

    const adoptAudioDuration = () => {
      if (isFiniteDuration(audio.duration)) {
        setDurationSafe(audio.duration);
        return true;
      }
      return false;
    };
    const handleLoadedMetadata = () => {
      // Prefer the file's real duration over the stored/measured estimate.
      if (!adoptAudioDuration() && audio.duration === Infinity) {
        // Older recordings without a duration header report Infinity: nudge the browser to scan it.
        nudgeInfiniteDuration(audio);
      }
      setIsLoading(false);
    };
    const handleDurationChange = () => {
      if (adoptAudioDuration()) setIsLoading(false);
    };
    const handleCanPlayThrough = () => {
      setIsLoading(false);
      adoptAudioDuration();
    };
    const handleError = () => {
      setError('Cannot play audio');
      setIsPlaying(false);
      setIsLoading(false);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      setProgress(0);
      // Rewind the element itself so the next Play starts from the top.
      try {
        audio.currentTime = 0;
      } catch {
        /* ignore */
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
    const handlePlay = () => {
      setIsPlaying(true);
      setIsLoading(false);
    };
    const handlePause = () => setIsPlaying(false);

    if (audio.readyState >= 1) handleLoadedMetadata();

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('canplaythrough', handleCanPlayThrough);
    audio.addEventListener('error', handleError);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('canplaythrough', handleCanPlayThrough);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
    };
  }, [attachment?.fileType, initialDuration, audioUrl, setDurationSafe]);

  useEffect(() => {
    if (!isPlaying || !audioRef.current) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return undefined;
    }
    const audio = audioRef.current;
    const update = () => {
      if (audio.paused) return;
      const current = audio.currentTime || 0;
      // Recompute every tick: the duration may arrive (or be corrected) while playing.
      const total = isFiniteDuration(audio.duration) ? audio.duration : durationRef.current;
      setCurrentTime(current);
      setProgress(toProgressPercent(current, total));
    };
    const updateInterval = shouldReduceAnimations ? 100 : 50;
    update();
    intervalRef.current = setInterval(update, updateInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isPlaying, shouldReduceAnimations]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const onGlobalAudioPlay = (e) => {
      if (e.detail?.messageId !== messageId && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
    };
    window.addEventListener('chat:audio-play', onGlobalAudioPlay);
    return () => window.removeEventListener('chat:audio-play', onGlobalAudioPlay);
  }, [messageId]);

  if (!attachment) return null;

  // Images
  if (attachment.fileType === 'image') {
    const batchId = attachment.batchId;
    const batchIndex = attachment.batchIndex;
    if (batchId && batchIndex !== undefined && batchIndex > 0) return null;
    const batchImages = !batchId || !allMessages?.length
      ? [message]
      : allMessages
          .filter((m) => m.attachment?.batchId === batchId)
          .sort((a, b) => (a.attachment?.batchIndex || 0) - (b.attachment?.batchIndex || 0));

    return (
      <SimpleLightboxGallery
        images={batchImages.length > 0 ? batchImages : [message]}
        isOwn={isOwn}
        currentMessage={message}
        isBatch={!!batchId && batchImages.length > 1}
        onDelete={onMessageDelete}
        onPreviewChange={onPreviewChange}
      />
    );
  }

  // Audio / Voice messages
  if (attachment.fileType === 'audio') {
    const togglePlayPause = () => {
      if (!audioRef.current || error) return;
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        window.dispatchEvent(
          new CustomEvent('chat:audio-play', { detail: { messageId: message._id } })
        );
        audioRef.current.play().catch((err) => {
          setError(err.message || 'Playback failed');
          setIsPlaying(false);
        });
      }
    };

    const handleSeek = (e) => {
      const audio = audioRef.current;
      if (!audio || !progressBarRef.current) return;
      const rect = progressBarRef.current.getBoundingClientRect();
      if (!rect.width) return;
      const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const effectiveDur = isFiniteDuration(audio.duration) ? audio.duration : durationRef.current;
      if (!(effectiveDur > 0)) return;
      const seekTime = Math.max(0, Math.min(percent * effectiveDur, effectiveDur - 0.02));
      try {
        audio.currentTime = seekTime;
      } catch {
        return;
      }
      setCurrentTime(seekTime);
      setProgress(percent >= 1 ? 100 : toProgressPercent(seekTime, effectiveDur));
    };

    const formatTime = (time) => {
      if (!Number.isFinite(time) || time < 0) return '0:00';
      return `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
    };

    const waveHeights = [28, 52, 80, 46, 92, 65, 38, 74, 96, 58, 42, 82, 68, 34, 70, 48, 60, 32];

    return (
      <div className="voice-message-own flex items-center gap-3 px-2.5 py-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            togglePlayPause();
          }}
          disabled={!!error || isLoading}
          className={`cursor-pointer h-10 w-10 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
            isOwn
              ? 'bg-white/20 text-white hover:bg-white/30'
              : 'bg-primary-soft text-primary-soft-foreground hover:bg-primary/20'
          }`}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isLoading ? (
            <span className="h-4 w-4 rounded-full border-2 border-current/30 border-t-current animate-spin" />
          ) : (
            <div className={`play_contain_xs ${isPlaying ? 'trigger' : ''}`}>
              <div className="play_btn_xs">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </button>

        <div className="flex-1 min-w-0 space-y-1.5" onClick={(e) => e.stopPropagation()}>
          <div
            ref={progressBarRef}
            onClick={handleSeek}
            dir="ltr"
            data-audio-progress="true"
            className="audio-progress-bar h-7 flex items-center gap-[3px] cursor-pointer"
          >
            {waveHeights.map((h, i) => {
              const barPercent = ((i + 1) / waveHeights.length) * 100;
              const active = barPercent <= progress;
              return (
                <span
                  key={i}
                  className={`flex-1 rounded-full transition-all duration-150 ${
                    isOwn
                      ? active
                        ? 'bg-white'
                        : 'bg-white/35'
                      : active
                      ? 'bg-primary'
                      : 'bg-muted-foreground/30'
                  }`}
                  style={{ height: `${h}%` }}
                />
              );
            })}
          </div>

          <div
            className={`flex items-center justify-between text-[11px] tabular-nums ${
              isOwn ? 'text-white/80' : 'text-muted-foreground'
            }`}
          >
            <span>{formatTime(isPlaying || currentTime > 0 ? currentTime : duration || currentTime)}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={cycleSpeed}
                className={`cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                  isOwn ? 'bg-white/15 hover:bg-white/25' : 'bg-surface-subtle hover:bg-accent'
                }`}
              >
                {playbackRate}x
              </button>
              <a
                href={audioUrl}
                download={attachment.fileName || 'voice-message.webm'}
                className={`rounded-md p-1 transition-colors ${
                  isOwn ? 'hover:bg-white/20' : 'hover:bg-accent'
                }`}
                title="Download"
              >
                <Download className="h-3 w-3" />
              </a>
            </div>
          </div>

          {error && <p className="text-[10px] opacity-90">{error}</p>}
        </div>

        <audio ref={audioRef} src={audioUrl} preload="metadata" crossOrigin="anonymous" />
      </div>
    );
  }

  // Video
  if (attachment.fileType === 'video') {
    const videoUrl = toAbsoluteUrl(attachment.fileUrl);
    return (
      <div className="max-w-sm overflow-hidden rounded-2xl border border-black/10">
        <video
          controls
          className="w-full max-h-64 bg-black"
          poster={attachment.thumbnail ? toAbsoluteUrl(attachment.thumbnail) : undefined}
          preload="metadata"
        >
          <source src={videoUrl} type={attachment.mimeType || 'video/mp4'} />
        </video>
        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
            isOwn ? 'bg-white/15 text-white' : 'bg-surface-subtle text-foreground'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Video className="h-3.5 w-3.5 shrink-0 opacity-80" />
            <span className="truncate font-medium">{attachment.fileName || 'Video'}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="opacity-75">{formatFileSize(attachment.fileSize)}</span>
            <a
              href={videoUrl}
              download={attachment.fileName || 'video.mp4'}
              className="p-1 rounded-md hover:bg-black/10"
              title="Download"
            >
              <Download className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Document / generic file
  const FileIcon =
    attachment.mimeType?.includes('sheet') || attachment.mimeType?.includes('excel')
      ? FileSpreadsheet
      : attachment.mimeType?.includes('zip') || attachment.mimeType?.includes('compressed')
      ? FileArchive
      : attachment.mimeType?.includes('pdf') || attachment.mimeType?.includes('word') || attachment.mimeType?.includes('text')
      ? FileText
      : Paperclip;

  return (
    <div
      className={`min-w-[230px] max-w-xs rounded-2xl p-2.5 flex items-center gap-3 ${
        isOwn ? 'bg-white/14 text-white' : 'bg-surface-subtle text-foreground'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
          isOwn ? 'bg-white/20 text-white' : 'bg-primary-soft text-primary-soft-foreground'
        }`}
      >
        <FileIcon className="h-5 w-5" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold truncate">{attachment.fileName || 'Attachment'}</p>
        <p className={`text-[11px] mt-0.5 ${isOwn ? 'text-white/75' : 'text-muted-foreground'}`}>
          {formatFileSize(attachment.fileSize)}
        </p>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={`h-8 w-8 rounded-xl ${
            isOwn ? 'text-white hover:bg-white/20' : 'text-foreground hover:bg-accent'
          }`}
          onClick={() => {
            const link = document.createElement('a');
            link.href = toAbsoluteUrl(attachment.fileUrl);
            link.download = attachment.fileName || 'file';
            link.click();
          }}
          title="Download"
        >
          <Download className="h-4 w-4" />
        </Button>
        {isOwn && onMessageDelete && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-xl text-white/80 hover:text-white hover:bg-white/20"
            onClick={() => onMessageDelete(message._id)}
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
};

export default MessageAttachment;
