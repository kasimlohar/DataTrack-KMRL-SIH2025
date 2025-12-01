'use client';

import LogoLoop from '@/components/landing/LogoLoop';
import type { LogoItem } from '@/components/landing/LogoLoop';

const LOGO_LOOP = {
  SPEED: 50,
  DIRECTION: 'left' as const,
  LOGO_HEIGHT: 40,
  GAP: 48,
};

interface TechStackSectionProps {
  logos: LogoItem[];
}

/**
 * TechStackSection Component
 * 
 * Displays a horizontal scrolling loop of technology logos
 * with hover effects and smooth animations.
 */
export const TechStackSection = ({ logos }: TechStackSectionProps) => {
  return (
    <section className="border-b border-border py-12 bg-muted/30 overflow-hidden">
      <div className="container mx-auto px-4 mb-8">
        <div className="mx-auto max-w-6xl text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">Built with Modern Technology</h2>
          <p className="text-xl text-muted-foreground">
            Powered by best-in-class tools and frameworks
          </p>
        </div>
      </div>

      <div className="w-full py-8">
        <LogoLoop
          logos={logos}
          speed={LOGO_LOOP.SPEED}
          direction={LOGO_LOOP.DIRECTION}
          logoHeight={LOGO_LOOP.LOGO_HEIGHT}
          gap={LOGO_LOOP.GAP}
          pauseOnHover
          scaleOnHover
          fadeOut
          ariaLabel="Technology partners"
        />
      </div>
    </section>
  );
};
