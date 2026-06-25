import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, MessageCircle, LogOut, User, Globe } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

interface NavbarProps {
  onToggleSidebar?: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const location = useLocation();
  const { user, clearAuth } = useAuthStore();
  const [isRtl, setIsRtl] = React.useState(document.documentElement.dir === 'rtl');

  const handleLogout = () => {
    clearAuth();
    window.location.href = '/login';
  };

  const toggleDir = () => {
    const next = !isRtl;
    setIsRtl(next);
    document.documentElement.dir = next ? 'rtl' : 'ltr';
  };

  return (
    <header className="border-b border-border bg-surface/80 backdrop-blur z-40 relative">
      <div className="flex w-full items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="mr-1 inline-flex items-center justify-center rounded-xl border border-border bg-surfaceMuted p-2 text-slate-300 hover:bg-surface focus:outline-none focus:ring-2 focus:ring-primary md:hidden"
          >
            <span className="sr-only">Toggle sidebar</span>
            <span className="h-0.5 w-5 bg-slate-200" />
            <span className="mt-1 h-0.5 w-5 bg-slate-200" />
          </button>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight">Empathetic Chatbot</div>
              <div className="text-xs text-slate-400">for Employee Support</div>
            </div>
          </div>
        </div>

        <nav className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggleDir}
            title={isRtl ? 'Switch to LTR' : 'Switch to RTL'}
            className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-surfaceMuted transition"
          >
            <Globe className="h-4 w-4" />
            <span className="hidden sm:inline">{isRtl ? 'LTR' : 'RTL'}</span>
          </button>

          <Link
            to="/chat"
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm transition ${
              location.pathname.startsWith('/chat')
                ? 'bg-primary/10 text-primary'
                : 'text-slate-300 hover:bg-surfaceMuted'
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            Chat
          </Link>
          <Link
            to="/dashboard"
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm transition ${
              location.pathname.startsWith('/dashboard')
                ? 'bg-primary/10 text-primary'
                : 'text-slate-300 hover:bg-surfaceMuted'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </Link>
          <Link
            to="/profile"
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm transition ${
              location.pathname.startsWith('/profile')
                ? 'bg-primary/10 text-primary'
                : 'text-slate-300 hover:bg-surfaceMuted'
            }`}
          >
            <User className="h-4 w-4" />
            Profile
          </Link>

          <div className="flex items-center gap-3 rounded-xl bg-surfaceMuted px-3 py-2 text-xs">
            <div className="hidden flex-col text-right sm:flex">
              <span className="font-medium text-slate-100">{user?.name}</span>
              <span className="text-[11px] text-slate-400">{user?.email}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1 text-xs text-slate-300 transition hover:bg-surfaceMuted focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <LogOut className="h-3 w-3" />
              Logout
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
};


export default Navbar;

