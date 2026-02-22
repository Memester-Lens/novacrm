import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { CommandPalette } from './CommandPalette';
import { ConnectionStatus } from './ConnectionStatus';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { ToastContainer } from '../ui/Toast';
import { cn } from '../../utils/cn';
import { getInitials } from '../../utils/format';

export function AppShell() {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleMobileSidebar = useUIStore((s) => s.toggleMobileSidebar);
  const user = useAuthStore((s) => s.user);

  return (
    <div className="min-h-screen bg-gray-50">
      <ConnectionStatus />
      <Sidebar />

      {/* Mobile header bar */}
      <div className="sticky top-0 z-30 md:hidden bg-navy-900 text-white h-14 flex items-center justify-between px-4">
        <button
          onClick={toggleMobileSidebar}
          className="p-2 -ml-2 rounded-md hover:bg-white/10 transition-colors duration-150"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-indigo-500 flex items-center justify-center">
            <span className="text-xs font-bold text-white">N</span>
          </div>
          <span className="text-sm font-bold tracking-tight">NovaCRM</span>
        </div>
        {user ? (
          <div className="h-8 w-8 rounded-full bg-indigo-500/30 flex items-center justify-center">
            <span className="text-xs font-medium text-indigo-300">
              {getInitials(user.firstName, user.lastName)}
            </span>
          </div>
        ) : (
          <div className="w-8" />
        )}
      </div>

      {/* Main content area */}
      <div className={cn(
        'transition-all duration-200',
        // Mobile: full width, no margin (sidebar is an overlay)
        'ml-0',
        // Desktop: offset by sidebar width
        collapsed ? 'md:ml-16' : 'md:ml-64'
      )}>
        <main className="max-w-[1400px] mx-auto px-4 py-4 md:px-8 md:py-6">
          <Outlet />
        </main>
      </div>
      <ToastContainer />
      <CommandPalette />
    </div>
  );
}
