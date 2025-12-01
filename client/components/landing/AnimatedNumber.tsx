'use client';

import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: string;
  duration?: number;
}

/**
 * AnimatedNumber Component
 * 
 * Displays an animated counter that animates from 0 to the target value
 * when it becomes visible in the viewport.
 * 
 * @param value - The target value to count to (e.g., "70%")
 * @param duration - Animation duration in milliseconds
 */
export const AnimatedNumber = ({ value, duration = 2000 }: AnimatedNumberProps) => {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);

  const numericValue = parseInt(value);
  const suffix = value.replace(/[0-9]/g, '');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimated) {
          setHasAnimated(true);

          const startTime = Date.now();
          const animate = () => {
            const now = Date.now();
            const progress = Math.min((now - startTime) / duration, 1);

            // easeOutExpo for smoother animation
            const easeValue = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
            const currentCount = Math.floor(easeValue * numericValue);

            setCount(currentCount);

            if (progress < 1) {
              requestAnimationFrame(animate);
            }
          };

          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.1 }
    );

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    return () => observer.disconnect();
  }, [numericValue, duration, hasAnimated]);

  return (
    <div ref={elementRef} className="text-4xl font-bold gradient-text mb-2 tabular-nums">
      {count}
      {suffix}
    </div>
  );
};

export default AnimatedNumber;
