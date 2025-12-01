'use client';

import { useCallback, useEffect, useMemo, useRef, useState, memo } from 'react';

/**
 * Animation configuration constants
 */
const ANIMATION_CONFIG = {
  SMOOTH_TAU: 0.25, // Smoothing factor for velocity transitions
  MIN_COPIES: 2,     // Minimum number of logo sequence copies
  COPY_HEADROOM: 2,  // Extra copies for smooth infinite scrolling
};

/**
 * Converts a value to CSS length string
 */
const toCssLength = (value: number | string | undefined): string | undefined => 
  typeof value === 'number' ? `${value}px` : (value ?? undefined);

/**
 * Custom hook for observing element resize events
 * Falls back to window resize if ResizeObserver is not available
 */
const useResizeObserver = (
  callback: () => void,
  elements: React.RefObject<HTMLElement>[],
  dependencies: any[]
) => {
  useEffect(() => {
    if (!window.ResizeObserver) {
      // Fallback for browsers without ResizeObserver support
      const handleResize = () => callback();
      window.addEventListener('resize', handleResize);
      callback();
      return () => window.removeEventListener('resize', handleResize);
    }

    const observers = elements.map(ref => {
      if (!ref.current) return null;
      const observer = new ResizeObserver(callback);
      observer.observe(ref.current);
      return observer;
    });

    callback();

    return () => {
      observers.forEach(observer => observer?.disconnect());
    };
  }, [callback, ...dependencies]);
};

/**
 * Custom hook for loading images within the logo sequence
 * Calls onLoad when all images are loaded or errored
 */
const useImageLoader = (
  seqRef: React.RefObject<HTMLElement>,
  onLoad: () => void,
  dependencies: any[]
) => {
  useEffect(() => {
    const images = seqRef.current?.querySelectorAll('img') ?? [];
    
    if (images.length === 0) {
      onLoad();
      return;
    }

    let remainingImages = images.length;
    const handleImageLoad = () => {
      remainingImages -= 1;
      if (remainingImages === 0) onLoad();
    };

    images.forEach(img => {
      const htmlImg = img as HTMLImageElement;
      if (htmlImg.complete) {
        handleImageLoad();
      } else {
        htmlImg.addEventListener('load', handleImageLoad, { once: true });
        htmlImg.addEventListener('error', handleImageLoad, { once: true });
      }
    });

    return () => {
      images.forEach(img => {
        img.removeEventListener('load', handleImageLoad);
        img.removeEventListener('error', handleImageLoad);
      });
    };
  }, [onLoad, ...dependencies]);
};

/**
 * Custom hook for managing the infinite scroll animation loop
 * Uses requestAnimationFrame for smooth 60fps animations
 */
const useAnimationLoop = (
  trackRef: React.RefObject<HTMLElement>,
  targetVelocity: number,
  seqWidth: number,
  seqHeight: number,
  isHovered: boolean,
  hoverSpeed: number | undefined,
  isVertical: boolean
) => {
  const rafRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number | null>(null);
  const offsetRef = useRef(0);
  const velocityRef = useRef(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const seqSize = isVertical ? seqHeight : seqWidth;

    if (seqSize > 0) {
      offsetRef.current = ((offsetRef.current % seqSize) + seqSize) % seqSize;
      const transformValue = isVertical
        ? `translate3d(0, ${-offsetRef.current}px, 0)`
        : `translate3d(${-offsetRef.current}px, 0, 0)`;
      track.style.transform = transformValue;
    }

    const animate = (timestamp: number) => {
      if (lastTimestampRef.current === null) {
        lastTimestampRef.current = timestamp;
      }

      const deltaTime = Math.max(0, timestamp - lastTimestampRef.current) / 1000;
      lastTimestampRef.current = timestamp;

      const target = isHovered && hoverSpeed !== undefined ? hoverSpeed : targetVelocity;

      const easingFactor = 1 - Math.exp(-deltaTime / ANIMATION_CONFIG.SMOOTH_TAU);
      velocityRef.current += (target - velocityRef.current) * easingFactor;

      if (seqSize > 0) {
        let nextOffset = offsetRef.current + velocityRef.current * deltaTime;
        nextOffset = ((nextOffset % seqSize) + seqSize) % seqSize;
        offsetRef.current = nextOffset;

        const transformValue = isVertical
          ? `translate3d(0, ${-offsetRef.current}px, 0)`
          : `translate3d(${-offsetRef.current}px, 0, 0)`;
        track.style.transform = transformValue;
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTimestampRef.current = null;
    };
  }, [targetVelocity, seqWidth, seqHeight, isHovered, hoverSpeed, isVertical]);
};

