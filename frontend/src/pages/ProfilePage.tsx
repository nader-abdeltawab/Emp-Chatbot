import React, { useState } from 'react';
import Navbar from '../components/layout/Navbar';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useLanguageStore } from '../store/languageStore';
import { User, Mail, Shield, Briefcase, Settings, Save, Globe } from 'lucide-react';
import toast from 'react-hot-toast';

const ProfilePage: React.FC = () => {
  const { user } = useAuthStore();
  const { sessions } = useChatStore();
  const { language, isRtl, setLanguage, t } = useLanguageStore();
  
  const [name, setName] = useState(user?.name ?? (language === 'ar' ? 'الموظف' : 'Employee'));
  const [email] = useState(user?.email ?? 'employee@company.com');
  const [department, setDepartment] = useState(language === 'ar' ? 'الموارد البشرية' : 'Human Resources');
  const [jobTitle, setJobTitle] = useState(language === 'ar' ? 'أخصائي أول' : 'Senior Associate');
  const [notifications, setNotifications] = useState({
    sessionTimeout: true,
    weeklyReport: false,
    systemAlerts: true,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success(t('profileUpdated'));
    }, 600);
  };

  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden text-slate-100" dir={isRtl ? 'rtl' : 'ltr'}>
      <Navbar />
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100">{t('profileTitle')}</h1>
            <p className="text-sm text-slate-400">{t('profileSubtitle')}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Left Column: Avatar & Summary Card */}
            <div className="rounded-2xl border border-border bg-surface p-6 text-center space-y-4 shadow-card">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-primary">
                <User className="h-12 w-12" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-200">{name}</h2>
                <p className="text-xs text-slate-400">{jobTitle}</p>
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-surfaceMuted border border-border px-2.5 py-0.5 text-[10px] font-medium text-slate-400">
                  <Shield className="h-3 w-3 text-primary" />
                  {t('employeePortal')}
                </div>
              </div>

              <div className="border-t border-border pt-4 text-start space-y-2 text-xs text-slate-400">
                <div className="flex justify-between">
                  <span>{t('totalChats')}:</span>
                  <span className="font-semibold text-slate-200">{sessions.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t('role')}:</span>
                  <span className="font-semibold text-slate-200">{t('userRole')}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t('department')}:</span>
                  <span className="font-semibold text-slate-200">{department}</span>
                </div>
              </div>
            </div>

            {/* Right Column: Editable Forms & Preferences */}
            <div className="md:col-span-2 space-y-6">
              {/* Profile Details Form */}
              <div className="rounded-2xl border border-border bg-surface p-6 shadow-card space-y-4">
                <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  {t('personalInfo')}
                </h3>
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-400">{t('fullName')}</label>
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-surfaceMuted px-3 py-2 text-xs">
                      <User className="h-3.5 w-3.5 text-slate-500" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="flex-1 bg-transparent text-slate-200 outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-400">{t('emailAddress')}</label>
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-surfaceMuted px-3 py-2 text-xs opacity-80">
                      <Mail className="h-3.5 w-3.5 text-slate-500" />
                      <input
                        type="email"
                        value={email}
                        disabled
                        className="flex-1 bg-transparent text-slate-400 outline-none cursor-not-allowed"
                        title="Email cannot be changed"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-400">{t('department')}</label>
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-surfaceMuted px-3 py-2 text-xs">
                      <Briefcase className="h-3.5 w-3.5 text-slate-500" />
                      <input
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="flex-1 bg-transparent text-slate-200 outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-400">{t('jobTitle')}</label>
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-surfaceMuted px-3 py-2 text-xs">
                      <Briefcase className="h-3.5 w-3.5 text-slate-500" />
                      <input
                        type="text"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        className="flex-1 bg-transparent text-slate-200 outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Preferences Form */}
              <div className="rounded-2xl border border-border bg-surface p-6 shadow-card space-y-4">
                <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                  <Settings className="h-4 w-4 text-primary" />
                  {t('systemPreferences')}
                </h3>

                <div className="space-y-4 text-xs">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-400">{t('languagePreference')}</label>
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-surfaceMuted px-3 py-2 text-slate-200">
                      <Globe className="h-4 w-4 text-primary" />
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value as 'ar' | 'en')}
                        className="flex-1 bg-transparent text-slate-200 outline-none cursor-pointer"
                      >
                        <option value="ar" className="bg-surface text-slate-200">{t('arabicLanguage')}</option>
                        <option value="en" className="bg-surface text-slate-200">{t('englishLanguage')}</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60"
                >
                  {saving ? (
                    <span className="h-3 w-3 animate-spin rounded-full border border-primary-foreground border-t-transparent" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {saving ? t('saving') : t('saveChanges')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;

