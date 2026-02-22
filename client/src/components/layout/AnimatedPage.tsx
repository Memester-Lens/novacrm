import { cn } from '../../utils/cn';

interface AnimatedPageProps {
  children: React.ReactNode;
  className?: string;
}

export function AnimatedPage({ children, className }: AnimatedPageProps) {
  return (
    <div
      className={cn(
        'animate-fade-in',
        className
      )}
      style={{
        animationDuration: '250ms',
        animationFillMode: 'both',
        animationTimingFunction: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
      }}
    >
      {children}
    </div>
  );
}
