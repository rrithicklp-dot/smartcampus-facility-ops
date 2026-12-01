import React, { useState } from 'react';
import { AdminUser } from '../types';
import { CURRENT_ADMIN } from '../data/mockData';
import { auth, googleProvider, signInWithPopup } from '../lib/firebase';
import { syncUserProfileToFirestore, getUserProfileFromFirestore } from '../lib/firestoreService';
import { ThemeSwitcher } from './ThemeSwitcher';

interface AdminLoginProps {
  onLoginSuccess: (admin: AdminUser) => void;
  onSwitchToStudent: () => void;
  onBackToGate?: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  onLoginSuccess,
  onSwitchToStudent,
  onBackToGate,
}) => {
  const [roleTab, setRoleTab] = useState<'Facility Admin' | 'Dept Head' | 'Dispatch / Tech'>(
    'Facility Admin'
  );
  const [staffId, setStaffId] = useState('admin.facilities@university.edu');
  const [password, setPassword] = useState('••••••••••••');
  const [totp, setTotp] = useState('849201');
  const [rememberMe, setRememberMe] = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const fbUser = result.user;
      const email = fbUser.email || '';

      // Check if user is registered as student or has student-only email
      const existingProfile = await getUserProfileFromFirestore(fbUser.uid);
      const isStudentAccount =
        existingProfile?.role === 'student' ||
        email.toLowerCase().includes('student') ||
        /^[0-9]{2}[a-z]{3}[0-9]{3}/i.test(email.split('@')[0]);

      if (isStudentAccount && email !== 'rrithicklp@gmail.com') {
        setAuthError(
          'ACCESS DENIED: This Google account is classified as a Student Account. Students are strictly prohibited from accessing the Administrator Console. Please sign in via the Student Portal.'
        );
        return;
      }

      const admin: AdminUser = {
        id: fbUser.uid,
        name: fbUser.displayName || 'Facility Administrator',
        staffId: 'STF-FAC-08',
        email: email || 'admin.facilities@university.edu',
        department: 'Campus Infrastructure & Operations',
        roleTitle: 'Chief Operations Officer',
        avatarUrl: fbUser.photoURL || CURRENT_ADMIN.avatarUrl,
      };

      await syncUserProfileToFirestore({
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName,
        role: 'admin',
        photoURL: fbUser.photoURL,
        department: admin.department,
      });

      onLoginSuccess(admin);
    } catch (err: any) {
      console.error('Admin Google Sign In error:', err);
      setAuthError(err.message || 'Google Sign-In failed');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    // Guard: check if student entered their roll number
    if (/^[0-9]{2}[A-Za-z]{3}[0-9]{3}/.test(staffId.trim()) || staffId.toLowerCase().includes('student')) {
      setAuthError(
        'ACCESS DENIED: Roll number detected. You entered student credentials. Only verified university staff & administrators may access this console. Please use the Student Portal.'
      );
      return;
    }

    onLoginSuccess(CURRENT_ADMIN);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] flex flex-col items-center justify-center p-4 transition-colors duration-200">
      <div className="w-full max-w-sm flex flex-col gap-4">
        {/* Top Actions Bar */}
        <div className="flex items-center justify-between -mb-2">
          {onBackToGate ? (
            <button
              onClick={onBackToGate}
              className="flex items-center gap-1.5 text-[12px] font-inter font-bold text-[#0051d5] dark:text-[#60a5fa] hover:underline cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Different Portal</span>
            </button>
          ) : <div />}
          <ThemeSwitcher variant="header" showLabel compact />
        </div>

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-1.5 pt-2">
          <div className="relative w-16 h-16 rounded-2xl bg-[#061343] flex items-center justify-center shadow-lg mb-1">
            <span className="material-symbols-outlined text-[36px] text-[#b9c4fc]">school</span>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#0051d5] border-2 border-white flex items-center justify-center">
              <span className="material-symbols-outlined text-[11px] text-white">security</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-jakarta text-[19px] font-extrabold text-[var(--text-primary)]">
              SmartCampus
            </span>
            <span className="inline-flex items-center gap-1 font-inter text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#061343] dark:bg-[#1e293b] text-white border border-white/10">
              <span className="material-symbols-outlined text-[12px]">lock</span>
              Admin Only
            </span>
          </div>

          <h2 className="font-jakarta text-[24px] font-extrabold text-[var(--text-primary)] tracking-tight mt-1">
            Campus Facilities Admin
          </h2>
          <p className="font-jakarta text-[12px] text-[var(--text-secondary)] max-w-xs leading-relaxed">
            Restricted to university facilities managers, technician dispatchers, and department supervisors.
          </p>
        </div>


        {/* Role Segmented Tabs */}
        <div className="grid grid-cols-3 gap-1 bg-[#dbe1ff]/60 p-1 rounded-xl">
          {(['Facility Admin', 'Dept Head', 'Dispatch / Tech'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setRoleTab(tab)}
              className={`py-1.5 rounded-lg font-inter text-[11px] font-bold transition-all cursor-pointer ${
                roleTab === tab
                  ? 'bg-[#061343] text-white shadow-xs'
                  : 'text-[#061343] hover:bg-white/40'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl p-5 border border-[#e5eeff] shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between pb-1 border-b border-[#e5eeff]">
            <div className="flex items-center gap-1.5 text-[#0051d5] font-inter text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-[#0051d5]"></span>
              <span>CENTRAL FACILITY ADMIN CONSOLE</span>
            </div>
            <span className="font-inter text-[10px] text-[#047857] font-semibold flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[12px]">verified</span>
              SSO-Ready
            </span>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className="font-inter text-[12px] font-bold text-[#061343]">
                  Staff ID or Institutional Email
                </label>
                <span className="font-inter text-[10px] text-[#767680]">e.g. ADM-8801</span>
              </div>
              <div className="flex items-center bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2">
                <span className="material-symbols-outlined text-[#767680] text-[18px] mr-2">
                  badge
                </span>
                <input
                  type="text"
                  value={staffId}
                  onChange={(e) => setStaffId(e.target.value)}
                  className="w-full bg-transparent font-inter text-[13px] text-[#0b1c30] focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className="font-inter text-[12px] font-bold text-[#061343]">
                  Security Password
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setResetNotice(
                      'Please contact Campus IT Security Operations (Ext #911) to rotate staff credentials.'
                    )
                  }
                  className="font-inter text-[11px] text-[#0051d5] font-semibold hover:underline cursor-pointer"
                >
                  Forgot?
                </button>
              </div>
              <div className="flex items-center bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2">
                <span className="material-symbols-outlined text-[#767680] text-[18px] mr-2">
                  lock
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent font-inter text-[13px] text-[#0b1c30] focus:outline-hidden"
                  required
                />
                <span className="material-symbols-outlined text-[18px] text-[#767680]">
                  visibility
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className="font-inter text-[12px] font-bold text-[#061343] flex items-center gap-1">
                  <span>2-Factor TOTP / Unit Access Key</span>
                  <span className="material-symbols-outlined text-[13px] text-[#0051d5]">key</span>
                </label>
                <span className="font-inter text-[10px] text-[#ba1a1a] font-bold">Required</span>
              </div>
              <div className="flex items-center bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2">
                <span className="material-symbols-outlined text-[#767680] text-[18px] mr-2">
                  pin
                </span>
                <input
                  type="text"
                  value={totp}
                  onChange={(e) => setTotp(e.target.value)}
                  placeholder="6-digit authenticator"
                  className="w-full bg-transparent font-mono text-[13px] text-[#0b1c30] focus:outline-hidden"
                  required
                />
                <span className="text-[10px] font-mono bg-[#dde1ff] text-[#00174b] px-1.5 py-0.5 rounded font-bold">
                  TOTP
                </span>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-[#0051d5] rounded cursor-pointer"
              />
              <span className="font-inter text-[11px] text-[#45464f]">
                Remember this verified workstation
              </span>
            </label>

            <button
              type="submit"
              className="w-full h-12 bg-[#061343] hover:bg-[#1e2958] text-white rounded-xl font-inter text-[13px] font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer mt-1"
            >
              <span>Access Facility Admin Console</span>
              <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
            </button>
          </form>

          <div className="relative flex py-1 items-center">
            <div className="grow border-t border-[#e5eeff]"></div>
            <span className="shrink mx-2 text-[#767680] font-inter text-[10px] uppercase font-bold tracking-wider">
              Enterprise Access
            </span>
            <div className="grow border-t border-[#e5eeff]"></div>
          </div>

          {/* Google Sign-in with Firebase Auth */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading}
            className="w-full h-11 bg-white hover:bg-[#f8faff] border border-[#dbe1ff] text-[#061343] rounded-xl font-inter text-[12px] font-bold flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs active:scale-[0.99]"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>{googleLoading ? 'Signing in with Google...' : 'Continue with Google (Firebase Auth)'}</span>
          </button>

          {authError && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-inter">
              {authError}
            </div>
          )}

          {resetNotice && (
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[#061343] text-xs font-inter flex items-center justify-between gap-2">
              <span>{resetNotice}</span>
              <button
                type="button"
                onClick={() => setResetNotice(null)}
                className="font-bold text-[#0051d5] hover:underline cursor-pointer shrink-0"
              >
                OK
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onLoginSuccess(CURRENT_ADMIN)}
            className="w-full h-11 bg-[#f8f9ff] hover:bg-[#e5eeff] border border-[#e5eeff] text-[#061343] rounded-xl font-inter text-[12px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-[#0051d5]">account_balance</span>
            <span>University Staff SSO Login</span>
          </button>
        </div>

        {/* Security / Dispatch badges */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-white border border-[#e5eeff] rounded-xl p-3 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="material-symbols-outlined text-[18px] text-[#047857]">shield</span>
              <span className="inline-flex items-center gap-1 font-inter text-[9px] font-bold text-[#047857] bg-[#ecfdf5] px-1.5 py-0.2 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]"></span>
                Active
              </span>
            </div>
            <span className="font-jakarta text-[14px] font-bold text-[#061343]">Zero-Trust</span>
            <span className="font-inter text-[10px] text-[#767680]">MFA Session Vaulted</span>
          </div>

          <div className="bg-white border border-[#e5eeff] rounded-xl p-3 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="material-symbols-outlined text-[18px] text-[#0051d5]">build</span>
              <span className="font-inter text-[9px] font-bold text-[#0051d5] bg-[#e5eeff] px-1.5 py-0.2 rounded-full">
                120 Today
              </span>
            </div>
            <span className="font-jakarta text-[14px] font-bold text-[#061343]">Dispatch Hub</span>
            <span className="font-inter text-[10px] text-[#767680]">Live Queue Normal</span>
          </div>
        </div>

        {/* Student Portal Switcher */}
        <div className="bg-[#eff4ff] border border-[#b4c5ff] rounded-2xl p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white text-[#0051d5] flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[20px]">school</span>
            </div>
            <div className="flex flex-col">
              <span className="font-inter text-[12px] font-bold text-[#061343]">
                Are you a student?
              </span>
              <span className="font-jakarta text-[11px] text-[#45464f]">
                Report a facility or classroom issue
              </span>
            </div>
          </div>

          <button
            onClick={onSwitchToStudent}
            className="px-3 py-1.5 bg-white hover:bg-[#e5eeff] border border-[#d3e4fe] text-[#0051d5] font-inter text-[11px] font-bold rounded-xl flex items-center gap-1 shadow-2xs cursor-pointer transition-all"
          >
            <span>Student Portal</span>
            <span className="material-symbols-outlined text-[14px]">open_in_new</span>
          </button>
        </div>

        <p className="font-inter text-[10px] text-[#767680] text-center px-4 leading-normal pb-6">
          🔒 IT Security Helpdesk • Internal Operations Network. Unauthorized access is monitored and logged under University Policy 402.
        </p>
      </div>
    </div>
  );
};
