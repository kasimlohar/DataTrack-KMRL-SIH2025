'use client';

import { Sparkles, Play } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { CardContainer, CardBody, CardItem } from '@/components/landing/3d-card';
import LaserFlow from '@/components/landing/LaserFlow';

const LASER_FLOW = {
  HORIZONTAL_BEAM_OFFSET: 0.25,
  VERTICAL_BEAM_OFFSET: 0.0,
  COLOR: '#4C1D95',
  FOG_INTENSITY: 0.85,
  WISP_INTENSITY: 10.0,
  FLOW_STRENGTH: 0.5,
  DECAY: 1.3,
  HORIZONTAL_SIZING: 0.32,
};

const CARD_3D = {
  TRANSLATE_Z: 50,
  ROTATE_X: 3,
  ROTATE_Z: 0,
};

/**
 * HeroSection Component
 * 
 * Main hero section with animated background, call-to-action buttons,
 * and 3D dashboard mockup.
 */
export const HeroSection = () => {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="absolute inset-0 bg-background" />
      <div className="absolute inset-0" style={{ background: 'var(--gradient-hero)' }} />

      {/* LaserFlow Background Effect */}
      <div className="absolute inset-0 z-0" style={{ transform: 'translate(-4.5%, -3.7%)' }}>
        <LaserFlow
          horizontalBeamOffset={LASER_FLOW.HORIZONTAL_BEAM_OFFSET}
          verticalBeamOffset={LASER_FLOW.VERTICAL_BEAM_OFFSET}
          color={LASER_FLOW.COLOR}
          fogIntensity={LASER_FLOW.FOG_INTENSITY}
          wispIntensity={LASER_FLOW.WISP_INTENSITY}
          flowStrength={LASER_FLOW.FLOW_STRENGTH}
          decay={LASER_FLOW.DECAY}
          horizontalSizing={LASER_FLOW.HORIZONTAL_SIZING}
        />
      </div>

      <div className="container relative z-10 mx-auto px-4 py-20 md:py-32">
        <div className="mx-auto max-w-6xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-2 text-sm text-primary animate-fade-in">
            <Sparkles className="h-4 w-4" />
            <span>Built for Kochi Metro Rail Limited</span>
          </div>

          <h1 className="mb-6 text-5xl md:text-7xl font-bold tracking-tight animate-slide-up drop-shadow-2xl">
            <span
              style={{
                background: 'linear-gradient(to bottom, #ffffff, #696969)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Automation That Moves as
              <br />
              fast as the metro
            </span>
          </h1>

          <p
            className="mx-auto mb-10 max-w-3xl animate-slide-up"
            style={{
              animationDelay: '0.1s',
              fontFamily: 'Inter, sans-serif',
              fontWeight: 400,
              fontSize: '17px',
              color: '#A7A7B3',
              letterSpacing: '0.2px',
              lineHeight: '155%',
            }}
          >
            Automate document intake, OCR (Malayalam + English), classification, routing, compliance
            tracking, and secure archival. Transform your document workflows with enterprise-grade AI.
          </p>

          <div
            className="flex flex-col sm:flex-row items-center justify-center gap-8 mb-16 animate-slide-up"
            style={{ animationDelay: '0.2s' }}
          >
            <Link href="/login">
              <button
                className="group relative px-8 py-2.5 text-sm font-semibold text-white rounded-[12px] transition-all active:translate-y-[1px]"
                style={{
                  background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)',
                  boxShadow:
                    'inset 0 1px 0 0 rgba(255, 255, 255, 0.15), 0 4px 0 0 #3B1875, 0 5px 8px 0 rgba(0, 0, 0, 0.3), inset 0 -1px 2px 0 rgba(0, 0, 0, 0.25)',
                }}
              >
                Get Started
              </button>
            </Link>
            <a
              href="https://www.youtube.com/watch?v=mR9UsF9st2A"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 text-white transition-colors text-sm font-medium group"
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-white transition-all group-hover:rotate-90 group-hover:border-primary duration-300">
                <Play className="h-3.5 w-3.5 ml-0.5 fill-white group-hover:fill-primary transition-colors duration-300" />
              </div>
              <span>Watch video</span>
            </a>
          </div>

          <div
            className="relative mx-auto max-w-5xl animate-scale-in"
            style={{ animationDelay: '0.3s' }}
          >
            <CardContainer containerClassName="py-0">
              <CardBody className="w-full h-auto group/card relative">
                <CardItem
                  translateZ={CARD_3D.TRANSLATE_Z}
                  rotateX={CARD_3D.ROTATE_X}
                  rotateZ={CARD_3D.ROTATE_Z}
                  className="w-full"
                >
                  <div
                    className="relative rounded-3xl overflow-hidden shadow-2xl"
                    style={{
                      border: '1.5px solid transparent',
                      background:
                        'linear-gradient(#060010, #060010) padding-box, linear-gradient(135deg, #6D28D9, #4C1D95, #6D28D9) border-box',
                      boxShadow:
                        '0 0 30px rgba(109, 40, 217, 0.4), 0 0 50px rgba(109, 40, 217, 0.2), inset 0 0 15px rgba(109, 40, 217, 0.1)',
                    }}
                  >
                    <Image
                      src="/landing/dashboard-mockup.avif"
                      alt="DataTrack Dashboard"
                      width={1920}
                      height={1080}
                      className="w-full h-auto group-hover/card:shadow-xl"
                      priority
                    />
                  </div>
                </CardItem>
              </CardBody>
            </CardContainer>
          </div>
        </div>
      </div>
    </section>
  );
};
