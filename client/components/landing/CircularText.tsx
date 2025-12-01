'use client';

import { useEffect } from 'react';
import { motion, useAnimation, useMotionValue } from 'motion/react';

/**
 * Creates a rotation transition configuration for continuous spinning animation
 */
const getRotationTransition = (duration: number, from: number, loop = true) => ({
  from,
  to: from + 360,
  ease: 'linear' as const,
  duration,
  type: 'tween' as const,
  repeat: loop ? Infinity : 0,
});

/**
 * Creates a complete transition configuration for rotation and scale
 */
const getTransition = (duration: number, from: number) => ({
  rotate: getRotationTransition(duration, from),
  scale: {
    type: 'spring' as const,
    damping: 20,
    stiffness: 300,
  },
});

interface CircularTextProps {
  /** Text to display in circular format - will be split into individual characters */
  text: string;
  /** Duration of one complete rotation in seconds (0 = no auto-spin) */
  spinDuration?: number;
  /** Hover behavior: 'speedUp' | 'slowDown' | 'pause' | 'goBonkers' | null */
  onHover?: 'speedUp' | 'slowDown' | 'pause' | 'goBonkers' | null;
  /** Additional CSS classes */
  className?: string;
}

/**
 * CircularText Component
 * 
 * Displays text arranged in a circle with optional rotation animation.
 * Can be controlled via hover interactions or external rotation values.
 * 
 * @example
 * ```tsx
 * <CircularText text="*DATATRACK*SIH2025*" spinDuration={20} onHover="speedUp" />
 * ```
 */

const CircularText = ({ text, spinDuration = 20, onHover = 'speedUp', className = '' }: CircularTextProps) => {
  const letters = Array.from(text);
  const controls = useAnimation();
  const rotation = useMotionValue(0);

  useEffect(() => {
    const start = rotation.get();
    controls.start({
      rotate: start + 360,
      scale: 1,
      transition: getTransition(spinDuration, start)
    });
  }, [spinDuration, text, onHover, controls, rotation]);

  const handleHoverStart = () => {
    const start = rotation.get();
    if (!onHover) return;

    let transitionConfig;
    let scaleVal = 1;

    switch (onHover) {
      case 'slowDown':
        transitionConfig = getTransition(spinDuration * 2, start);
        break;
      case 'speedUp':
        transitionConfig = getTransition(spinDuration / 4, start);
        break;
      case 'pause':
        transitionConfig = {
          rotate: { type: 'spring' as const, damping: 20, stiffness: 300 },
          scale: { type: 'spring' as const, damping: 20, stiffness: 300 }
        };
        scaleVal = 1;
        break;
      case 'goBonkers':
        transitionConfig = getTransition(spinDuration / 20, start);
        scaleVal = 0.8;
        break;
      default:
        transitionConfig = getTransition(spinDuration, start);
    }

    controls.start({
      rotate: start + 360,
      scale: scaleVal,
      transition: transitionConfig
    });
  };

  const handleHoverEnd = () => {
    const start = rotation.get();
    controls.start({
      rotate: start + 360,
      scale: 1,
      transition: getTransition(spinDuration, start)
    });
  };

  return (
    <motion.div
      className={`circular-text ${className}`}
      style={{ 
        rotate: rotation,
        margin: '0 auto',
        borderRadius: '50%',
        width: '60px',
        height: '60px',
        position: 'relative',
        textAlign: 'center',
        cursor: 'pointer',
        transformOrigin: '50% 50%',
        fontWeight: 900,
        color: '#fff'
      }}
      initial={{ rotate: 0 }}
      animate={controls}
      onMouseEnter={handleHoverStart}
      onMouseLeave={handleHoverEnd}
    >
      {letters.map((letter, i) => {
        const rotationDeg = (360 / letters.length) * i;
        const transform = `rotate(${rotationDeg}deg)`;

        return (
          <span 
            key={i} 
            style={{ 
              transform, 
              WebkitTransform: transform,
              position: 'absolute',
              left: '50%',
              top: 0,
              height: '30px',
              transformOrigin: '0 30px',
              fontSize: '7px',
              fontWeight: 900,
              letterSpacing: '0.5px'
            }}
          >
            {letter}
          </span>
        );
      })}
    </motion.div>
  );
};

export default CircularText;
