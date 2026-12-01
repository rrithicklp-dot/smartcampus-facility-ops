import React from 'react';

interface AccessDeniedGuardProps {
  requiredRole: 'student' | 'admin';
  currentRole?: 'student' | 'admin' | null;
  userName?: string;
  userIdentifier?: string;
  onReturnToAuthorized: () => void;
  onSignOut: () => void;
}

export const AccessDeniedGuard: React.FC<AccessDeniedGuardProps> = ({
  requiredRole,
  currentRole,
  userName,
  userIdentifier,
  onReturnToAuthorized,
  onSignOut,
}) => {
  const isTargetingAdmin = requiredRole === 'admin';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fee2e2]/40 via-[#f8f9ff] to-[#eff4ff] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border border-red-200 shadow-xl flex flex-col items-center text-center gap-5">
        {/* Warning Icon Badge */}
        <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600 shadow-inner">
          <span className="material-symbols-outlined text-[36px]">gpp_bad</span>
        </div>

        {/* Header */}
        <div className="flex flex-col gap-1.5">
          <span className="font-inter text-[11px] font-extrabold uppercase px-3 py-0.5 rounded-full bg-red-100 text-red-800 self-center tracking-wider">
            Access Denied • 403 Forbidden
          </span>
          <h2 className="font-jakarta text-[22px] font-extrabold text-[#061343] tracking-tight mt-1">
            {isTargetingAdmin
              ? 'Administrator Clearance Required'
              : 'Student Portal Access Restricted'}
          </h2>
          <p className="font-jakarta text-[13px] text-[#45464f] leading-relaxed">
            {isTargetingAdmin
              ? 'The Campus Facilities Admin Console contains operational dispatch queues, technician management, and SLA settings. It can only be accessed by authorized university personnel.'
              : 'The Student Portal is dedicated to resident students filing campus maintenance requests.'}
          </p>
        </div>

        {/* Current Identity Card */}
        <div className="w-full bg-[#f8f9ff] rounded-2xl p-4 border border-[#e5eeff] text-left flex flex-col gap-2">
          <span className="font-inter text-[10px] font-bold text-[#767680] uppercase tracking-wider">
            Current Active Session
          </span>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#0051d5]/10 text-[#0051d5] flex items-center justify-center font-bold text-sm">
              {currentRole === 'student' ? '🎓' : '🛡️'}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-jakarta text-[13px] font-bold text-[#061343] truncate">
                {userName || 'Logged in User'}
              </span>
              <span className="font-inter text-[11px] text-[#45464f]">
                {userIdentifier || 'No identifier'} • Role: <strong className="capitalize text-red-600">{currentRole || 'Guest'}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onReturnToAuthorized}
            className="w-full h-11 rounded-xl bg-[#0051d5] hover:bg-[#316bf3] text-white font-inter text-[13px] font-bold flex items-center justify-center gap-2 shadow-xs active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>
              {currentRole === 'student'
                ? 'Return to Student Portal'
                : 'Return to Admin Console'}
            </span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full h-11 rounded-xl bg-white hover:bg-[#f8f9ff] text-red-600 border border-red-200 font-inter text-[12px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99]"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Sign Out & Switch Portal</span>
          </button>
        </div>

        <span className="font-inter text-[10px] text-[#767680]">
          Campus Security Policy Section 4.2 • Role Separation Enforced
        </span>
      </div>
    </div>
  );
};
