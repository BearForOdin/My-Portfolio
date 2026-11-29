import React, { useEffect, useState, useRef } from "react";

const REEL_WORDS = [
  { text: "OWN", accent: false },
  { text: "THE", accent: false },
  { text: "SPACE", accent: true },
];

export default function Preloader({ onReveal, onComplete }) {
  // Pure CSS compositor-driven states (zero JS frame-by-frame style churn)
  const [slotIndex, setSlotIndex] = useState(-1);
  const [exiting, setExiting] = useState(false);

  const counterRef = useRef(null);
  const doneRef = useRef(false);
  const onRevealRef = useRef(onReveal);
  const onCompleteRef = useRef(onComplete);
  onRevealRef.current = onReveal;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let cancelled = false;
    let rafId = null;
    const timers = [];
    const at = (ms, fn) =>
      timers.push(
        setTimeout(() => {
          if (!cancelled) fn();
        }, ms)
      );

    const startSequence = () => {
      if (cancelled) return;

      // Lightweight native rAF percentage counter writing directly to textContent (zero React re-renders)
      const duration = 1850;
      const startTime = performance.now();
      const tickCounter = (now) => {
        if (cancelled) return;
        const raw = Math.min(1, (now - startTime) / duration);
        // Smooth ease-out cubic
        const eased = 1 - Math.pow(1 - raw, 3);
        if (counterRef.current) {
          counterRef.current.textContent = `${Math.round(eased * 100)}%`;
        }
        if (raw < 1) {
          rafId = requestAnimationFrame(tickCounter);
        }
      };
      rafId = requestAnimationFrame(tickCounter);

      // Silky rhythmic rollout: OWN -> THE -> SPACE -> continuous dissolve directly onto Hero
      at(40, () => setSlotIndex(0)); // OWN
      at(620, () => setSlotIndex(1)); // THE
      at(1200, () => setSlotIndex(2)); // SPACE

      // Begin gentle Hero glide underneath right before the veil dissolves (zero blank cream flash)
      at(1860, () => {
        if (onRevealRef.current) onRevealRef.current();
      });

      // Simultaneous smooth compositor-thread dissolve (SPACE & counter fade out gently with the veil)
      at(1900, () => {
        setExiting(true);
      });

      // Fallback safety unmount
      at(3100, () => {
        if (!doneRef.current) {
          doneRef.current = true;
          if (onCompleteRef.current) onCompleteRef.current();
        }
      });
    };

    if (document.fonts && document.fonts.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]).then(() => requestAnimationFrame(startSequence));
    } else {
      requestAnimationFrame(startSequence);
    }

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      timers.forEach(clearTimeout);
    };
  }, []);

  const handleTransitionEnd = (e) => {
    if (e.target === e.currentTarget && e.propertyName === "opacity" && exiting && !doneRef.current) {
      doneRef.current = true;
      if (onCompleteRef.current) onCompleteRef.current();
    }
  };

  return (
    <div
      className={`pl-overlay ${exiting ? "is-exiting" : ""}`}
      role="status"
      aria-label="Loading portfolio"
      onTransitionEnd={handleTransitionEnd}
    >
      <div className="pl-inner">
        <div className="pl-left-stage">
          <div className={`pl-word-wrap ${exiting ? "is-exiting" : ""}`} aria-label="OWN THE SPACE">
            <div
              className="pl-word-rail"
              style={{ transform: `translate3d(0, ${-slotIndex * 100}%, 0)` }}
            >
              {REEL_WORDS.map((w) => (
                <div
                  key={w.text}
                  className={`pl-reel-word ${w.accent ? "pl-word-accent" : ""}`}
                >
                  {w.text}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          ref={counterRef}
          className={`pl-counter ${exiting ? "is-exiting" : ""}`}
        >
          0%
        </div>
      </div>
    </div>
  );
}
