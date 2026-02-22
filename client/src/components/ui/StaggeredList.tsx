import { type ElementType } from 'react';
import { cn } from '../../utils/cn';

interface StaggeredListProps {
  children: React.ReactNode;
  className?: string;
  /** HTML element to render as. Defaults to 'div'. */
  as?: ElementType;
}

/**
 * Wraps children in a container that applies a staggered fade-in animation
 * to each direct child element using CSS animation-delay via nth-child rules.
 *
 * The animation delays are defined in index.css under the `.staggered-list` class.
 * Each child gets a 30ms incremental delay (up to 10 children, then all remaining
 * children animate together at 300ms).
 */
export function StaggeredList({ children, className, as: Tag = 'div' }: StaggeredListProps) {
  return (
    <Tag className={cn('staggered-list', className)}>
      {children}
    </Tag>
  );
}
