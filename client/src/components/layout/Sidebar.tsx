import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Building2, Users, Target, Settings, PanelLeftClose, PanelLeft, LogOut, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { getInitials } from '../../utils/format';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/accounts', label: 'Accounts', icon: Building2 },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/opportunities', label: 'Opportunities', icon: Target },
];

export function Sidebar() {
  const location = useLocation();
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const mobileSidebarOpen = useUIStore((s) => s.mobileSidebarOpen);
  const setMobileSidebarOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname, setMobileSidebarOpen]);

  return (
    <>
      {/* Backdrop overlay for mobile */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity duration-200"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 h-screen bg-navy-900 text-white flex flex-col transition-all duration-200 z-50',
          // Mobile: slide in/out from left
          'max-md:-translate-x-full max-md:w-64',
          mobileSidebarOpen && 'max-md:translate-x-0',
          // Desktop: normal collapsed behavior
          'md:translate-x-0',
          collapsed ? 'md:w-16' : 'md:w-64'
        )}
      >
        {/* Logo */}
        <div className={cn('flex items-center h-14 border-b border-white/10', collapsed ? 'md:justify-center md:px-2' : 'px-4')}>
          <div className="flex items-center gap-2 flex-1">
            <div className="h-8 w-8 rounded-lg bg-indigo-500 flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-bold text-white">N</span>
            </div>
            <span className={cn('text-base font-bold tracking-tight', collapsed && 'md:hidden')}>NovaCRM</span>
          </div>
          {/* Close button on mobile */}
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="md:hidden p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-2 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.to || location.pathname.startsWith(item.to + '/');
            const Icon = item.icon;

            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150',
                  collapsed && 'md:justify-center md:px-2',
                  isActive
                    ? 'bg-white/10 text-white border-l-2 border-indigo-400'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                <span className={cn(collapsed && 'md:hidden')}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom section */}
        <div className="border-t border-white/10 p-2 space-y-1">
          <Link
            to="/settings"
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors duration-150',
              collapsed && 'md:justify-center md:px-2'
            )}
          >
            <Settings className="h-5 w-5 flex-shrink-0" />
            <span className={cn(collapsed && 'md:hidden')}>Settings</span>
          </Link>

          {/* User info */}
          {user && (
            <div className={cn('flex items-center gap-3 px-3 py-2', collapsed && 'md:justify-center md:px-2')}>
              <div className="h-8 w-8 rounded-full bg-indigo-500/30 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-medium text-indigo-300">
                  {getInitials(user.firstName, user.lastName)}
                </span>
              </div>
              <div className={cn('flex-1 min-w-0', collapsed && 'md:hidden')}>
                <p className="text-sm font-medium text-white truncate">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs text-gray-400 truncate">{user.email}</p>
              </div>
            </div>
          )}

          <button
            onClick={logout}
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors duration-150 w-full',
              collapsed && 'md:justify-center md:px-2'
            )}
          >
            <LogOut className="h-5 w-5 flex-shrink-0" />
            <span className={cn(collapsed && 'md:hidden')}>Logout</span>
          </button>

          {/* Collapse toggle - only on desktop */}
          <button
            onClick={toggleSidebar}
            className={cn(
              'hidden md:flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors duration-150 w-full',
              collapsed && 'justify-center px-2'
            )}
          >
            {collapsed ? (
              <PanelLeft className="h-5 w-5" />
            ) : (
              <>
                <PanelLeftClose className="h-5 w-5 flex-shrink-0" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
