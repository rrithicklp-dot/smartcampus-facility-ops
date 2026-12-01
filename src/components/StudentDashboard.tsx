import React from 'react';
import { Complaint, StudentUser, ComplaintCategory, AppNotification } from '../types';
import { CATEGORIES } from '../data/mockData';

interface StudentDashboardProps {
  student: StudentUser;
  complaints: Complaint[];
  notifications?: AppNotification[];
  onOpenComplaint: (complaint: Complaint) => void;
  onFileComplaint: (category?: ComplaintCategory) => void;
  onViewAllIssues: () => void;
  onOpenCampusMap?: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  student,
  complaints,
  notifications = [],
  onOpenComplaint,
  onFileComplaint,
  onViewAllIssues,
  onOpenCampusMap,
}) => {
  // Calculate dynamic stats from complaints
  const activeComplaints = complaints.filter((c) => c.status !== 'Resolved');
  const resolvedComplaints = complaints.filter((c) => c.status === 'Resolved');
  const recentComplaints = complaints.slice(0, 3);
  const latestNotice = notifications.find((n) => n.type === 'notice');

  return (
    <div className="flex flex-col w-full max-w-2xl mx-auto px-4 pb-28 pt-3 gap-5">
      {/* Greeting Banner & Status */}
      <section className="flex flex-col gap-1.5 pt-1">
        <div className="flex items-center justify-between">
          <span className="font-inter text-[12px] text-[#0051d5] font-semibold tracking-wide">
            Roll No: {student.rollNo} • {student.block}
          </span>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e5eeff] text-[#0b1c30] border border-[#d3e4fe]">
            <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse"></span>
            <span className="font-inter text-[11px] font-semibold text-[#003421]">Wi-Fi: 100% Operational</span>
          </div>
        </div>

        <div className="flex flex-col mt-0.5">
          <h1 className="font-jakarta text-[22px] sm:text-[24px] font-extrabold text-[var(--text-primary)] tracking-tight">
            Campus Facility Overview
          </h1>
          <p className="font-jakarta text-[13px] text-[var(--text-secondary)]">
            Here is your campus facility overview for today.
          </p>
        </div>
      </section>

      {/* Notice Bulletin Ticker (Live from Admin Broadcasts & Alerts) */}
      <section className="rounded-xl bg-[#e5eeff] dark:bg-[#1e293b] border border-[#d3e4fe] dark:border-[#334155] p-3 flex items-start gap-3 shadow-xs">
        <div className="w-8 h-8 rounded-lg bg-[#316bf3] flex items-center justify-center text-white shrink-0 mt-0.5 shadow-xs">
          <span className="material-symbols-outlined text-[18px]">campaign</span>
        </div>
        <div className="flex flex-col flex-1 min-w-0 pr-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-inter text-[11px] uppercase tracking-wider text-[#0051d5] dark:text-[#60a5fa] font-bold truncate">
              {latestNotice ? latestNotice.title.replace(/^📢\s*/, '') : 'Campus Notice'}
            </span>
            <span className="font-inter text-[11px] text-[var(--text-muted)] font-medium shrink-0">
              {latestNotice ? latestNotice.timestamp : 'Scheduled'}
            </span>
          </div>
          <p className="font-jakarta text-[13px] text-[var(--text-primary)] leading-snug mt-0.5">
            {latestNotice
              ? latestNotice.message
              : 'Routine water tank maintenance scheduled for Block B tomorrow 10:00 AM - 1:00 PM. Water supply may be paused.'}
          </p>
        </div>
      </section>

      {/* Quick Stats 3-Card Grid */}
      <section className="grid grid-cols-3 gap-2 sm:gap-2.5">
        {/* Active Complaints */}
        <div className="flex flex-col rounded-xl bg-[var(--bg-surface)] border border-[var(--border-main)] p-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-inter text-[11px] text-[var(--text-secondary)] font-medium">Active</span>
            <span className="w-2 h-2 rounded-full bg-[#316bf3]"></span>
          </div>
          <span className="font-jakarta text-[22px] sm:text-[24px] font-extrabold text-[var(--text-primary)] mt-1 leading-none">
            {activeComplaints.length < 10 ? `0${activeComplaints.length}` : activeComplaints.length}
          </span>
          <div className="flex items-center gap-1 mt-1 text-[var(--text-secondary)]">
            <span className="material-symbols-outlined text-[13px] text-[#0051d5] dark:text-[#60a5fa]">pending_actions</span>
            <span className="font-inter text-[10px] sm:text-[11px]">In review</span>
          </div>
        </div>

        {/* Resolved */}
        <div className="flex flex-col rounded-xl bg-[var(--bg-surface)] border border-[var(--border-main)] p-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-inter text-[11px] text-[var(--text-secondary)] font-medium">Resolved</span>
            <span className="w-2 h-2 rounded-full bg-[#10b981]"></span>
          </div>
          <span className="font-jakarta text-[22px] sm:text-[24px] font-extrabold text-[var(--text-primary)] mt-1 leading-none">
            {resolvedComplaints.length < 10 ? `0${resolvedComplaints.length}` : resolvedComplaints.length}
          </span>
          <div className="flex items-center gap-1 mt-1 text-[var(--text-secondary)]">
            <span
              className="material-symbols-outlined text-[13px] text-[#10b981]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              check_circle
            </span>
            <span className="font-inter text-[10px] sm:text-[11px] text-[#10b981] font-semibold">Resolved</span>
          </div>
        </div>

        {/* Avg Resolution */}
        <div className="flex flex-col rounded-xl bg-[var(--bg-surface)] border border-[var(--border-main)] p-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-inter text-[11px] text-[var(--text-secondary)] font-medium">Avg. Time</span>
            <span className="material-symbols-outlined text-[13px] text-[var(--text-muted)]">schedule</span>
          </div>
          <span className="font-jakarta text-[22px] sm:text-[24px] font-extrabold text-[var(--text-primary)] mt-1 leading-none">
            4.2h
          </span>
          <div className="flex items-center gap-1 mt-1 text-[var(--text-secondary)]">
            <span className="material-symbols-outlined text-[13px] text-[#10b981]">speed</span>
            <span className="font-inter text-[10px] sm:text-[11px] font-semibold text-[#10b981]">+18% fast</span>
          </div>
        </div>
      </section>

      {/* Big Action Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#061343] text-white p-4 sm:p-5 shadow-md">
        <div className="absolute -right-6 -bottom-6 w-36 h-36 rounded-full bg-[#316bf3]/20 pointer-events-none blur-xl"></div>
        <div className="relative z-10 flex flex-col gap-2.5">
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[#b9c4fc] w-max">
            <span className="material-symbols-outlined text-[14px]">bolt</span>
            <span className="font-inter text-[11px] font-semibold tracking-wider uppercase">
              Direct Escalation
            </span>
          </div>
          <div>
            <h2 className="font-jakarta text-[20px] font-bold tracking-tight text-white">
              Facing an issue on campus?
            </h2>
            <p className="font-jakarta text-[13px] text-[#b9c4fc] mt-0.5 max-w-sm">
              Snap a picture, tag your block, and get technicians dispatched immediately.
            </p>
          </div>
          <div className="pt-1 flex flex-wrap items-center gap-2">
            <button
              onClick={() => onFileComplaint()}
              className="inline-flex items-center justify-center gap-2 bg-[#0051d5] hover:bg-[#316bf3] text-white px-5 py-2.5 rounded-xl font-inter text-[13px] font-bold shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <span className="material-symbols-outlined text-[19px]">add_circle</span>
              <span>File New Complaint</span>
            </button>
            {onOpenCampusMap && (
              <button
                onClick={onOpenCampusMap}
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-xl font-inter text-[13px] font-bold transition-all active:scale-[0.98] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-[#6ffbbe]">deployed_code</span>
                <span>3D Twin & Map</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Quick Categories */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-jakarta text-[17px] font-bold text-[var(--text-primary)]">Quick Categories</h2>
          <span className="font-inter text-[11px] text-[#0051d5] dark:text-[#60a5fa] font-semibold">
            {CATEGORIES.length} Available
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {CATEGORIES.slice(0, 8).map((cat) => (
            <button
              key={cat.id}
              onClick={() => onFileComplaint(cat.id as ComplaintCategory)}
              className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-subtle)] border border-[var(--border-main)] hover:border-[#0051d5]/40 transition-all shadow-2xs text-center group cursor-pointer"
            >
              <span className="text-2xl mb-1 group-hover:scale-110 transition-transform">
                {cat.emoji}
              </span>
              <span className="font-inter text-[11px] text-[var(--text-primary)] truncate w-full font-medium">
                {cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Active Complaints */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-jakarta text-[17px] font-bold text-[var(--text-primary)]">Recent Complaints</h2>
            <span className="flex items-center justify-center px-2 py-0.5 rounded-full bg-[#0051d5] text-white font-inter text-[11px] font-bold">
              {recentComplaints.length}
            </span>
          </div>
          <button
            onClick={onViewAllIssues}
            className="font-inter text-[12px] text-[#0051d5] dark:text-[#60a5fa] font-semibold hover:underline cursor-pointer"
          >
            View All
          </button>
        </div>

        {recentComplaints.map((complaint) => {
          const isResolved = complaint.status === 'Resolved';
          const isInProgress = complaint.status === 'In Progress';
          const isAck = complaint.status === 'Acknowledged';

          return (
            <article
              key={complaint.id}
              onClick={() => onOpenComplaint(complaint)}
              className="flex flex-col gap-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-main)] hover:border-[#0051d5]/40 p-3.5 shadow-2xs hover:shadow-sm transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#e5eeff] dark:bg-[#1e293b] text-[#0051d5] dark:text-[#60a5fa] font-inter text-[11px] font-bold">
                    {complaint.id}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#dde1ff] dark:bg-[#0f172a] text-[#0b1746] dark:text-[#cbd5e1] font-inter text-[11px] font-medium border border-transparent dark:border-[#334155]">
                    {complaint.category}
                  </span>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-inter text-[11px] font-semibold ${
                    isResolved
                      ? 'bg-[#ecfdf5] text-[#047857] dark:bg-emerald-950/50 dark:text-emerald-300'
                      : isInProgress
                      ? 'bg-[#eff4ff] text-[#0051d5] dark:bg-blue-950/50 dark:text-blue-300'
                      : isAck
                      ? 'bg-[#e5eeff] text-[#061343] dark:bg-indigo-950/50 dark:text-indigo-300'
                      : 'bg-[#f1f5f9] text-[#475569] dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {isInProgress && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0051d5] animate-ping"></span>
                  )}
                  {isResolved && (
                    <span
                      className="material-symbols-outlined text-[13px] text-[#10b981]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      check_circle
                    </span>
                  )}
                  <span>{complaint.status}</span>
                </div>
              </div>

              <div className="flex gap-3">
                {complaint.imageUrl ? (
                  <div className="w-16 h-16 rounded-lg bg-[var(--bg-surface-subtle)] shrink-0 overflow-hidden border border-[var(--border-main)]">
                    <img
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      src={complaint.imageUrl}
                      alt={complaint.imageAlt || complaint.title}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-main)] shrink-0 flex items-center justify-center text-2xl">
                    {CATEGORIES.find((c) => c.id === complaint.category)?.emoji || '🔧'}
                  </div>
                )}

                <div className="flex flex-col flex-1 min-w-0 justify-center">
                  <h3 className="font-jakarta text-[14px] font-bold text-[var(--text-primary)] line-clamp-1 group-hover:text-[#0051d5] dark:group-hover:text-[#60a5fa] transition-colors">
                    {complaint.title}
                  </h3>
                  <p className="font-jakarta text-[12px] text-[var(--text-secondary)] mt-0.5 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px] text-[var(--text-muted)]">location_on</span>
                    <span className="truncate">{complaint.room}</span>
                  </p>
                </div>
              </div>

              {/* Progress Mini Bar */}
              <div className="flex flex-col gap-1 pt-1 border-t border-[var(--border-main)]">
                <div className="w-full bg-[var(--bg-surface-subtle)] rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      isResolved ? 'bg-[#10b981]' : 'bg-[#0051d5]'
                    }`}
                    style={{ width: `${complaint.progressPercent}%` }}
                  ></div>
                </div>
                <div className="flex items-center justify-between text-[var(--text-secondary)] font-inter text-[11px] pt-0.5">
                  <span className="flex items-center gap-1 truncate max-w-[220px]">
                    <span className="material-symbols-outlined text-[13px] text-[#0051d5] dark:text-[#60a5fa]">
                      engineering
                    </span>
                    <span className="truncate">
                      {complaint.assignedDept || 'Assigned to Facilities Hub'}
                    </span>
                  </span>
                  <span className="shrink-0 text-[var(--text-muted)]">{complaint.updatedAt}</span>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
