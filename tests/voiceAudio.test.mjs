import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  MAX_RECORD_MS,
  RECORDING_MIME_CANDIDATES,
  extensionForMimeType,
  finalizeRecordingBlob,
  isFiniteDuration,
  nudgeInfiniteDuration,
  pickRecordingMimeType,
  toProgressPercent,
} from '@/lib/voiceAudio';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(__dirname, 'fixtures', 'voice-sample.webm');

// fix-webm-duration uses FileReader (browser API); provide a minimal Node shim so the
// header-patching path is exercised here too.
let hadFileReader = false;
class NodeFileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      if (typeof this.onloadend === 'function') this.onloadend();
    });
  }
}

beforeAll(() => {
  hadFileReader = typeof globalThis.FileReader !== 'undefined';
  if (!hadFileReader) globalThis.FileReader = NodeFileReader;
});
afterAll(() => {
  if (!hadFileReader) delete globalThis.FileReader;
});

describe('voiceAudio helpers', () => {
  it('picks the first MIME type the recorder supports, in preference order', () => {
    const supports = (supported) => ({ isTypeSupported: (type) => supported.includes(type) });
    expect(pickRecordingMimeType(supports(['audio/webm;codecs=opus', 'audio/webm']))).toBe('audio/webm;codecs=opus');
    expect(pickRecordingMimeType(supports(['audio/webm', 'audio/mp4']))).toBe('audio/webm');
    expect(pickRecordingMimeType(supports(['audio/mp4']))).toBe('audio/mp4');
    expect(pickRecordingMimeType(supports([]))).toBe('');
    expect(pickRecordingMimeType({ isTypeSupported: () => { throw new Error('boom'); } })).toBe('');
    expect(pickRecordingMimeType(null)).toBe('');
  });

  it('maps recording MIME types to file extensions', () => {
    expect(extensionForMimeType('audio/webm;codecs=opus')).toBe('webm');
    expect(extensionForMimeType('audio/mp4;codecs=mp4a.40.2')).toBe('m4a');
    expect(extensionForMimeType('audio/ogg;codecs=opus')).toBe('ogg');
    expect(extensionForMimeType('')).toBe('webm');
  });

  it('validates durations and computes clamped progress percentages', () => {
    expect(isFiniteDuration(6.2)).toBe(true);
    expect(isFiniteDuration(Infinity)).toBe(false);
    expect(isFiniteDuration(NaN)).toBe(false);
    expect(isFiniteDuration(0)).toBe(false);
    expect(isFiniteDuration(-1)).toBe(false);
    expect(isFiniteDuration('6')).toBe(false);

    expect(toProgressPercent(0, 6)).toBe(0);
    expect(toProgressPercent(3, 6)).toBe(50);
    expect(toProgressPercent(9, 6)).toBe(100);
    expect(toProgressPercent(3, Infinity)).toBe(0);
    expect(toProgressPercent(3, 0)).toBe(0);
    expect(toProgressPercent(NaN, 6)).toBe(0);
    expect(MAX_RECORD_MS).toBe(300000);
    expect(RECORDING_MIME_CANDIDATES[0]).toBe('audio/webm;codecs=opus');
  });

  it('leaves non-WebM, empty and invalid-duration blobs untouched', async () => {
    const mp4 = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'audio/mp4' });
    expect(await finalizeRecordingBlob(mp4, 6000)).toBe(mp4);

    const empty = new Blob([], { type: 'audio/webm' });
    expect(await finalizeRecordingBlob(empty, 6000)).toBe(empty);

    const webm = new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3])], { type: 'audio/webm' });
    expect(await finalizeRecordingBlob(webm, 0)).toBe(webm);
    expect(await finalizeRecordingBlob(webm, NaN)).toBe(webm);

    // Garbage bytes: never throws and the recording's bytes are left untouched.
    const patchedGarbage = await finalizeRecordingBlob(webm, 6000);
    expect(patchedGarbage.size).toBe(webm.size);
    expect(Buffer.from(await patchedGarbage.arrayBuffer()).equals(Buffer.from(await webm.arrayBuffer()))).toBe(true);
    expect(patchedGarbage.type).toBe('audio/webm');
  });

  it('writes the duration into a real MediaRecorder WebM header', async () => {
    const rawBytes = fs.readFileSync(FIXTURE);
    const raw = new Blob([rawBytes], { type: 'audio/webm;codecs=opus' });
    const patched = await finalizeRecordingBlob(raw, 6000);
    expect(patched).not.toBe(raw);
    // Only the EBML header changes (the Duration element is filled in); the payload is untouched.
    const patchedBytes = Buffer.from(await patched.arrayBuffer());
    expect(patchedBytes.length).toBeLessThan(rawBytes.length + 256);
    expect(patchedBytes.length).toBeGreaterThan(rawBytes.length - 256);
    expect(patchedBytes.length).toBeGreaterThan(100);
    expect(patchedBytes.subarray(0, 4).equals(rawBytes.subarray(0, 4))).toBe(true); // EBML magic kept
    expect(patchedBytes.equals(rawBytes)).toBe(false);
    expect(patched.type).toBe('audio/webm;codecs=opus');

    // Re-applying to the patched blob keeps the size (duration already present).
    const again = await finalizeRecordingBlob(patched, 3000);
    expect(again.size).toBe(patched.size);
    expect(Buffer.from(await again.arrayBuffer()).equals(patchedBytes)).toBe(true);
  });

  it('only nudges audio elements that report an infinite duration', () => {
    const calls = [];
    const audio = {
      duration: 6,
      currentTime: 0,
      addEventListener: (...args) => calls.push(['add', ...args]),
      removeEventListener: (...args) => calls.push(['remove', ...args]),
    };
    expect(nudgeInfiniteDuration(audio)).toBe(false);
    expect(nudgeInfiniteDuration(null)).toBe(false);
    expect(audio.currentTime).toBe(0);

    const infinite = {
      duration: Infinity,
      currentTime: 0,
      listeners: {},
      addEventListener(type, fn) { this.listeners[type] = fn; },
      removeEventListener(type, fn) { if (this.listeners[type] === fn) delete this.listeners[type]; },
    };
    expect(nudgeInfiniteDuration(infinite)).toBe(true);
    expect(infinite.currentTime).toBe(1e101);
    // The browser reports progress at the far end; the helper rewinds and detaches.
    infinite.listeners.timeupdate();
    expect(infinite.currentTime).toBe(0);
    expect(infinite.listeners.timeupdate).toBeUndefined();
  });
});
