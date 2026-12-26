import { useCallback, useEffect, useRef, useState } from 'react';
import api from '@/services/api';
import {
  MAX_RECORD_MS,
  extensionForMimeType,
  finalizeRecordingBlob,
  isFiniteDuration,
  nudgeInfiniteDuration,
  pickRecordingMimeType,
  toProgressPercent,
} from '@/lib/voiceAudio';

const MAX_CLIP_SECONDS = MAX_RECORD_MS / 1000;

/**
 * Format milliseconds as mm:ss (floors to whole seconds, never shows NaN/Infinity).
 */
export const formatElapsed = (ms) => {
  const safe = Number.isFinite(ms) && ms > 0 ? ms : 0;
  const totalSeconds = Math.floor(safe / 1000);
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
};

/**
 * Voice message recording + preview playback state and handlers.
 */
export const useVoiceRecording = ({
  conversation,
  setMessages,
  updateConversationsList,
  scrollToBottom,
}) => {
  // ----- Recording state -----
  const [isRecording, setIsRecording] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false); // stop pressed → preview ready
  const [recordElapsed, setRecordElapsed] = useState('00:00');
  const [recordProgress, setRecordProgress] = useState(0); // 0..100 of the 5 min cap
  const [recordError, setRecordError] = useState(null); // 'mic-denied' | 'mic-not-found' | 'unsupported' | 'record-failed'

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const recordStartRef = useRef(0);
  const stopRequestedAtRef = useRef(0);
  const recordTimerRef = useRef(null);
  const canceledRef = useRef(false);
  // Bumped whenever a pending start/finalize must be abandoned (cancel, discard, switch chat, unmount).
  const sessionRef = useRef(0);

  // ----- Preview state -----
  const [previewUrl, setPreviewUrl] = useState(null);
  const previewUrlRef = useRef(null);
  const previewAudioRef = useRef(null);
  const previewIntervalRef = useRef(null);
  const previewBlobRef = useRef(null);
  const previewDurationRef = useRef(0);
  const [previewIsPlaying, setPreviewIsPlaying] = useState(false);
  const [previewCurrentTime, setPreviewCurrentTime] = useState(0);
  const [previewDuration, setPreviewDuration] = useState(0);
  const [previewProgress, setPreviewProgress] = useState(0);
  const [isSendingPreview, setIsSendingPreview] = useState(false);
  const [previewError, setPreviewError] = useState(null); // 'playback' | 'upload'
  const sendingRef = useRef(false);

  const mountedRef = useRef(true);
  const conversationId = conversation?._id || null;
  const conversationIdRef = useRef(conversationId);

  // Keep the latest conversation id available to async callbacks.
  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  // ----- Small ref-only helpers (stable identities) -----
  const clearRecordTimer = useCallback(() => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  }, []);

  const stopStreamTracks = useCallback(() => {
    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          /* ignore */
        }
      });
    }
  }, []);

  const stopPreviewTicker = useCallback(() => {
    if (previewIntervalRef.current) {
      clearInterval(previewIntervalRef.current);
      previewIntervalRef.current = null;
    }
  }, []);

  const setPreviewDurationSafe = useCallback((value) => {
    const next = isFiniteDuration(value) ? value : 0;
    previewDurationRef.current = next;
    setPreviewDuration(next);
  }, []);

  /** Effective duration in seconds: prefer what the audio element knows, fall back to the measured length. */
  const getPreviewDuration = useCallback((audio) => {
    if (audio && isFiniteDuration(audio.duration)) return audio.duration;
    return previewDurationRef.current;
  }, []);

  const syncPreviewProgress = useCallback(() => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    const duration = isFiniteDuration(audio.duration) ? audio.duration : previewDurationRef.current;
    if (!isFiniteDuration(duration)) return;
    const raw = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    // Ignore the huge temporary seek used to nudge Infinity-duration legacy blobs.
    if (raw > duration + 0.5) return;
    const current = Math.max(0, Math.min(raw, duration));
    setPreviewCurrentTime(current);
    setPreviewProgress(toProgressPercent(current, duration));
  }, []);

  const startPreviewTicker = useCallback(() => {
    stopPreviewTicker();
    previewIntervalRef.current = setInterval(syncPreviewProgress, 50);
  }, [stopPreviewTicker, syncPreviewProgress]);

  // ----- Recording -----
  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    // The audio stops being captured when stop() is called; flush time should not count.
    stopRequestedAtRef.current = Date.now();
    try {
      recorder.stop();
    } catch {
      /* recorder already stopping */
    }
  }, []);

  const startRecording = useCallback(async () => {
    // Ignore double taps while a recorder exists or a recorded preview is waiting.
    if (recorderRef.current || previewBlobRef.current) return;
    setRecordError(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecordError('unsupported');
      return;
    }

    const sessionId = ++sessionRef.current;
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        },
      });

      // Cancelled or conversation switched while waiting for permission.
      if (sessionId !== sessionRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const mimeType = pickRecordingMimeType();
      const mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      streamRef.current = stream;
      chunksRef.current = [];
      canceledRef.current = false;
      recorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
      };

      mediaRecorder.onerror = (event) => {
        console.error('Recorder error:', event?.error || event);
        // Keep canceledRef set: the trailing `stop` event must not turn the failed clip into a preview.
        canceledRef.current = true;
        clearRecordTimer();
        stopStreamTracks();
        recorderRef.current = null;
        setIsRecording(false);
        setRecordElapsed('00:00');
        setRecordProgress(0);
        setRecordError('record-failed');
      };

      mediaRecorder.onstop = async () => {
        const blobType = mediaRecorder.mimeType || mimeType || 'audio/webm';
        const rawBlob = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];
        const stoppedAt = stopRequestedAtRef.current || Date.now();
        const recordedMs = Math.max(0, stoppedAt - recordStartRef.current);
        stopRequestedAtRef.current = 0;

        clearRecordTimer();
        stopStreamTracks();
        if (recorderRef.current === mediaRecorder) recorderRef.current = null;

        const wasCanceled = canceledRef.current;
        canceledRef.current = false;

        setIsRecording(false);
        setRecordElapsed('00:00');
        setRecordProgress(0);

        if (wasCanceled || rawBlob.size === 0 || recordedMs < 1) {
          setIsFinalizing(false);
          return;
        }

        setIsFinalizing(true);
        let readyBlob = rawBlob;
        try {
          // Patch the missing WebM duration so every player knows the real length up front.
          readyBlob = await finalizeRecordingBlob(rawBlob, recordedMs);
        } catch {
          readyBlob = rawBlob;
        }

        // Discarded, chat switched or unmounted while finalizing.
        if (sessionId !== sessionRef.current || !mountedRef.current) {
          setIsFinalizing(false);
          return;
        }
        if (!readyBlob || readyBlob.size === 0) {
          setIsFinalizing(false);
          setRecordError('record-failed');
          return;
        }

        const url = URL.createObjectURL(readyBlob);
        previewBlobRef.current = readyBlob;
        previewUrlRef.current = url;
        previewDurationRef.current = recordedMs / 1000;
        setPreviewUrl(url);
        setPreviewDuration(recordedMs / 1000);
        setPreviewCurrentTime(0);
        setPreviewProgress(0);
        setPreviewIsPlaying(false);
        setPreviewError(null);
        setIsFinalizing(false);
      };

      mediaRecorder.start(100);
      recordStartRef.current = Date.now();
      stopRequestedAtRef.current = 0;
      setIsRecording(true);
      setRecordElapsed('00:00');
      setRecordProgress(0);

      clearRecordTimer();
      recordTimerRef.current = setInterval(() => {
        const elapsed = Date.now() - recordStartRef.current;
        setRecordElapsed(formatElapsed(elapsed));
        setRecordProgress(Math.min(100, (elapsed / MAX_RECORD_MS) * 100));
        if (elapsed >= MAX_RECORD_MS) stopRecording();
      }, 100);
    } catch (err) {
      console.error('Microphone access error:', err);
      if (stream) {
        stream.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {
            /* ignore */
          }
        });
      }
      if (streamRef.current === stream) streamRef.current = null;
      if (recorderRef.current && recorderRef.current.state === 'inactive') recorderRef.current = null;
      if (sessionId === sessionRef.current) {
        clearRecordTimer();
        setIsRecording(false);
        setRecordElapsed('00:00');
        setRecordProgress(0);
        if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') setRecordError('mic-denied');
        else if (err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError') setRecordError('mic-not-found');
        else setRecordError('record-failed');
      }
    }
  }, [clearRecordTimer, stopRecording, stopStreamTracks]);

  const cancelRecording = useCallback(() => {
    canceledRef.current = true;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      stopRequestedAtRef.current = Date.now();
      try {
        recorder.stop(); // onstop cleans up and drops the clip
      } catch {
        /* ignore */
      }
      return;
    }
    // Still waiting for microphone permission (or never started): abort the pending start.
    sessionRef.current += 1;
    clearRecordTimer();
    stopStreamTracks();
    recorderRef.current = null;
    canceledRef.current = false;
    setIsRecording(false);
    setRecordElapsed('00:00');
    setRecordProgress(0);
  }, [clearRecordTimer, stopStreamTracks]);

  // ----- Preview: discard -----
  const discardPreview = useCallback(() => {
    sessionRef.current += 1; // invalidate an in-flight finalize
    const audio = previewAudioRef.current;
    if (audio) {
      try {
        audio.pause();
      } catch {
        /* ignore */
      }
    }
    stopPreviewTicker();
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    previewBlobRef.current = null;
    previewDurationRef.current = 0;
    sendingRef.current = false;
    setIsSendingPreview(false);
    setPreviewUrl(null);
    setPreviewIsPlaying(false);
    setPreviewCurrentTime(0);
    setPreviewDuration(0);
    setPreviewProgress(0);
    setPreviewError(null);
  }, [stopPreviewTicker]);

  // ----- Preview: playback listeners -----
  useEffect(() => {
    const audio = previewAudioRef.current;
    if (!previewUrl || !audio) return undefined;

    const onLoaded = () => {
      if (isFiniteDuration(audio.duration)) {
        setPreviewDurationSafe(audio.duration);
      } else if (audio.duration === Infinity) {
        // Legacy blob without a duration header: make the browser scan it once.
        nudgeInfiniteDuration(audio);
      }
      setPreviewProgress(0);
    };
    const onDurationChange = () => {
      if (isFiniteDuration(audio.duration)) setPreviewDurationSafe(audio.duration);
    };
    const onTimeUpdate = () => {
      if (audio.paused) syncPreviewProgress();
    };
    const onPlay = () => {
      setPreviewIsPlaying(true);
      setPreviewError(null);
      startPreviewTicker();
    };
    const onPause = () => {
      setPreviewIsPlaying(false);
      stopPreviewTicker();
      syncPreviewProgress();
    };
    const onEnded = () => {
      stopPreviewTicker();
      setPreviewIsPlaying(false);
      setPreviewCurrentTime(0);
      setPreviewProgress(0);
      // Rewind the element itself so the next Play starts from the top.
      try {
        audio.currentTime = 0;
      } catch {
        /* ignore */
      }
    };
    const onError = () => {
      stopPreviewTicker();
      setPreviewIsPlaying(false);
      setPreviewError('playback');
    };

    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    // Metadata may already be there by the time this effect runs.
    if (audio.readyState >= 1) onLoaded();

    return () => {
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      stopPreviewTicker();
      // The element may be unmounting with the preview or the whole chat.
      try {
        audio.pause();
      } catch {
        /* ignore */
      }
    };
  }, [previewUrl, setPreviewDurationSafe, startPreviewTicker, stopPreviewTicker, syncPreviewProgress]);

  const togglePreviewPlay = useCallback(() => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setPreviewError(null);
    const duration = getPreviewDuration(audio);
    // Restart from the top when playback previously reached the end.
    if (isFiniteDuration(duration) && audio.currentTime >= duration - 0.05) {
      try {
        audio.currentTime = 0;
      } catch {
        /* ignore */
      }
    }
    audio.play().catch((err) => {
      if (err?.name === 'AbortError') return;
      console.error('Playback failed:', err);
      setPreviewIsPlaying(false);
      setPreviewError('playback');
    });
  }, [getPreviewDuration]);

  const seekPreview = useCallback((event) => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const percent = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const duration = getPreviewDuration(audio);
    if (!isFiniteDuration(duration)) return;

    const target = Math.max(0, Math.min(percent * duration, Math.max(0, duration - 0.02)));
    try {
      audio.currentTime = Math.min(target, duration);
    } catch {
      return;
    }
    setPreviewCurrentTime(target);
    setPreviewProgress(percent >= 1 ? 100 : toProgressPercent(target, duration));
  }, [getPreviewDuration]);

  // ----- Preview: send -----
  const sendPreview = useCallback(async () => {
    const blob = previewBlobRef.current;
    const convId = conversationIdRef.current;
    if (!blob || !convId || sendingRef.current) return;

    sendingRef.current = true;
    setIsSendingPreview(true);
    setPreviewError(null);

    const audio = previewAudioRef.current;
    const audioDuration = audio && isFiniteDuration(audio.duration) ? audio.duration : 0;
    const measured = previewDurationRef.current;
    // Trust the audio element's own duration when it is sane, otherwise the measured length.
    const rawDuration = isFiniteDuration(audioDuration) && audioDuration <= MAX_CLIP_SECONDS + 1 ? audioDuration : measured;
    const finalDuration = isFiniteDuration(rawDuration) ? Math.round(rawDuration * 1000) / 1000 : 0;

    try {
      const extension = extensionForMimeType(blob.type);
      const file = new File([blob], `voice-message-${Date.now()}.${extension}`, {
        type: blob.type || 'audio/webm',
      });
      const formData = new FormData();
      formData.append('file', file);
      formData.append('conversationId', convId);
      if (finalDuration > 0) {
        formData.append('duration', finalDuration.toFixed(3));
      }
      const response = await api.post('/upload/messages', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const message = response.data;
      if (message?.attachment?.fileType === 'audio') {
        // Seed the bubble so the player shows the right length before metadata loads.
        message.attachment.initialDuration = finalDuration;
        message.attachment.initialCurrentTime = 0;
      }

      // The chat may have changed while the upload was in flight.
      if (conversationIdRef.current === convId) {
        setMessages((prev) => {
          const messageId = message._id || message.id;
          if (!messageId) return [...prev, { ...message, animate: true }];
          // Check if message already exists (from socket)
          const exists = prev.some((m) => {
            const mId = m._id || m.id;
            return mId && mId.toString() === messageId.toString();
          });
          if (exists) return prev;
          return [...prev, { ...message, animate: true }];
        });
        updateConversationsList(convId, message);
        scrollToBottom('auto');
      }

      // Success: clear the preview (also resets isSendingPreview / previewError).
      // Only if this clip is still the one on screen (the user may have moved on).
      if (previewBlobRef.current === blob) {
        discardPreview();
      } else {
        sendingRef.current = false;
        if (mountedRef.current) setIsSendingPreview(false);
      }
    } catch (err) {
      console.error('Voice upload failed:', err);
      sendingRef.current = false;
      if (mountedRef.current) {
        setIsSendingPreview(false);
        // Keep the clip so the user can retry; only surface the error if it is still shown.
        if (previewBlobRef.current === blob) setPreviewError('upload');
      }
    }
  }, [discardPreview, scrollToBottom, setMessages, updateConversationsList]);

  // ----- Switching conversations: never carry a recording/preview into another chat -----
  useEffect(() => {
    if (conversationIdRef.current === conversationId) return;
    conversationIdRef.current = conversationId;

    sessionRef.current += 1;
    canceledRef.current = true;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop(); // onstop aborts because canceledRef is set
      } catch {
        /* ignore */
      }
    }
    clearRecordTimer();
    stopStreamTracks();
    recorderRef.current = null;
    /* eslint-disable react-hooks/set-state-in-effect -- resetting transient recording UI when the active chat changes */
    setIsRecording(false);
    setIsFinalizing(false);
    setRecordElapsed('00:00');
    setRecordProgress(0);
    setRecordError(null);
    /* eslint-enable react-hooks/set-state-in-effect */
    discardPreview();
  }, [conversationId, clearRecordTimer, discardPreview, stopStreamTracks]);

  // ----- Unmount: release the microphone, timers and object URLs -----
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      sessionRef.current += 1;
      canceledRef.current = true;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          /* ignore */
        }
      }
      recorderRef.current = null;
      clearRecordTimer();
      stopStreamTracks();
      stopPreviewTicker();
      const audio = previewAudioRef.current;
      if (audio) {
        try {
          audio.pause();
        } catch {
          /* ignore */
        }
      }
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, [clearRecordTimer, stopPreviewTicker, stopStreamTracks]);

  return {
    isRecording,
    isFinalizing,
    recordElapsed,
    recordProgress,
    recordError,
    previewUrl,
    previewAudioRef,
    previewIsPlaying,
    previewCurrentTime,
    previewDuration,
    previewProgress,
    isSendingPreview,
    previewError,
    startRecording,
    stopRecording,
    cancelRecording,
    togglePreviewPlay,
    seekPreview,
    sendPreview,
    discardPreview,
    formatElapsed,
  };
};
