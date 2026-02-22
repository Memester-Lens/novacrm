import { cn } from '../../utils/cn';

interface CardProps {
  title?: string;
  actions?: React.ReactNode;
  padding?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Card({ title, actions, padding = true, children, className }: CardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-lg shadow-card border border-gray-100',
        className
      )}
    >
      {(title || actions) && (
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          {title && <h3 className="text-sm font-semibold text-gray-900">{title}</h3>}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn(padding && 'p-4')}>{children}</div>
    </div>
  );
}
