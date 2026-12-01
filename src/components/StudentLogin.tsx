import React, { useState } from 'react';
import { StudentUser } from '../types';
import { CURRENT_STUDENT } from '../data/mockData';
import { auth, googleProvider, signInWithPopup } from '../lib/firebase';
import { syncUserProfileToFirestore } from '../lib/firestoreService';
import { ThemeSwitcher } from './ThemeSwitcher';

interface StudentLoginProps {
  onLoginSuccess: (student: StudentUser) => void;
  onSwitchToAdmin: () => void;
  onBackToGate?: () => void;
}

export const StudentLogin: React.FC<StudentLoginProps> = ({
  onLoginSuccess,
  onSwitchToAdmin,
  onBackToGate,
}) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [rollNo, setRollNo] = useState('24BAD062');
  const [email, setEmail] = useState('student@university.edu');
  const [name, setName] = useState('Alex Rivera');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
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
      const student: StudentUser = {
        id: fbUser.uid,
        name: fbUser.displayName || 'Campus Student',
        rollNo: fbUser.email ? fbUser.email.split('@')[0].toUpperCase() : '24BAD062',
        email: fbUser.email || 'student@university.edu',
        block: 'Block 4 - Kalpana Chawla Hall',
        avatarUrl: fbUser.photoURL || CURRENT_STUDENT.avatarUrl,
      };
      await syncUserProfileToFirestore({
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName,
        role: 'student',
        photoURL: fbUser.photoURL,
        rollNo: student.rollNo,
      });
      onLoginSuccess(student);
    } catch (err: any) {
      console.error('Google Sign In error:', err);
      setAuthError(err.message || 'Google Sign-In failed');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const student: StudentUser = {
      id: isRegisterMode ? `usr-${rollNo.toLowerCase()}` : CURRENT_STUDENT.id,
      name: isRegisterMode ? name : CURRENT_STUDENT.name,
      rollNo: rollNo || CURRENT_STUDENT.rollNo,
      email: email || CURRENT_STUDENT.email,
      block: CURRENT_STUDENT.block,
      avatarUrl: CURRENT_STUDENT.avatarUrl,
    };
    onLoginSuccess(student);
  };

  const handleDemoLogin = () => {
    setRollNo('24BAD062');
    setEmail('student@university.edu');
    setPassword('Campus@2026');
    onLoginSuccess(CURRENT_STUDENT);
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
              <span className="material-symbols-outlined text-[11px] text-white">verified</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-jakarta text-[19px] font-extrabold text-[var(--text-primary)]">
              SmartCampus
            </span>
            <span className="font-inter text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#0051d5] text-white">
              Student Portal
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#e5eeff] dark:bg-[#1e293b] text-[#0051d5] dark:text-[#60a5fa] font-inter text-[11px] font-semibold mt-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0051d5] dark:bg-[#60a5fa]"></span>
            <span>Term 2 • Live Facilities Network</span>
          </div>

          <h2 className="font-jakarta text-[24px] font-extrabold text-[var(--text-primary)] tracking-tight mt-1">
            {isRegisterMode ? 'Student Registration' : 'Welcome Back, Student'}
          </h2>
          <p className="font-jakarta text-[13px] text-[var(--text-secondary)] max-w-xs">
            {isRegisterMode
              ? 'Create an account using your institutional student roll number.'
              : 'Access campus maintenance, track issues, and stay updated.'}
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl p-5 border border-[#e5eeff] shadow-sm flex flex-col gap-4">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {isRegisterMode && (
              <div className="flex flex-col gap-1">
                <label className="font-inter text-[12px] font-bold text-[#061343]">Full Name</label>
                <div className="flex items-center bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2">
                  <span className="material-symbols-outlined text-[#767680] text-[18px] mr-2">
                    person
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full bg-transparent font-inter text-[13px] text-[#0b1c30] focus:outline-hidden"
                    required
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className="font-inter text-[12px] font-bold text-[#061343]">
                  Student ID / Roll Number
                </label>
                <span className="font-inter text-[10px] text-[#767680]">e.g. 2024-2028</span>
              </div>
              <div className="flex items-center bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2">
                <span className="material-symbols-outlined text-[#767680] text-[18px] mr-2">
                  badge
                </span>
                <input
                  type="text"
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                  placeholder="e.g. 24BAD062"
                  className="w-full bg-transparent font-inter text-[13px] text-[#0b1c30] focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-inter text-[12px] font-bold text-[#061343]">Campus Email</label>
              <div className="flex items-center bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2">
                <span className="material-symbols-outlined text-[#767680] text-[18px] mr-2">
                  alternate_email
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="w-full bg-transparent font-inter text-[13px] text-[#0b1c30] focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className="font-inter text-[12px] font-bold text-[#061343]">Password</label>
                <button
                  type="button"
                  onClick={() =>
                    setResetNotice(
                      `Password reset instructions sent to ${email || 'your registered campus email'}.`
                    )
                  }
                  className="font-inter text-[11px] text-[#0051d5] font-semibold hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="flex items-center bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2">
                <span className="material-symbols-outlined text-[#767680] text-[18px] mr-2">
                  lock
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent font-inter text-[13px] text-[#0b1c30] focus:outline-hidden"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#767680] hover:text-[#061343] cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-[#0051d5] rounded cursor-pointer"
                />
                <span className="font-inter text-[11px] text-[#45464f]">Remember Me</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full h-12 bg-[#0051d5] hover:bg-[#316bf3] text-white rounded-xl font-inter text-[13px] font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer mt-1"
            >
              <span>{isRegisterMode ? 'Create Student Account' : 'Sign In to Campus'}</span>
              <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
            </button>
          </form>

          {/* Quick Demo Fill Button */}
          <div className="flex items-center justify-between pt-1">
            <span className="font-inter text-[11px] text-[#767680]">Quick Test Access:</span>
            <button
              type="button"
              onClick={handleDemoLogin}
              className="px-2.5 py-1 rounded-lg bg-[#e5eeff] hover:bg-[#dbe1ff] text-[#0051d5] font-inter text-[11px] font-bold transition-colors cursor-pointer"
            >
              Demo Auto-Fill (Alex Rivera)
            </button>
          </div>

          <div className="relative flex py-1 items-center">
            <div className="grow border-t border-[#e5eeff]"></div>
            <span className="shrink mx-2 text-[#767680] font-inter text-[10px] uppercase font-bold tracking-wider">
              Or Continue With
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
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-inter flex items-center justify-between gap-2">
              <span>{resetNotice}</span>
              <button
                type="button"
                onClick={() => setResetNotice(null)}
                className="font-bold text-emerald-700 hover:underline cursor-pointer shrink-0"
              >
                OK
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleDemoLogin}
            className="w-full h-11 bg-[#f8f9ff] hover:bg-[#e5eeff] border border-[#e5eeff] text-[#061343] rounded-xl font-inter text-[12px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-[#0051d5]">account_balance</span>
            <span>Campus Single Sign-On (SSO)</span>
          </button>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-white border border-[#e5eeff] rounded-xl p-3 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#ecfdf5] text-[#047857] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">verified</span>
            </div>
            <div className="flex flex-col">
              <span className="font-jakarta text-[15px] font-extrabold text-[#061343] leading-none">
                94%
              </span>
              <span className="font-inter text-[10px] text-[#45464f] mt-0.5">48h Fix Rate</span>
            </div>
          </div>

          <div className="bg-white border border-[#e5eeff] rounded-xl p-3 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#eff4ff] text-[#0051d5] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">speed</span>
            </div>
            <div className="flex flex-col">
              <span className="font-jakarta text-[15px] font-extrabold text-[#061343] leading-none">
                12m
              </span>
              <span className="font-inter text-[10px] text-[#45464f] mt-0.5">Avg. Response</span>
            </div>
          </div>
        </div>

        {/* Toggle Mode & Switch to Admin */}
        <div className="flex flex-col items-center gap-2 pb-6 text-center">
          <button
            type="button"
            onClick={() => setIsRegisterMode(!isRegisterMode)}
            className="font-inter text-[12px] text-[#45464f] hover:text-[#061343] cursor-pointer"
          >
            {isRegisterMode ? (
              <>
                Already have an account?{' '}
                <span className="text-[#0051d5] font-bold">Sign In</span>
              </>
            ) : (
              <>
                Need an account?{' '}
                <span className="text-[#0051d5] font-bold">Register with your Student ID</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSwitchToAdmin}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#061343] text-white font-inter text-[11px] font-bold hover:bg-[#1e2958] transition-all cursor-pointer shadow-xs"
          >
            <span className="material-symbols-outlined text-[15px]">admin_panel_settings</span>
            <span>Switch to Campus Facilities Admin Portal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
