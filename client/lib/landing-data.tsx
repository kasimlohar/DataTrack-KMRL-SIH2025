/**
 * Landing page data structures
 */

import {
  ScanText,
  FolderTree,
  Brain,
  Shield,
  Archive,
  BarChart3,
  Search,
  Cloud,
  Upload,
  Route,
  FileCheck,
  LucideIcon,
} from 'lucide-react';
import {
  SiNextdotjs,
  SiNodedotjs,
  SiExpress,
  SiPrisma,
  SiPostgresql,
  SiDocker,
  SiKubernetes,
  SiReact,
  SiTailwindcss,
  SiTypescript,
  SiGoogle,
} from 'react-icons/si';
import type { LogoItem } from '@/components/landing/LogoLoop';

export interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
}

export interface ProcessStep {
  icon: LucideIcon;
  title: string;
  description: string;
}

export interface Metric {
  value: string;
  label: string;
  description: string;
}

export interface ComparisonRow {
  challenge: string;
  solution: {
    title: string;
    description: string;
  };
}

export const features: Feature[] = [
  {
    icon: ScanText,
    title: 'AI-Powered OCR',
    description: 'Advanced OCR supporting both Malayalam and English with 99% accuracy',
  },
  {
    icon: FolderTree,
    title: 'Auto Classification',
    description: 'Intelligent document categorization and automated routing to departments',
  },
  {
    icon: Brain,
    title: 'AI Assistant',
    description: 'Smart document search and instant answers powered by advanced AI',
  },
  {
    icon: Shield,
    title: 'Compliance & Audit',
    description: 'Complete audit trail with compliance validation and tracking',
  },
  {
    icon: Archive,
    title: 'Secure Archival',
    description: 'Enterprise-grade secure storage with intelligent retrieval',
  },
  {
    icon: BarChart3,
    title: 'Dashboard Insights',
    description: 'Real-time analytics and workflow monitoring',
  },
  {
    icon: Search,
    title: 'Smart Search',
    description: 'AI-powered semantic search across all documents',
  },
  {
    icon: Cloud,
    title: 'Cloud-Native',
    description: 'Docker & Kubernetes deployment for scalability',
  },
];

export const processSteps: ProcessStep[] = [
  {
    icon: Upload,
    title: 'Document Ingestion',
    description: 'Upload from email, scanner, or digital sources',
  },
  {
    icon: ScanText,
    title: 'AI OCR + Understanding',
    description: 'Extract and understand content in Malayalam & English',
  },
  {
    icon: FolderTree,
    title: 'Auto Classification',
    description: 'AI categorizes and tags documents automatically',
  },
  {
    icon: Route,
    title: 'Department Routing',
    description: 'Smart routing to relevant departments',
  },
  {
    icon: FileCheck,
    title: 'Compliance Validation',
    description: 'Automated compliance checks and verification',
  },
  {
    icon: Archive,
    title: 'Secure Archival + AI Search',
    description: 'Secure storage with intelligent retrieval',
  },
];

export const metrics: Metric[] = [
  {
    value: '70%',
    label: 'Faster Processing',
    description: 'Document handling time reduced significantly',
  },
  {
    value: '99%',
    label: 'OCR Accuracy',
    description: 'High accuracy for Malayalam & English',
  },
  {
    value: '80%',
    label: 'Workload Reduction',
    description: 'Auto-routing eliminates manual work',
  },
];

export const comparisonData: ComparisonRow[] = [
  {
    challenge: 'Thousands of daily documents creating organizational chaos',
    solution: {
      title: '99% Accuracy',
      description: 'OCR accuracy eliminates rework',
    },
  },
  {
    challenge: 'Manual processing delays and productivity bottlenecks',
    solution: {
      title: '70% Faster Speed',
      description: 'Document processing accelerated',
    },
  },
  {
    challenge: 'No intelligent routing leading to document loss',
    solution: {
      title: '80% Efficiency Gain',
      description: 'Manual workload reduction',
    },
  },
  {
    challenge: 'Compliance tracking nightmares and audit risks',
    solution: {
      title: 'Full Transparency',
      description: 'Complete audit trails & compliance',
    },
  },
];

export const techLogos: LogoItem[] = [
  {
    node: <SiNextdotjs className="text-5xl text-muted-foreground hover:text-foreground transition-colors" />,
    title: 'Next.js',
    href: 'https://nextjs.org',
  },
  {
    node: <SiReact className="text-5xl text-muted-foreground hover:text-[#61DAFB] transition-colors" />,
    title: 'React',
    href: 'https://react.dev',
  },
  {
    node: <SiTypescript className="text-5xl text-muted-foreground hover:text-[#3178C6] transition-colors" />,
    title: 'TypeScript',
    href: 'https://www.typescriptlang.org',
  },
  {
    node: <SiTailwindcss className="text-5xl text-muted-foreground hover:text-[#06B6D4] transition-colors" />,
    title: 'Tailwind CSS',
    href: 'https://tailwindcss.com',
  },
  {
    node: <SiNodedotjs className="text-5xl text-muted-foreground hover:text-[#339933] transition-colors" />,
    title: 'Node.js',
    href: 'https://nodejs.org',
  },
  {
    node: <SiExpress className="text-5xl text-muted-foreground hover:text-foreground transition-colors" />,
    title: 'Express',
    href: 'https://expressjs.com',
  },
  {
    node: <SiPrisma className="text-5xl text-muted-foreground hover:text-foreground transition-colors" />,
    title: 'Prisma',
    href: 'https://www.prisma.io',
  },
  {
    node: <SiPostgresql className="text-5xl text-muted-foreground hover:text-[#4169E1] transition-colors" />,
    title: 'PostgreSQL',
    href: 'https://www.postgresql.org',
  },
  {
    node: <SiDocker className="text-5xl text-muted-foreground hover:text-[#2496ED] transition-colors" />,
    title: 'Docker',
    href: 'https://www.docker.com',
  },
  {
    node: <SiKubernetes className="text-5xl text-muted-foreground hover:text-[#326CE5] transition-colors" />,
    title: 'Kubernetes',
    href: 'https://kubernetes.io',
  },
  {
    node: <SiGoogle className="text-5xl text-muted-foreground hover:text-foreground transition-colors" />,
    title: 'Google Gemini',
    href: 'https://deepmind.google/technologies/gemini/',
  },
];