export interface LogoItem {
  /** Custom React node to render (alternative to image src) */
  node?: React.ReactNode;
  /** Image source URL */
  src?: string;
  /** Responsive image srcSet */
  srcSet?: string;
  /** Responsive image sizes */
  sizes?: string;
  /** Image width */
  width?: number | string;
  /** Image height */
  height?: number | string;
  /** Image alt text */
  alt?: string;
  /** Logo title (used for tooltips and accessibility) */
  title?: string;
  /** Link URL for clickable logos */
  href?: string;
  /** Accessible label for screen readers */
  ariaLabel?: string;
}

export interface LogoLoopProps {
  /** Array of logo items to display */
  logos: LogoItem[];
  /** Scroll speed in pixels per second (default: 120) */
  speed?: number;
  /** Scroll direction (default: 'left') */
  direction?: 'left' | 'right' | 'up' | 'down';
  /** Container width (default: '100%') */
  width?: number | string;
  /** Logo height in pixels (default: 28) */
  logoHeight?: number | string;
  /** Gap between logos in pixels (default: 32) */
  gap?: number;
  /** Pause animation on hover (default: false) */
  pauseOnHover?: boolean;
  /** Custom speed when hovered (overrides pauseOnHover) */
  hoverSpeed?: number;
  /** Enable fade-out effect at edges (default: false) */
  fadeOut?: boolean;
  /** Custom fade-out color (default: auto-detected) */
  fadeOutColor?: string;
  /** Scale logo on hover (default: false) */
  scaleOnHover?: boolean;
  /** Custom render function for logo items */
  renderItem?: (item: LogoItem, key: string) => React.ReactNode;
  /** Accessible label for the component (default: 'Partner logos') */
  ariaLabel?: string;
  /** Additional CSS class names */
  className?: string;
  /** Additional inline styles */
  style?: React.CSSProperties;
}

/**
 * LogoLoop Component
 * 
 * An infinite scrolling logo carousel with smooth animations and hover effects.
 * Supports both horizontal and vertical orientations, and can display either
 * images or custom React nodes.
 */

