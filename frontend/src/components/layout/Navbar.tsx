import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, MessageCircle, LogOut, User, Globe } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useLanguageStore } from '../../store/languageStore';

interface NavbarProps {
  onToggleSidebar?: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const location = useLocation();
  const { user, clearAuth } = useAuthStore();
  const { language, isRtl, toggleLanguage, t } = useLanguageStore();

  const handleLogout = () => {
    clearAuth();
    window.location.href = '/login';
  };

  return (
    <header className="border-b border-border bg-surface/80 backdrop-blur z-40 relative">
      <div className="flex w-full items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            title={t('toggleSidebar')}
            className="inline-flex items-center justify-center rounded-xl border border-border bg-surfaceMuted p-2 text-slate-300 hover:bg-surface focus:outline-none focus:ring-2 focus:ring-primary md:hidden"
          >
            <span className="sr-only">{t('toggleSidebar')}</span>
            <span className="h-0.5 w-5 bg-slate-200" />
            <span className="mt-1 h-0.5 w-5 bg-slate-200" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight">{t('appName')}</div>
              <div className="text-xs text-slate-400">{t('appSubtitle')}</div>
            </div>
          </div>
        </div>

        <nav className="flex items-center gap-2 sm:gap-3">
          {/* Language / RTL Switcher Button */}
          <button
            type="button"
            onClick={toggleLanguage}
            title={t('switchLanguageTitle')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surfaceMuted px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-surface hover:border-primary/50 transition focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
          >
            <Globe className="h-3.5 w-3.5 text-primary" />
            <span>{t('langSwitch')}</span>
          </button>

          <Link
            to="/chat"
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
              location.pathname.startsWith('/chat')
                ? 'bg-primary/10 text-primary'
                : 'text-slate-300 hover:bg-surfaceMuted'
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            {t('chat')}
          </Link>
          <Link
            to="/dashboard"
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
              location.pathname.startsWith('/dashboard')
                ? 'bg-primary/10 text-primary'
                : 'text-slate-300 hover:bg-surfaceMuted'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            {t('dashboard')}
          </Link>
          <Link
            to="/profile"
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
              location.pathname.startsWith('/profile')
                ? 'bg-primary/10 text-primary'
                : 'text-slate-300 hover:bg-surfaceMuted'
            }`}
          >
            <User className="h-4 w-4" />
            {t('profile')}
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 rounded-xl bg-surfaceMuted px-3 py-1.5 text-xs">
            <div className="hidden flex-col sm:flex text-start">
              <span className="font-medium text-slate-100">{user?.name}</span>
              <span className="text-[11px] text-slate-400">{user?.email}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1 text-xs text-slate-300 transition hover:bg-surfaceMuted hover:text-rose-400 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <LogOut className="h-3 w-3" />
              {t('logout')}
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;


