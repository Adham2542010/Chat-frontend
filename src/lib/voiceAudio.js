// Helpers for voice recordings.
//
// MediaRecorder produces WebM/Opus blobs whose header has no Duration element, so an
// <audio> element reports `duration = Infinity` until playback reaches the very end.
// That made preview progress bars and time labels wrong (they only caught up in the
// last couple of seconds). We rewrite the WebM header with the measured duration as
// soon as recording stops, so every player (preview, sent bubble, download) knows the
// real length immediately. The nudge helper below covers legacy blobs already stored
// on the server without a duration header.

import fixWebmDuration from 'fix-webm-duration';

export const MAX_RECORD_MS = 300000; // 5 minutes

// Preference order: Opus in WebM on Chromium/Firefox, AAC in MP4 on Safari/iOS.
export const RECORDING_MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
];

/** First recording MIME type the browser can actually record ('' = let the browser pick). */
export const pickRecordingMimeType = (Recorder) => {
  const Ctor = Recorder ?? (typeof MediaRecorder !== 'undefined' ? MediaRecorder : null);
  if (!Ctor || typeof Ctor.isTypeSupported !== 'function') return '';
  for (const type of RECORDING_MIME_CANDIDATES) {
    try {
      if (Ctor.isTypeSupported(type)) return type;
    } catch {
      /* keep probing */
    }
  }
  return '';
};

/** File extension that matches a recording MIME type. */
export const extensionForMimeType = (mimeType = '') => {
  const mime = String(mimeType || '').toLowerCase();
  if (mime.includes('mp4')) return 'm4a';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('wav')) return 'wav';
  return 'webm';
};

/** True for a usable, finite, positive duration in seconds. */
export const isFiniteDuration = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0;

/** Clamp a ratio (0..1) and convert it to a safe progress percentage. */
export const toProgressPercent = (current, duration) => {
  if (!isFiniteDuration(duration) || !Number.isFinite(current)) return 0;
  return Math.max(0, Math.min(100, (current / duration) * 100));
};

/**
 * Write the recorded duration into a WebM blob's header.
 * Non-WebM recordings (e.g. MP4 from Safari) already carry their duration and are
 * returned untouched. Never throws: on any failure the original blob is returned.
 *
 * @param {Blob} blob recorded audio
 * @param {number} durationMs measured recording length in milliseconds
 * @returns {Promise<Blob>}
 */
export const finalizeRecordingBlob = async (blob, durationMs) => {
  if (!blob || typeof blob.size !== 'number' || blob.size === 0) return blob;
  const mime = String(blob.type || '').toLowerCase();
  const isWebm = mime === '' || mime.includes('webm');
  if (!isWebm) return blob;
  if (!Number.isFinite(durationMs) || durationMs <= 0) return blob;

  try {
    const patched = await fixWebmDuration(blob, Math.max(1, Math.round(durationMs)), { logger: false });
    if (patched && patched.size > 0) {
      // Keep the recording's own MIME type (audio/webm) instead of the library default.
      return new Blob([patched], { type: blob.type || 'audio/webm' });
    }
  } catch {
    /* fall back to the original blob */
  }
  return blob;
};

/**
 * Work around `duration === Infinity` on audio whose container lacks a duration
 * (old recordings, or a failed header patch). Seeking far past the end makes the
 * browser scan the file and publish the real duration; we then rewind to the start.
 * Returns true when a nudge was started.
 */
export const nudgeInfiniteDuration = (audio) => {
  if (!audio || audio.duration !== Infinity) return false;
  const onTimeUpdate = () => {
    audio.removeEventListener('timeupdate', onTimeUpdate);
    try {
      audio.currentTime = 0;
    } catch {
      /* ignore */
    }
  };
  audio.addEventListener('timeupdate', onTimeUpdate);
  try {
    audio.currentTime = 1e101;
    return true;
  } catch {
    audio.removeEventListener('timeupdate', onTimeUpdate);
    return false;
  }
};
