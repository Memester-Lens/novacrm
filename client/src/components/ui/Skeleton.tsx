import { cn } from '../../utils/cn';

interface SkeletonProps {
  width?: string;
  height?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'full';
  className?: string;
}

const roundedStyles = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  full: 'rounded-full',
};

export function Skeleton({ width, height, rounded = 'md', className }: SkeletonProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden bg-gray-200',
        roundedStyles[rounded],
        className
      )}
      style={{ width, height }}
    >
      <div className="absolute inset-0 animate-shimmer" />
    </div>
  );
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          height="14px"
          className={i === lines - 1 ? 'w-2/3' : 'w-full'}
          rounded="sm"
        />
      ))}
    </div>
  );
}

export function SkeletonCircle({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <Skeleton
      width={`${size}px`}
      height={`${size}px`}
      rounded="full"
      className={className}
    />
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-lg border border-gray-100 bg-white p-4 shadow-card', className)}>
      <div className="flex items-center gap-3 mb-4">
        <SkeletonCircle size={36} />
        <div className="flex-1 space-y-2">
          <Skeleton height="14px" className="w-1/3" rounded="sm" />
          <Skeleton height="12px" className="w-1/2" rounded="sm" />
        </div>
      </div>
      <SkeletonText lines={2} />
    </div>
  );
}
