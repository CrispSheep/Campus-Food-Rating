'use client';

import { useEffect, useState } from 'react';

export function RatingCelebration({ trigger }: { trigger: number }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (trigger > 0) {
      setShow(true);
      const timer = setTimeout(() => setShow(false), 1400);
      return () => clearTimeout(timer);
    }
  }, [trigger]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[60] flex items-center justify-center">
      <div className="relative">
        <i className="fas fa-star text-yellow-400 text-9xl celebrate-burst drop-shadow-2xl" />
        {[...Array(8)].map((_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const distance = 80;
          return (
            <i
              key={i}
              className="fas fa-star text-yellow-400 text-2xl absolute sparkle"
              style={{
                top: '50%',
                left: '50%',
                transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px)`,
                animationDelay: `${i * 50}ms`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
