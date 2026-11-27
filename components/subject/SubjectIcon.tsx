import {
  BookOpen,
  BookOpenText,
  CodeXml,
  Feather,
  Globe,
  Library,
  Monitor,
  ScrollText,
  ShieldCheck,
  Sigma,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  english: Globe,
  russian: BookOpenText,
  german: Library,
  arabic: ScrollText,
  uzbek: Feather,
  math: Sigma,
  programming: CodeXml,
  cybersecurity: ShieldCheck,
  "computer-literacy": Monitor,
};

export function SubjectIcon({ id, className }: { id: string; className?: string }) {
  const Icon = icons[id] ?? BookOpen;
  return <Icon className={className} strokeWidth={1.5} aria-hidden />;
}
