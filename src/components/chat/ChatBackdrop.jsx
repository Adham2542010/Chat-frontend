import { Fragment, memo, useCallback, useMemo, useState } from 'react';
import { Circle, MeshGradient, Shader, WaveDistortion } from 'shaders/react';
import { useTheme } from '@/components/ui/theme-provider';
import { useIsLowEndDevice, useReducedMotion } from '@/hooks/useDeviceFeatures';
import { getPulsePalette } from '@/lib/pulseBackdrop';

// "Pulse" — the living chat backdrop, built with Shaders (WebGPU).
// Two moods of the same room: Daybreak (light / sand) and Nocturne (dark).
// The palette follows the active accent colour + theme; without WebGPU, or on
// low-end devices, we simply skip rendering and the CSS `.chat-canvas-bg`
// fallback underneath shows through.
const ChatBackdrop = ({ themeColor = 'indigo' }) => {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const isLowEnd = useIsLowEndDevice();
  const [ready, setReady] = useState(false);

  const mode = resolvedTheme === 'dark' ? 'night' : 'day';
  const palette = useMemo(() => getPulsePalette(themeColor, resolvedTheme), [themeColor, resolvedTheme]);

  const handleReady = useCallback(() => setReady(true), []);
  const handleUnavailable = useCallback(() => setReady(false), []);

  if (isLowEnd) return null;

  const meshSpeed = reducedMotion ? 0 : mode === 'night' ? 0.32 : 0.35;
  const waveSpeed = reducedMotion ? 0 : 0.22;

  return (
    <div
      aria-hidden="true"
      data-mode={mode}
      className={`chat-backdrop pointer-events-none absolute inset-0 -z-20 overflow-hidden transition-opacity duration-700 ease-out ${
        ready ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <Shader
        className="h-full w-full"
        maxPixelRatio={1.5}
        onReady={handleReady}
        onUnavailable={handleUnavailable}
      >
        {mode === 'day' ? (
          <Fragment key="day">
            <MeshGradient
              drift={0.72}
              seed={21}
              smoothness={3.4}
              speed={meshSpeed}
              stops={palette.stops}
              swirl={0.28}
              variation={0.38}
            />
            <Circle center={{ x: 0.8, y: 0.05 }} color={palette.bloom} opacity={0.62} radius={0.82} softness={0.92} />
            <Circle center={{ x: 0.08, y: 1 }} color={palette.breath} opacity={0.5} radius={0.7} softness={0.95} />
            <Circle center={{ x: 0.2, y: 0.2 }} color={palette.blush} opacity={0.36} radius={0.55} softness={0.96} />
            <WaveDistortion angle={35} frequency={1.6} speed={waveSpeed} strength={0.16} />
          </Fragment>
        ) : (
          <Fragment key="night">
            <MeshGradient
              drift={0.72}
              seed={21}
              smoothness={3.4}
              speed={meshSpeed}
              stops={palette.stops}
              swirl={0.28}
              variation={0.42}
            />
            <Circle center={{ x: 0.8, y: 0.05 }} color={palette.moon} opacity={0.5} radius={0.82} softness={0.92} />
            <Circle center={{ x: 0.08, y: 1 }} color={palette.tide} opacity={0.42} radius={0.75} softness={0.95} />
            <Circle center={{ x: 0.24, y: 0.2 }} color={palette.veil} opacity={0.14} radius={0.5} softness={0.97} />
            <WaveDistortion angle={35} edges="mirror" frequency={1.6} speed={waveSpeed} strength={0.14} />
          </Fragment>
        )}
      </Shader>
    </div>
  );
};

export default memo(ChatBackdrop);
