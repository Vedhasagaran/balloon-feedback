import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Balloon {
  id: number;
  color: string;
  rating: number;
  label: string;
}

export interface BalloonFeedbackProps {
  /** Question to ask the user */
  question: string;
  /** Title of the feedback popup */
  title?: string;
  /** Delay in milliseconds before showing the popup (default: 10000) */
  delay?: number;
  /** LocalStorage key to store feedback (default: 'balloonFeedback') */
  storageKey?: string;
  /** Callback when feedback is submitted */
  onFeedback?: (rating: number, label: string) => void;
  /** Custom balloon options (default: 5 balloons from Hate it to Love it) */
  balloons?: Balloon[];
  /** Enable sound on pop (default: true) */
  enableSound?: boolean;
  /** Custom pop sound URL */
  soundUrl?: string;
  /** Position of the popup (default: 'bottom-right') */
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center';
}

const defaultBalloons: Balloon[] = [
  { id: 1, color: '#ef4444', rating: 1, label: 'Hate it' },
  { id: 2, color: '#f97316', rating: 2, label: 'Dislike' },
  { id: 3, color: '#eab308', rating: 3, label: 'Neutral' },
  { id: 4, color: '#22c55e', rating: 4, label: 'Like it' },
  { id: 5, color: '#10b981', rating: 5, label: 'Love it' },
];

const positionClasses = {
  'bottom-right': 'bottom-24 right-6',
  'bottom-left': 'bottom-24 left-6',
  'top-right': 'top-24 right-6',
  'top-left': 'top-24 left-6',
  'center': 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
};

export function BalloonFeedback({
  question,
  title = 'Quick Feedback',
  delay = 10000,
  storageKey = 'balloonFeedback',
  onFeedback,
  balloons = defaultBalloons,
  enableSound = true,
  soundUrl,
  position = 'bottom-right',
}: BalloonFeedbackProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [poppedId, setPoppedId] = useState<number | null>(null);

  useEffect(() => {
    const feedbackSubmitted = localStorage.getItem(storageKey);
    if (feedbackSubmitted) {
      setHasSubmitted(true);
      return;
    }

    const timer = setTimeout(() => {
      setIsOpen(true);
    }, delay);

    return () => clearTimeout(timer);
  }, [delay, storageKey]);

  const playPopSound = () => {
    if (!enableSound) return;

    const audio = new Audio(soundUrl || '/pop-sound.mp3');
    audio.volume = 0.3;
    audio.play().catch(() => {
      // Fallback: Generate pop sound using Web Audio API
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.1);

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    });
  };

  const handleBalloonPop = (id: number, rating: number, label: string) => {
    playPopSound();
    setPoppedId(id);

    localStorage.setItem(storageKey, JSON.stringify({ rating, label, timestamp: Date.now() }));

    if (onFeedback) {
      onFeedback(rating, label);
    }

    setTimeout(() => {
      setHasSubmitted(true);
      setIsOpen(false);
    }, 800);
  };

  if (hasSubmitted || !isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60]"
            onClick={() => setIsOpen(false)}
          />

          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={`fixed ${positionClasses[position]} z-[70] w-80 backdrop-blur-md border-2 rounded-2xl shadow-2xl p-6`}
            style={{
              backgroundColor: 'var(--card, rgba(243, 244, 246, 0.95))',
              borderColor: 'var(--border, rgb(229, 231, 235))',
            }}
          >
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-3 right-3 transition-colors"
              style={{ color: 'var(--muted-foreground, rgb(107, 114, 128))' }}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h3 className="text-lg font-bold mb-1 text-center" style={{ color: 'var(--accent-color, #9333ea)' }}>
              {title}
            </h3>
            <p className="text-center text-sm mb-6" style={{ color: 'var(--muted-foreground, rgb(107, 114, 128))' }}>
              {question}
            </p>

            <div className="flex items-end justify-center gap-3 mb-4">
              {balloons.map((balloon, index) => (
                <div key={balloon.id} className="relative flex flex-col items-center">
                  <motion.div
                    className="text-xs font-medium mb-2 text-center"
                    style={{ color: 'var(--muted-foreground, rgb(107, 114, 128))' }}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    {balloon.label}
                  </motion.div>

                  <motion.button
                    onClick={() => handleBalloonPop(balloon.id, balloon.rating, balloon.label)}
                    className="relative cursor-pointer group"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{
                      opacity: 1,
                      y: [0, -8, 0],
                    }}
                    transition={{
                      opacity: { delay: index * 0.1 },
                      y: {
                        delay: index * 0.1 + 0.3,
                        duration: 2 + index * 0.2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      },
                    }}
                    whileHover={{ scale: 1.15, y: -10 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <AnimatePresence>
                      {poppedId === balloon.id ? (
                        <motion.div className="relative w-12 h-16">
                          {[...Array(8)].map((_, i) => (
                            <motion.div
                              key={i}
                              className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full"
                              style={{ backgroundColor: balloon.color }}
                              initial={{ scale: 1, opacity: 1, x: 0, y: 0 }}
                              animate={{
                                scale: 0,
                                opacity: 0,
                                x: Math.cos((i * Math.PI * 2) / 8) * 40,
                                y: Math.sin((i * Math.PI * 2) / 8) * 40,
                              }}
                              transition={{ duration: 0.6, ease: 'easeOut' }}
                            />
                          ))}
                        </motion.div>
                      ) : (
                        <motion.svg
                          width="48"
                          height="64"
                          viewBox="0 0 48 64"
                          fill="none"
                          className="drop-shadow-lg"
                        >
                          <ellipse cx="24" cy="26" rx="18" ry="22" fill={balloon.color} opacity="0.95" />
                          <path
                            d="M 24 48 Q 22 52, 24 56"
                            stroke={balloon.color}
                            strokeWidth="1.5"
                            fill="none"
                          />
                          <ellipse cx="18" cy="20" rx="6" ry="9" fill="white" opacity="0.5" />
                          <ellipse cx="24" cy="26" rx="16" ry="20" fill="black" opacity="0.1" />
                        </motion.svg>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </div>
              ))}
            </div>

            <motion.p
              className="text-center text-xs"
              style={{ color: 'var(--muted-foreground, rgb(107, 114, 128))' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              Pop a balloon to share your thoughts!
            </motion.p>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
