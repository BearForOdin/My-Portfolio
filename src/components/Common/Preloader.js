import React, { useEffect, useState, useRef } from "react";
import { motion, animate } from "framer-motion";

const REEL_WORDS = [
  { text: "OWN", accent: false },
  { text: "THE", accent: false },
  { text: "SPACE", accent: true },
];

export default function Preloader({ onReveal, onComplete }) {
  // Single state object so React 17 never flushes multiple unbatched renders on the same tick
  const [step, setStep] = useState({ slotIndex: -1, exiting: false });

  const counterRef = useRef(null);
  const doneRef = useRef(false);
  const onRevealRef = useRef(onReveal);
  const onCompleteRef = useRef(onComplete);
  onRevealRef.current = onReveal;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let cancelled = false;
    let controls = null;
    const timers = [];
    const at = (ms, fn) =>
      timers.push(
        setTimeout(() => {
          if (!cancelled) fn();
        }, ms)
      );

    const startSequence = () => {
      if (cancelled) return;

      // Update percentage directly in DOM (zero React re-renders during 0% -> 100%)
      controls = animate(0, 100, {
        duration: 1.75,
        ease: [0.32, 0, 0.24, 1],
        onUpdate: (latest) => {
          if (counterRef.current) {
            counterRef.current.textContent = `${Math.round(latest)}%`;
          }
        },
      });

      // Clean, continuous single-pass word rollout -> SPACE clears -> silky #0e0e0e dissolve
      at(40, () => setStep({ slotIndex: 0, exiting: false })); // OWN
      at(600, () => setStep({ slotIndex: 1, exiting: false })); // THE
      at(1160, () => setStep({ slotIndex: 2, exiting: false })); // SPACE

      // Roll SPACE out cleanly BEFORE dissolving the dark backdrop so text never clashes with Home
      at(1740, () => setStep({ slotIndex: 3, exiting: false }));

      // Start smooth GPU-composited dissolve right as SPACE clears its mask
      at(2020, () => {
        setStep({ slotIndex: 3, exiting: true });
      });

      // Begin Home Hero rise one beat into the dissolve (separate tick -> zero frame hitch)
      at(2140, () => {
        if (onRevealRef.current) onRevealRef.current();
      });

      // Fallback safety unmount in case tab was backgrounded during fade
      at(3100, () => {
        if (!doneRef.current) {
          doneRef.current = true;
          if (onCompleteRef.current) onCompleteRef.current();
        }
      });
    };

    // Wait briefly for web fonts so typography never flashes/jumps mid-transition
    if (document.fonts && document.fonts.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 450)),
      ]).then(() => requestAnimationFrame(startSequence));
    } else {
      requestAnimationFrame(startSequence);
    }

    return () => {
      cancelled = true;
      if (controls) controls.stop();
      timers.forEach(clearTimeout);
    };
  }, []);

  const handleFadeComplete = () => {
    if (step.exiting && !doneRef.current) {
      doneRef.current = true;
      if (onCompleteRef.current) onCompleteRef.current();
    }
  };

  return (
    <motion.div
      className="pl-overlay"
      role="status"
      aria-label="Loading portfolio"
      initial={{ opacity: 1 }}
      animate={{ opacity: step.exiting ? 0 : 1 }}
      transition={
        step.exiting
          ? { duration: 0.72, delay: 0, ease: [0.22, 1, 0.36, 1] }
          : { duration: 0 }
      }
      onAnimationComplete={handleFadeComplete}
      style={{ pointerEvents: step.exiting ? "none" : "all" }}
    >
      <div className="pl-inner">
        <div className="pl-left-stage">
          <div className="pl-word-wrap" aria-label="OWN THE SPACE">
            <motion.div
              className="pl-word-rail"
              initial={{ y: "100%" }}
              animate={{ y: `${-step.slotIndex * 100}%` }}
              transition={{
                duration: step.slotIndex === 3 ? 0.3 : 0.36,
                ease: [0.37, 0, 0.63, 1],
              }}
            >
              {REEL_WORDS.map((w) => (
                <div
                  key={w.text}
                  className={`pl-reel-word ${w.accent ? "pl-word-accent" : ""}`}
                >
                  {w.text}
                </div>
              ))}
            </motion.div>
          </div>
        </div>

        <motion.div
          ref={counterRef}
          className="pl-counter"
          initial={{ opacity: 0, y: 8 }}
          animate={{
            opacity: step.slotIndex === 3 ? 0 : 1,
            y: step.slotIndex === 3 ? -8 : 0,
          }}
          transition={{ duration: 0.26, ease: [0.455, 0.03, 0.515, 0.955] }}
        >
          0%
        </motion.div>
      </div>
    </motion.div>
  );
}
