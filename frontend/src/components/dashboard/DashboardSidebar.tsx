import React from 'react';
import { LayoutDashboard, Activity, AlertTriangle, BarChart3 } from 'lucide-react';
import { useLanguageStore } from '../../store/languageStore';

export type DashboardCategory = 'overview' | 'analytics' | 'health' | 'escalations';

interface DashboardSidebarProps {
  activeCategory: DashboardCategory;
  onSelectCategory: (category: DashboardCategory) => void;
  isOpen: boolean;
}

const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  activeCategory,
  onSelectCategory,
  isOpen,
}) => {
  const { language, isRtl, t } = useLanguageStore();

  const categories: { id: DashboardCategory; label: string; icon: React.FC<any> }[] = [
    { id: 'overview', label: t('overview'), icon: LayoutDashboard },
    { id: 'analytics', label: t('tokenUsage'), icon: BarChart3 },
    { id: 'health', label: t('serviceHealth'), icon: Activity },
    { id: 'escalations', label: t('escalations'), icon: AlertTriangle },
  ];

  return (
    <aside
      className={`fixed inset-y-16 ${isRtl ? 'right-0 border-l' : 'left-0 border-r'} z-30 w-72 transform border-border bg-surface transition-transform duration-200 md:static md:translate-x-0 ${
        isOpen
          ? 'translate-x-0'
          : isRtl
          ? 'translate-x-full md:translate-x-0'
          : '-translate-x-full md:translate-x-0'
      }`}
      aria-label="Dashboard categories"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-sm font-semibold text-slate-200">{t('dashboardTitle')}</span>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto px-3 py-3 text-sm">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition ${
                  activeCategory === cat.id
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-slate-300 hover:bg-surfaceMuted'
                }`}
              >
                <Icon className={`h-4 w-4 ${activeCategory === cat.id ? 'text-primary' : 'text-slate-400'}`} />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};

export default DashboardSidebar;

