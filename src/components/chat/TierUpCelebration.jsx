import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Crown, Users, Sparkles, Unlock } from 'lucide-react';
import { Button } from '@/components/ui/button';

const DECORATION_BASE = 'https://img.avatardecoration.com/decorations/';

const TierUpCelebration = ({ isOpen, onClose, newTier, friendsCount, wonDecorations = [] }) => {
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => setShowContent(true), 300);
      return () => clearTimeout(timer);
    } else {
      setShowContent(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const tierLevel = Math.min(newTier, 9);
  const tierNames = {
    1: 'Newcomer',
    2: 'Friendly',
    3: 'Social',
    4: 'Popular',
    5: 'Influencer',
    6: 'Star',
    7: 'Legend',
    8: 'Champion',
    9: 'Ultimate'
  };

  const formatName = (id) =>
    id.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={onClose}
        >
          {/* Background with noise texture and gradient */}
          <div className="absolute inset-0 bg-zinc-950/95 backdrop-blur-sm" />
          <div 
            className="absolute inset-0 opacity-40 pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.05'/%3E%3C/svg%3E")`
            }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(220,38,38,0.15),transparent_70%)]" />
          <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-black to-transparent" />

          {/* Main Card */}
          <motion.div
            initial={{ scale: 0.8, y: 50, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.8, y: 50, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative z-10 w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-1 backdrop-blur-xl shadow-2xl ring-1 ring-white/10">
              <div className="relative overflow-hidden rounded-[20px] bg-zinc-900/80 px-6 py-8">
                {/* Close Button */}
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 transition-colors text-zinc-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>

                {/* Top Label */}
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: showContent ? 1 : 0, y: showContent ? 0 : -20 }}
                  transition={{ delay: 0.2 }}
                  className="mb-6 flex w-full items-center justify-between"
                >
                  <div className="flex items-center gap-2 rounded-full border border-yellow-500/20 bg-yellow-500/10 px-3 py-1">
                    <Crown className="h-3 w-3 text-yellow-500" />
                    <span className="text-[10px] font-medium uppercase tracking-widest text-yellow-500">
                      Tier {tierLevel}
                    </span>
                  </div>
                  <div className="text-[10px] font-medium tracking-widest text-zinc-500">
                    {tierNames[tierLevel]}
                  </div>
                </motion.div>

                {/* Badge with Glow */}
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: showContent ? 1 : 0, rotate: showContent ? 0 : -180 }}
                  transition={{ type: 'spring', damping: 15, stiffness: 200, delay: 0.3 }}
                  className="relative mb-8 flex items-center justify-center"
                >
                  {/* Glow Effects */}
                  <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500/20 blur-[60px] animate-pulse" />
                  <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-yellow-500/10 blur-[40px]" />
                  
                  {/* Badge Image */}
                  <motion.img
                    src={`/badges/level-${tierLevel}.svg`}
                    alt={`Level ${tierLevel} Badge`}
                    className="relative w-32 h-32 drop-shadow-2xl"
                    animate={{ 
                      y: [0, -8, 0],
                      filter: ['drop-shadow(0 0 20px rgba(239, 68, 68, 0.3))', 'drop-shadow(0 0 40px rgba(239, 68, 68, 0.5))', 'drop-shadow(0 0 20px rgba(239, 68, 68, 0.3))']
                    }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  />
                </motion.div>

                {/* Content Area */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: showContent ? 1 : 0, y: showContent ? 0 : 20 }}
                  transition={{ delay: 0.5 }}
                  className="text-center"
                >
                  <h1 className="mb-1 bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-2xl font-medium tracking-tight text-transparent">
                    Congratulations!
                  </h1>
                  <p className="mb-6 text-sm text-zinc-500">
                    You've reached Tier {tierLevel} - {tierNames[tierLevel]}!
                  </p>

                  {/* Stats Grid */}
                  <div className="mb-6 grid grid-cols-2 gap-2">
                    <div className="flex flex-col items-center rounded-lg border border-white/5 bg-zinc-800/50 p-3 text-center transition hover:border-white/10 hover:bg-zinc-800">
                      <Users className="h-4 w-4 text-zinc-500 mb-1" />
                      <span className="mb-1 text-xs text-zinc-500">Friends</span>
                      <span className="font-mono text-lg font-medium text-emerald-400">{friendsCount}</span>
                    </div>
                    <div className="flex flex-col items-center rounded-lg border border-white/5 bg-zinc-800/50 p-3 text-center transition hover:border-white/10 hover:bg-zinc-800">
                      <Sparkles className="h-4 w-4 text-zinc-500 mb-1" />
                      <span className="mb-1 text-xs text-zinc-500">New Tier</span>
                      <span className="font-mono text-lg font-medium text-yellow-400">Level {tierLevel}</span>
                    </div>
                  </div>

                  {/* Won Decorations */}
                  {wonDecorations.length > 0 && (
                    <div className="mb-5">
                      <div className="flex items-center justify-center gap-2 mb-3">
                        <Unlock className="h-4 w-4 text-emerald-400" />
                        <span className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
                          Unlocked Decorations
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {wonDecorations.map((decorationId, index) => (
                          <motion.div
                            key={decorationId}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: 0.8 + index * 0.1, type: 'spring', damping: 15 }}
                            className="flex flex-col items-center gap-1.5 p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20"
                          >
                            <div className="relative w-10 h-10">
                              <img
                                src={`${DECORATION_BASE}${decorationId}.png`}
                                alt={formatName(decorationId)}
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <span className="text-[9px] text-emerald-400 text-center truncate w-full">
                              {formatName(decorationId)}
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Progress Bar */}
                  <div className="mb-5 space-y-2 text-left">
                    <div className="flex justify-between">
                      <span className="text-xs font-medium text-zinc-400">Tier Progress</span>
                      <span className="text-xs font-mono text-zinc-500">
                        {tierLevel < 9 ? `${friendsCount}/${tierLevel} friends` : 'MAX'}
                      </span>
                    </div>
                    <div className="relative h-4 w-full">
                      <div className="absolute top-1.5 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: tierLevel >= 9 ? '100%' : `${Math.min((friendsCount / tierLevel) * 100, 100)}%` }}
                          transition={{ delay: 0.7, duration: 0.8, ease: 'easeOut' }}
                          className="h-full bg-gradient-to-r from-red-500 to-yellow-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Continue Button */}
                  <Button
                    onClick={onClose}
                    className="w-full bg-gradient-to-r from-red-600 to-yellow-600 hover:from-red-500 hover:to-yellow-500 text-white font-medium rounded-xl h-11"
                  >
                    Awesome!
                  </Button>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TierUpCelebration;