export const LogoLoop = memo(
  ({
    logos,
    speed = 120,
    direction = 'left',
    width = '100%',
    logoHeight = 28,
    gap = 32,
    pauseOnHover,
    hoverSpeed,
    fadeOut = false,
    fadeOutColor,
    scaleOnHover = false,
    renderItem,
    ariaLabel = 'Partner logos',
    className,
    style
  }: LogoLoopProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const seqRef = useRef<HTMLUListElement>(null);

    const [seqWidth, setSeqWidth] = useState(0);
    const [seqHeight, setSeqHeight] = useState(0);
    const [copyCount, setCopyCount] = useState(ANIMATION_CONFIG.MIN_COPIES);
    const [isHovered, setIsHovered] = useState(false);

    const effectiveHoverSpeed = useMemo(() => {
      if (hoverSpeed !== undefined) return hoverSpeed;
      if (pauseOnHover === true) return 0;
      if (pauseOnHover === false) return undefined;
      return 0;
    }, [hoverSpeed, pauseOnHover]);

    const isVertical = direction === 'up' || direction === 'down';

    const targetVelocity = useMemo(() => {
      const magnitude = Math.abs(speed);
      let directionMultiplier;
      if (isVertical) {
        directionMultiplier = direction === 'up' ? 1 : -1;
      } else {
        directionMultiplier = direction === 'left' ? 1 : -1;
      }
      const speedMultiplier = speed < 0 ? -1 : 1;
      return magnitude * directionMultiplier * speedMultiplier;
    }, [speed, direction, isVertical]);

    const updateDimensions = useCallback(() => {
      const containerWidth = containerRef.current?.clientWidth ?? 0;
      const sequenceRect = seqRef.current?.getBoundingClientRect?.();
      const sequenceWidth = sequenceRect?.width ?? 0;
      const sequenceHeight = sequenceRect?.height ?? 0;
      if (isVertical) {
        const parentHeight = containerRef.current?.parentElement?.clientHeight ?? 0;
        if (containerRef.current && parentHeight > 0) {
          const targetHeight = Math.ceil(parentHeight);
          if (containerRef.current.style.height !== `${targetHeight}px`)
            containerRef.current.style.height = `${targetHeight}px`;
        }
        if (sequenceHeight > 0) {
          setSeqHeight(Math.ceil(sequenceHeight));
          const viewport = containerRef.current?.clientHeight ?? parentHeight ?? sequenceHeight;
          const copiesNeeded = Math.ceil(viewport / sequenceHeight) + ANIMATION_CONFIG.COPY_HEADROOM;
          setCopyCount(Math.max(ANIMATION_CONFIG.MIN_COPIES, copiesNeeded));
        }
      } else if (sequenceWidth > 0) {
        setSeqWidth(Math.ceil(sequenceWidth));
        const copiesNeeded = Math.ceil(containerWidth / sequenceWidth) + ANIMATION_CONFIG.COPY_HEADROOM;
        setCopyCount(Math.max(ANIMATION_CONFIG.MIN_COPIES, copiesNeeded));
      }
    }, [isVertical]);

    useResizeObserver(updateDimensions, [containerRef, seqRef], [logos, gap, logoHeight, isVertical]);

    useImageLoader(seqRef, updateDimensions, [logos, gap, logoHeight, isVertical]);

    useAnimationLoop(trackRef, targetVelocity, seqWidth, seqHeight, isHovered, effectiveHoverSpeed, isVertical);

    const handleMouseEnter = useCallback(() => {
      if (effectiveHoverSpeed !== undefined) setIsHovered(true);
    }, [effectiveHoverSpeed]);
    const handleMouseLeave = useCallback(() => {
      if (effectiveHoverSpeed !== undefined) setIsHovered(false);
    }, [effectiveHoverSpeed]);

    const renderLogoItem = useCallback(
      (item: LogoItem, key: string) => {
        if (renderItem) {
          return (
            <li className="flex-none" style={{ marginRight: isVertical ? 0 : gap, marginBottom: isVertical ? gap : 0 }} key={key} role="listitem">
              {renderItem(item, key)}
            </li>
          );
        }
        const isNodeItem = 'node' in item;
        const content = isNodeItem ? (
          <span className="inline-flex items-center" aria-hidden={!!item.href && !item.ariaLabel}>
            {item.node}
          </span>
        ) : (
          <img
            src={item.src}
            srcSet={item.srcSet}
            sizes={item.sizes}
            width={item.width}
            height={item.height}
            alt={item.alt ?? ''}
            title={item.title}
            loading="lazy"
            decoding="async"
            draggable={false}
            style={{ 
              height: logoHeight, 
              width: 'auto', 
              display: 'block',
              transition: scaleOnHover ? 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)' : undefined
            }}
            className={scaleOnHover ? 'hover:scale-120' : ''}
          />
        );
        const itemAriaLabel = isNodeItem ? (item.ariaLabel ?? item.title) : (item.alt ?? item.title);
        const itemContent = item.href ? (
          <a
            className="inline-flex items-center no-underline rounded hover:opacity-80 focus-visible:outline-2 focus-visible:outline-current"
            href={item.href}
            aria-label={itemAriaLabel || 'logo link'}
            target="_blank"
            rel="noreferrer noopener"
          >
            {content}
          </a>
        ) : (
          content
        );
        return (
          <li 
            className="flex-none" 
            style={{ 
              marginRight: isVertical ? 0 : gap, 
              marginBottom: isVertical ? gap : 0,
              fontSize: logoHeight,
              lineHeight: 1
            }} 
            key={key} 
            role="listitem"
          >
            {itemContent}
          </li>
        );
      },
      [renderItem, gap, logoHeight, isVertical, scaleOnHover]
    );

    const logoLists = useMemo(
      () =>
        Array.from({ length: copyCount }, (_, copyIndex) => (
          <ul
            className={`flex items-center ${isVertical ? 'flex-col' : ''}`}
            key={`copy-${copyIndex}`}
            role="list"
            aria-hidden={copyIndex > 0}
            ref={copyIndex === 0 ? seqRef : undefined}
          >
            {logos.map((item, itemIndex) => renderLogoItem(item, `${copyIndex}-${itemIndex}`))}
          </ul>
        )),
      [copyCount, logos, renderLogoItem, isVertical]
    );

    const containerStyle = useMemo(
      () => ({
        width: isVertical
          ? toCssLength(width) === '100%'
            ? undefined
            : toCssLength(width)
          : (toCssLength(width) ?? '100%'),
        position: 'relative' as const,
        height: isVertical ? '100%' : undefined,
        display: isVertical ? 'inline-block' : undefined,
        ...style
      }),
      [width, style, isVertical]
    );

    return (
      <div ref={containerRef} className={className} style={containerStyle} role="region" aria-label={ariaLabel}>
        <div 
          ref={trackRef}
          style={{
            display: 'flex',
            flexDirection: isVertical ? 'column' : 'row',
            width: isVertical ? '100%' : 'max-content',
            height: isVertical ? 'max-content' : undefined,
            willChange: 'transform',
            userSelect: 'none',
            position: 'relative',
            zIndex: 0
          }}
          onMouseEnter={handleMouseEnter} 
          onMouseLeave={handleMouseLeave}
        >
          {logoLists}
        </div>
      </div>
    );
  }
);

LogoLoop.displayName = 'LogoLoop';

export default LogoLoop;
