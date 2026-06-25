import React, { useState } from 'react';
import Navbar from '../components/layout/Navbar';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { User, Mail, Shield, Briefcase, Settings, Save, Check } from 'lucide-react';
import toast from 'react-hot-toast';

const ProfilePage: React.FC = () => {
  const { user } = useAuthStore();
  const { sessions } = useChatStore();
  
  const [name, setName] = useState(user?.name ?? 'Employee');
  const [email, setEmail] = useState(user?.email ?? 'employee@company.com');
  const [department, setDepartment] = useState('Human Resources');
  const [jobTitle, setJobTitle] = useState('Senior Associate');
  const [language, setLanguage] = useState('ar-SA');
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
      toast.success('Profile updated successfully!');
    }, 800);
  };

  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden text-slate-100">
      <Navbar />
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100">Profile & Settings</h1>
            <p className="text-sm text-slate-400">Manage your profile details, department settings, and application preferences.</p>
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
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-surfaceMuted border border-border px-2 py-0.5 text-[10px] font-medium text-slate-400">
                  <Shield className="h-3 w-3 text-primary" />
                  Employee Portal
                </div>
              </div>

              <div className="border-t border-border pt-4 text-left space-y-2 text-xs text-slate-400">
                <div className="flex justify-between">
                  <span>Total Chats:</span>
                  <span className="font-semibold text-slate-200">{sessions.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Role:</span>
                  <span className="font-semibold text-slate-200">User</span>
                </div>
                <div className="flex justify-between">
                  <span>Department:</span>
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
                  Personal Information
                </h3>
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-400">Full Name</label>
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
                    <label className="text-[11px] font-medium text-slate-400">Email Address</label>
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
                    <label className="text-[11px] font-medium text-slate-400">Department</label>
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
                    <label className="text-[11px] font-medium text-slate-400">Job Title</label>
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
                  Preferences & Settings
                </h3>

                <div className="space-y-4 text-xs">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-400">Default Language (البلد / اللغة)</label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full rounded-xl border border-border bg-surfaceMuted px-3 py-2 text-slate-200 outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="ar-SA">العربية (Saudi Arabia)</option>
                      <option value="en-US">English (United States)</option>
                    </select>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <label className="text-[11px] font-medium text-slate-400">Email Notifications</label>
                    
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-slate-300">Timeout warning alerts</span>
                      <input
                        type="checkbox"
                        checked={notifications.sessionTimeout}
                        onChange={(e) => setNotifications({ ...notifications, sessionTimeout: e.target.checked })}
                        className="h-4 w-4 rounded border-border bg-surfaceMuted text-primary focus:ring-primary"
                      />
                    </label>

                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-slate-300">Weekly support summaries</span>
                      <input
                        type="checkbox"
                        checked={notifications.weeklyReport}
                        onChange={(e) => setNotifications({ ...notifications, weeklyReport: e.target.checked })}
                        className="h-4 w-4 rounded border-border bg-surfaceMuted text-primary focus:ring-primary"
                      />
                    </label>

                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-slate-300">Important system updates</span>
                      <input
                        type="checkbox"
                        checked={notifications.systemAlerts}
                        onChange={(e) => setNotifications({ ...notifications, systemAlerts: e.target.checked })}
                        className="h-4 w-4 rounded border-border bg-surfaceMuted text-primary focus:ring-primary"
                      />
                    </label>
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
                  Save Changes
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
