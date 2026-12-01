import React from 'react';
import { ThemeSwitcher } from './ThemeSwitcher';

interface PortalGateProps {
  onSelectStudent: () => void;
  onSelectAdmin: () => void;
  currentRole?: 'student' | 'admin' | null;
  onSignOut?: () => void;
}

export const PortalGate: React.FC<PortalGateProps> = ({
  onSelectStudent,
  onSelectAdmin,
  currentRole,
  onSignOut,
}) => {
  return (
    <div className="min-h-screen bg-[var(--bg-page)] flex flex-col justify-between p-4 sm:p-6 text-[var(--text-primary)] transition-colors duration-200">
      {/* Top institution bar */}
      <div className="max-w-4xl mx-auto w-full flex items-center justify-between py-2 gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#061343] dark:bg-[#1e293b] flex items-center justify-center text-white shadow-md border border-white/10 shrink-0">
            <span className="material-symbols-outlined text-[22px] sm:text-[24px] text-[#b9c4fc]">school</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-jakarta text-[15px] sm:text-[17px] font-extrabold tracking-tight text-[var(--text-primary)] block leading-tight">
              SmartCampus
            </span>
            <span className="font-inter text-[10px] text-[#0051d5] dark:text-[#3b82f6] font-bold uppercase tracking-wider truncate">
              <span className="hidden sm:inline">Facility Ops & Maintenance Portal</span>
              <span className="sm:hidden">Facilities Portal</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ThemeSwitcher variant="header" compact />

          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-[#111827] border border-[#dbe1ff] dark:border-[#1e293b] text-[11px] font-semibold text-[#0051d5] dark:text-[#3b82f6] shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse"></span>
            <span>Access Control Active</span>
          </div>
        </div>
      </div>

      {/* Main Hero & Dual Card Gate */}
      <div className="max-w-4xl mx-auto w-full py-8 flex flex-col items-center gap-8">
        <div className="text-center max-w-xl flex flex-col items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#dbe1ff]/60 border border-[#b9c4fc] text-[#0051d5] font-inter text-[11px] font-bold">
            <span className="material-symbols-outlined text-[14px]">shield_person</span>
            <span>Role-Based Portal Access</span>
          </div>
          <h1 className="font-jakarta text-[28px] sm:text-[34px] font-extrabold tracking-tight text-[#061343] leading-tight">
            Select Your Campus Portal
          </h1>
          <p className="font-jakarta text-[14px] text-[#45464f] leading-relaxed">
            Please choose your authorized destination. Student accounts and administrator accounts are strictly segregated for campus security.
          </p>

          {currentRole && (
            <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#dbe1ff] text-[12px] font-inter shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="font-semibold text-[#061343]">
                Currently logged in as: <span className="uppercase text-[#0051d5] font-bold">{currentRole}</span>
              </span>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="ml-2 text-red-600 hover:text-red-700 font-bold hover:underline cursor-pointer"
                >
                  Sign Out
                </button>
              )}
            </div>
          )}
        </div>

        {/* The 2 Role Portals */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
          {/* Card 1: Student Portal */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-[#dbe1ff] hover:border-[#0051d5] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between gap-6 group relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#e5eeff] rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none group-hover:bg-[#dbe1ff] transition-all"></div>

            <div className="flex flex-col gap-4 relative z-10">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-2xl bg-[#0051d5] flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
                  <span className="material-symbols-outlined text-[30px]">local_library</span>
                </div>
                <span className="font-inter text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-[#e5eeff] text-[#0051d5] border border-[#b9c4fc]/50">
                  Student Residents
                </span>
              </div>

              <div>
                <h2 className="font-jakarta text-[20px] font-extrabold text-[#061343] tracking-tight">
                  Student Maintenance Portal
                </h2>
                <p className="font-jakarta text-[13px] text-[#45464f] mt-1.5 leading-relaxed">
                  Report infrastructure faults, air conditioning, lab equipment, electrical issues, hostel repairs, and track ticket status in real-time.
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-[#f1f4ff]">
                <div className="flex items-center gap-2 text-[12px] font-inter text-[#45464f]">
                  <span className="material-symbols-outlined text-[#0051d5] text-[18px]">verified</span>
                  <span>File tickets with photos & voice notes</span>
                </div>
                <div className="flex items-center gap-2 text-[12px] font-inter text-[#45464f]">
                  <span className="material-symbols-outlined text-[#0051d5] text-[18px]">verified</span>
                  <span>Interactive Campus Facilities Map</span>
                </div>
                <div className="flex items-center gap-2 text-[12px] font-inter text-[#45464f]">
                  <span className="material-symbols-outlined text-[#0051d5] text-[18px]">verified</span>
                  <span>AI Facility Assistant & live alerts</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-2">
              <button
                type="button"
                onClick={onSelectStudent}
                className="w-full h-12 rounded-xl bg-[#0051d5] hover:bg-[#316bf3] text-white font-inter text-[13px] font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99] transition-all cursor-pointer"
              >
                <span>Enter Student Portal</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
              <div className="text-center mt-2">
                <span className="font-inter text-[11px] text-[#767680]">
                  Requires Student ID or Student Google Account
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Admin & Staff Portal */}
          <div className="bg-[#061343] rounded-3xl p-6 sm:p-7 border-2 border-[#1e2958] hover:border-[#316bf3] shadow-sm hover:shadow-2xl transition-all flex flex-col justify-between gap-6 group relative overflow-hidden text-white">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#0051d5]/20 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none group-hover:bg-[#0051d5]/40 transition-all"></div>

            <div className="flex flex-col gap-4 relative z-10">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-2xl bg-[#1e2958] border border-white/20 flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
                  <span className="material-symbols-outlined text-[30px] text-[#6ffbbe]">admin_panel_settings</span>
                </div>
                <span className="font-inter text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-white/10 text-[#6ffbbe] border border-[#6ffbbe]/30">
                  Staff & Officers Only
                </span>
              </div>

              <div>
                <h2 className="font-jakarta text-[20px] font-extrabold text-white tracking-tight">
                  Facility Admin Console
                </h2>
                <p className="font-jakarta text-[13px] text-[#b9c4fc] mt-1.5 leading-relaxed">
                  Campus facility directors, electrical chiefs, plumbing supervisors, and dispatch managers. Strictly restricted to administrative staff.
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
                <div className="flex items-center gap-2 text-[12px] font-inter text-[#b9c4fc]">
                  <span className="material-symbols-outlined text-[#6ffbbe] text-[18px]">verified_user</span>
                  <span>Triage student complaints & set SLA priority</span>
                </div>
                <div className="flex items-center gap-2 text-[12px] font-inter text-[#b9c4fc]">
                  <span className="material-symbols-outlined text-[#6ffbbe] text-[18px]">verified_user</span>
                  <span>Assign technicians & add official work notes</span>
                </div>
                <div className="flex items-center gap-2 text-[12px] font-inter text-[#b9c4fc]">
                  <span className="material-symbols-outlined text-[#6ffbbe] text-[18px]">verified_user</span>
                  <span>Mark tickets In Progress and Resolved</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-2">
              <button
                type="button"
                onClick={onSelectAdmin}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#0051d5] to-[#316bf3] hover:brightness-110 text-white font-inter text-[13px] font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99] transition-all cursor-pointer"
              >
                <span>Access Admin Console</span>
                <span className="material-symbols-outlined text-[18px]">shield</span>
              </button>
              <div className="text-center mt-2">
                <span className="font-inter text-[11px] text-[#b9c4fc]/70">
                  Protected with Staff ID, 2FA & clearance verification
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Security Advisory footer */}
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/70 border border-[#dbe1ff] text-[#45464f] text-[12px] font-inter max-w-lg text-center shadow-xs">
          <span className="material-symbols-outlined text-[#0051d5] text-[18px] shrink-0">lock</span>
          <span>
            Access is enforced via Role-Based Access Control (RBAC). Unauthorized attempts to access administrative tools are blocked.
          </span>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-4xl mx-auto w-full text-center py-2 text-[11px] font-inter text-[#767680]">
        SmartCampus Facility Incident Dispatch Directorate • University Operations • Strict RBAC
      </div>
    </div>
  );
};
