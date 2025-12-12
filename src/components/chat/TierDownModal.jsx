import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, TrendingDown, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';

const DECORATION_BASE = 'https://img.avatardecoration.com/decorations/';

const TierDownModal = ({ isOpen, onClose, lostTier, lostDecorations = [] }) => {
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
          {/* Background */}
          <div className="absolute inset-0 bg-zinc-950/95 backdrop-blur-sm" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(100,100,100,0.15),transparent_70%)]" />

          {/* Main Card */}
          <motion.div
            initial={{ scale: 0.8, y: 50, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.8, y: 50, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative z-10 w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-3xl border border-zinc-700 bg-zinc-900/80 p-1 backdrop-blur-xl shadow-2xl">
              <div className="relative overflow-hidden rounded-[20px] bg-zinc-900/90 px-6 py-8">
                {/* Close Button */}
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 transition-colors text-zinc-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>

                {/* Header */}
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: showContent ? 1 : 0, y: showContent ? 0 : -20 }}
                  transition={{ delay: 0.2 }}
                  className="mb-6 flex w-full items-center justify-between"
                >
                  <div className="flex items-center gap-2 rounded-full border border-zinc-600/50 bg-zinc-700/30 px-3 py-1">
                    <TrendingDown className="h-3 w-3 text-zinc-400" />
                    <span className="text-[10px] font-medium uppercase tracking-widest text-zinc-400">
                      Tier Down
                    </span>
                  </div>
                  <div className="text-[10px] font-medium tracking-widest text-zinc-500">
                    Level {lostTier}
                  </div>
                </motion.div>

                {/* Icon */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: showContent ? 1 : 0 }}
                  transition={{ type: 'spring', damping: 15, stiffness: 200, delay: 0.3 }}
                  className="relative mb-6 flex items-center justify-center"
                >
                  <div className="w-20 h-20 rounded-full bg-zinc-800 flex items-center justify-center">
                    <Lock className="w-10 h-10 text-zinc-500" />
                  </div>
                </motion.div>

                {/* Content */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: showContent ? 1 : 0, y: showContent ? 0 : 20 }}
                  transition={{ delay: 0.4 }}
                  className="text-center"
                >
                  <h1 className="mb-2 text-xl font-medium text-zinc-300">
                    Tier Decreased
                  </h1>
                  <p className="mb-6 text-sm text-zinc-500">
                    You lost a friend and dropped to Tier {lostTier}. The following decorations have been locked:
                  </p>

                  {/* Lost Decorations Grid */}
                  {lostDecorations.length > 0 && (
                    <div className="mb-6 grid grid-cols-3 gap-3">
                      {lostDecorations.map((decorationId) => (
                        <div
                          key={decorationId}
                          className="flex flex-col items-center gap-2 p-3 rounded-xl bg-zinc-800/50 border border-zinc-700/50"
                        >
                          <div className="relative w-12 h-12">
                            <img
                              src={`${DECORATION_BASE}${decorationId}.png`}
                              alt={formatName(decorationId)}
                              className="w-full h-full object-contain opacity-40 grayscale"
                            />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Lock className="w-5 h-5 text-zinc-500" />
                            </div>
                          </div>
                          <span className="text-[10px] text-zinc-500 text-center truncate w-full">
                            {formatName(decorationId)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Button */}
                  <Button
                    onClick={onClose}
                    variant="outline"
                    className="w-full border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium rounded-xl h-11"
                  >
                    I Understand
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

export default TierDownModal;
