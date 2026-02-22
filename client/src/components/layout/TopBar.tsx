import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '../../utils/cn';

interface TopBarProps {
  breadcrumbs?: Array<{ label: string; href?: string }>;
  actions?: React.ReactNode;
}

export function TopBar({ breadcrumbs = [], actions }: TopBarProps) {
  return (
    <header className="border-b border-gray-200 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between px-4 py-3 sm:px-8 sm:h-14 gap-2 sm:gap-0">
      <nav className="flex items-center gap-1.5 text-sm min-w-0 overflow-hidden">
        <Link to="/dashboard" className="text-gray-400 hover:text-gray-600 transition-colors duration-150 flex-shrink-0">
          <Home className="h-4 w-4" />
        </Link>
        {breadcrumbs.map((crumb, i) => (
          <span key={i} className="flex items-center gap-1.5 min-w-0">
            <ChevronRight className="h-3.5 w-3.5 text-gray-300 flex-shrink-0" />
            {crumb.href ? (
              <Link
                to={crumb.href}
                className={cn(
                  'transition-colors duration-150 truncate',
                  i === breadcrumbs.length - 1
                    ? 'font-medium text-gray-900'
                    : 'text-gray-500 hover:text-gray-700'
                )}
              >
                {crumb.label}
              </Link>
            ) : (
              <span className={cn(
                'truncate',
                i === breadcrumbs.length - 1 ? 'font-medium text-gray-900' : 'text-gray-500'
              )}>
                {crumb.label}
              </span>
            )}
          </span>
        ))}
      </nav>
      {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
    </header>
  );
}
