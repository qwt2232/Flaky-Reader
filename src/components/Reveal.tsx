import { ReactNode } from 'react';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

export function Reveal({ children, className = '' }: RevealProps) {
  return <div className={className}>{children}</div>;
}
