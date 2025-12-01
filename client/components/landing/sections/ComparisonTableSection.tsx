'use client';

import { CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface ComparisonRow {
  challenge: string;
  solution: {
    title: string;
    description: string;
  };
}

interface ComparisonTableSectionProps {
  data: ComparisonRow[];
}

/**
 * ComparisonTableSection Component
 * 
 * Displays a side-by-side comparison of current challenges
 * vs DataTrack solutions in a responsive table format.
 */
export const ComparisonTableSection = ({ data }: ComparisonTableSectionProps) => {
  return (
    <section className="border-b border-border py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Transform Your Document Workflow</h2>
            <p className="text-xl text-muted-foreground">See the difference DataTrack makes</p>
          </div>

          <Card className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-6 w-1/2">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-destructive/10 flex items-center justify-center">
                          <span className="text-destructive font-bold text-lg">×</span>
                        </div>
                        <span className="text-xl font-bold text-destructive">Current Challenges</span>
                      </div>
                    </th>
                    <th className="text-left p-6 w-1/2 bg-primary/5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <CheckCircle2 className="h-6 w-6 text-primary" />
                        </div>
                        <span className="text-xl font-bold text-primary">DataTrack Solutions</span>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((row, index) => (
                    <tr
                      key={index}
                      className={`${
                        index < data.length - 1 ? 'border-b border-border' : ''
                      } hover:bg-muted/30 transition-colors`}
                    >
                      <td className="p-6">
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 h-6 w-6 rounded-full bg-destructive/10 flex items-center justify-center mt-1">
                            <span className="text-destructive font-bold text-xs">×</span>
                          </div>
                          <p className="text-sm">{row.challenge}</p>
                        </div>
                      </td>
                      <td className="p-6 bg-primary/5">
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center mt-1">
                            <CheckCircle2 className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-primary text-sm mb-1">
                              {row.solution.title}
                            </h4>
                            <p className="text-sm text-muted-foreground">{row.solution.description}</p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};
