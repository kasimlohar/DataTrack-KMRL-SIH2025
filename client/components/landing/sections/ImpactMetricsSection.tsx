'use client';

import { CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { AnimatedNumber } from '@/components/landing/AnimatedNumber';

interface Metric {
  value: string;
  label: string;
  description: string;
}

interface ImpactMetricsSectionProps {
  metrics: Metric[];
}

/**
 * ImpactMetricsSection Component
 * 
 * Displays key impact metrics with animated counters
 * alongside current challenges and benefits.
 */
export const ImpactMetricsSection = ({ metrics }: ImpactMetricsSectionProps) => {
  return (
    <section className="border-b border-border py-24">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-5xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl md:text-5xl font-bold mb-6">Why KMRL Needs DataTrack</h2>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 h-8 w-8 rounded-full bg-destructive/10 flex items-center justify-center">
                    <span className="text-destructive font-bold">×</span>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">Current Challenges</h3>
                    <p className="text-muted-foreground">
                      Thousands of daily documents, manual sorting, routing delays, no automation,
                      compliance risks
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">DataTrack Benefits</h3>
                    <p className="text-muted-foreground">
                      99% accuracy, instant routing, automated workflows, complete transparency,
                      compliance assurance
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <Card className="glass-card p-8">
              <h3 className="text-2xl font-bold mb-6">Impact Metrics</h3>
              <div className="space-y-6">
                {metrics.map((metric, index) => (
                  <div
                    key={index}
                    className={`${
                      index < metrics.length - 1 ? 'border-b border-border pb-6' : ''
                    }`}
                  >
                    <AnimatedNumber value={metric.value} />
                    <div className="font-semibold mb-1">{metric.label}</div>
                    <div className="text-sm text-muted-foreground">{metric.description}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
