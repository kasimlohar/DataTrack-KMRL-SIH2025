'use client';

import { Card } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';

interface ProcessStep {
  title: string;
  description: string;
  icon: LucideIcon;
}

interface ProcessStepsProps {
  steps: ProcessStep[];
}

/**
 * ProcessStepsSection Component
 * 
 * Displays the six-step document processing workflow
 * in a responsive grid layout.
 */
export const ProcessStepsSection = ({ steps }: ProcessStepsProps) => {
  return (
    <section className="border-b border-border py-24">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">How DataTrack Works</h2>
            <p className="text-xl text-muted-foreground">Six-step intelligent document processing</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {steps.map((step, index) => (
              <Card
                key={index}
                className="glass-card hover-shine p-6 animate-slide-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <step.icon className="h-6 w-6" />
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-primary mb-2">Step {index + 1}</div>
                    <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
