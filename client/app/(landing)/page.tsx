'use client';

import { motion, useScroll, useTransform } from 'motion/react';
import CircularText from '@/components/landing/CircularText';
import { HeroSection } from '@/components/landing/sections/HeroSection';
import { ProcessStepsSection } from '@/components/landing/sections/ProcessStepsSection';
import { TechStackSection } from '@/components/landing/sections/TechStackSection';
import { KeyFeaturesSection } from '@/components/landing/sections/KeyFeaturesSection';
import { ComparisonTableSection } from '@/components/landing/sections/ComparisonTableSection';
import { ImpactMetricsSection } from '@/components/landing/sections/ImpactMetricsSection';
import { Footer } from '@/components/landing/sections/Footer';
import {
  features,
  processSteps,
  metrics,
  comparisonData,
  techLogos,
} from '@/lib/landing-data';

const CIRCULAR_TEXT = {
  TEXT: 'DATATRACK*SIH2025*',
  SPIN_DURATION: 20,
};

/**
 * Landing Page Component
 * 
 * Main landing page for DataTrack KMRL application.
 * Includes hero section, features, tech stack, process steps,
 * comparison table, impact metrics, and footer.
 */
export default function LandingPage() {
  const { scrollYProgress } = useScroll();
  const rotate = useTransform(scrollYProgress, [0, 1], [0, 360]);

  return (
    <div className="min-h-screen bg-background landing-page">
      <HeroSection />
      <ProcessStepsSection steps={processSteps} />
      <TechStackSection logos={techLogos} />
      <KeyFeaturesSection features={features} />
      <ComparisonTableSection data={comparisonData} />
      <ImpactMetricsSection metrics={metrics} />
      <Footer />

      {/* Circular Text - Scroll-synced badge in bottom-right corner */}
      <motion.div className="fixed bottom-8 right-8 z-50" style={{ rotate }}>
        <CircularText text={CIRCULAR_TEXT.TEXT} spinDuration={CIRCULAR_TEXT.SPIN_DURATION} onHover={null} />
      </motion.div>
    </div>
  );
}
