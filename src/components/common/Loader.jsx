import React from 'react';
import { Cpu } from 'lucide-react';

/**
 * Quantum Loader Component
 * A sophisticated loading spinner with theme support
 * 
 * @param {string} title - Main loading text (default: "Processing Data")
 * @param {string} subtitle - Secondary text (default: "Encryption layer: ACTIVE")
 * @param {boolean} fullScreen - Whether to show as full screen overlay
 * @param {string} className - Additional classes for the container
 */
const Loader = ({ 
  title = "Processing Data", 
  subtitle = "Encryption layer: ACTIVE",
  fullScreen = true,
  className = ""
}) => {
  return (
    <div 
      className={`
        flex flex-col items-center justify-center overflow-hidden
        bg-neutral-950 dark:bg-neutral-950 
        bg-white/95 
        selection:bg-neutral-800 selection:text-white
        dark:selection:bg-neutral-800 dark:selection:text-white
        ${fullScreen ? 'fixed inset-0 z-50 min-h-screen w-full' : 'relative p-6'}
        ${className}
      `}
      style={{
        backgroundColor: 'var(--loader-bg, hsl(var(--background)))'
      }}
    >
      {/* Subtle Background Grid */}
      <div 
        className="pointer-events-none absolute inset-0 z-0 
          dark:bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)]
          bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)]
          bg-[size:32px_32px]"
        style={{
          maskImage: 'radial-gradient(ellipse 60% 50% at 50% 50%, #000 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 60% 50% at 50% 50%, #000 30%, transparent 100%)'
        }}
      />

      {/* Loader Layout */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-8">
        {/* SVG Loader */}
        <div className="relative flex h-32 w-32 items-center justify-center">
          {/* Glow Effect */}
          <div className="absolute inset-0 rounded-full dark:bg-white bg-primary blur-2xl opacity-5" />
          
          <svg className="h-full w-full" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Defs for Gradient */}
            <defs>
              <linearGradient id="spinner-gradient-dark" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#525252" stopOpacity="0" />
                <stop offset="50%" stopColor="#a3a3a3" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#ffffff" />
              </linearGradient>
              <linearGradient id="spinner-gradient-light" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#a3a3a3" stopOpacity="0" />
                <stop offset="50%" stopColor="#525252" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#171717" />
              </linearGradient>
            </defs>
            
            {/* Static Background Ring (Thin) */}
            <circle 
              cx="50" cy="50" r="46" 
              className="dark:stroke-neutral-800 stroke-neutral-200" 
              strokeWidth="1" 
              fill="none"
            />
            
            {/* Counter-Rotating Dashed Ring (Outer) */}
            <g className="origin-center animate-[spin_12s_linear_infinite_reverse]">
              <circle 
                cx="50" cy="50" r="46" 
                className="dark:stroke-neutral-600 stroke-neutral-400 opacity-50" 
                strokeWidth="1" 
                strokeDasharray="4 8" 
                strokeLinecap="round"
                fill="none"
              />
            </g>
            
            {/* Main Gradient Spinner (Middle) */}
            <g className="origin-center animate-[spin_3s_cubic-bezier(0.4,0,0.2,1)_infinite]">
              <circle 
                cx="50" cy="50" r="38" 
                className="dark:[stroke:url(#spinner-gradient-dark)] [stroke:url(#spinner-gradient-light)]"
                strokeWidth="2" 
                strokeLinecap="round" 
                strokeDasharray="160 280"
                fill="none"
              />
            </g>
            
            {/* Inner Technical Ring */}
            <g className="origin-center animate-[spin_8s_linear_infinite]">
              <circle 
                cx="50" cy="50" r="28" 
                className="dark:stroke-neutral-600 stroke-neutral-400" 
                strokeWidth="1.5" 
                strokeDasharray="1 6" 
                strokeLinecap="round"
                fill="none"
              />
            </g>
            
            {/* Center Core */}
            <circle 
              cx="50" cy="50" r="3" 
              className="dark:fill-white fill-neutral-900 origin-center animate-pulse" 
            />
          </svg>
        </div>

        {/* Text Status */}
        <div className="flex flex-col items-center gap-3 text-center">
          <h2 className="text-sm font-medium tracking-tight dark:text-neutral-200 text-neutral-700">
            {title}
          </h2>
          <div className="flex items-center gap-2 dark:text-neutral-500 text-neutral-400">
            <Cpu className="h-3 w-3" />
            <span className="font-mono text-xs tracking-tight">{subtitle}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Loader;
