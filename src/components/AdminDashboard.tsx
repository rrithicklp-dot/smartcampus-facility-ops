import React, { useState } from 'react';
import { Complaint, AdminUser, ComplaintCategory, ComplaintStatus } from '../types';
import { CATEGORIES } from '../data/mockData';
import { RecurringProblemsAnalytics } from './RecurringProblemsAnalytics';
import { CAMPUS_DEPARTMENTS, checkAndAutoEscalateComplaint } from '../data/departmentRouting';
import { ThemeSwitcher } from './ThemeSwitcher';
import { AssetManagementView } from './AssetManagementView';
import { CampusHeatmapView } from './CampusHeatmapView';
import { CampusFacilityMap } from './CampusFacilityMap';

interface AdminDashboardProps {
  admin: AdminUser;
  complaints: Complaint[];
  onOpenManageModal: (complaint: Complaint) => void;
  onUpdateComplaint?: (complaint: Complaint) => void;
  onBroadcastNotice?: (title: string, message: string) => void;
  onSignOut: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  admin,
  complaints,
  onOpenManageModal,
  onUpdateComplaint,
  onBroadcastNotice,
  onSignOut,
}) => {
  const [activeTab, setActiveTab] = useState<'tickets' | 'escalated' | 'analytics' | 'assets' | 'heatmap' | '3d-map' | 'departments'>('tickets');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ComplaintCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [escalationFeedback, setEscalationFeedback] = useState<string | null>(null);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('Campus Facility Maintenance Notice');
  const [noticeMessage, setNoticeMessage] = useState('');

  // Key metrics calculations
  const totalComplaints = complaints.length;
  const newComplaints = complaints.filter(
    (c) => c.status === 'Submitted' || c.status === 'Acknowledged'
  ).length;
  const inProgressComplaints = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedComplaints = complaints.filter((c) => c.status === 'Resolved').length;

  // Delayed & Escalated calculations
  const nowMs = Date.now();
  const delayedComplaints = complaints.filter((c) => {
    if (c.status === 'Resolved') return false;
    if (c.isDelayed || c.isEscalated || c.status === 'Escalated') return true;
    if (c.slaDeadlineIso && new Date(c.slaDeadlineIso).getTime() < nowMs) return true;
    return false;
  });

  // Function to run auto-escalation engine across all active complaints
  const handleTriggerAutoEscalation = () => {
    let escalatedCount = 0;
    complaints.forEach((c) => {
      const { updated, didEscalate } = checkAndAutoEscalateComplaint(c);
      if (didEscalate && onUpdateComplaint) {
        onUpdateComplaint(updated);
        escalatedCount++;
      }
    });

    if (escalatedCount > 0) {
      setEscalationFeedback(`Auto-escalation completed: ${escalatedCount} delayed tickets escalated directly to Department HODs & Dean.`);
    } else {
      setEscalationFeedback('SLA Check: All tickets are actively within their SLA deadline windows or already resolved.');
    }

    setTimeout(() => setEscalationFeedback(null), 5000);
  };

  const handleExportCsv = () => {
    const headers = [
      'Ticket ID',
      'Title',
      'Category',
      'Building',
      'Room',
      'Urgency',
      'Status',
      'Student',
      'Roll No',
      'Department',
      'Technician',
      'Created At',
      'Rating',
    ];
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };
    const rows = filtered.map((c) => [
      c.id,
      c.title,
      c.category,
      c.building,
      c.room,
      c.urgency,
      c.status,
      c.studentName,
      c.studentRollNo,
      c.assignedDept || '',
      c.assignedTechName || '',
      c.createdAt,
      c.satisfactionRating ? `${c.satisfactionRating}/5` : '',
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smartcampus-work-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setEscalationFeedback(`Exported ${filtered.length} work orders to CSV.`);
    setTimeout(() => setEscalationFeedback(null), 4000);
  };

  const handlePublishBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeMessage.trim()) return;
    onBroadcastNotice?.(noticeTitle.trim() || 'Campus Facility Notice', noticeMessage.trim());
    setNoticeMessage('');
    setShowBroadcastModal(false);
    setEscalationFeedback('Campus notice broadcast published live to Student Portal & Alerts.');
    setTimeout(() => setEscalationFeedback(null), 4500);
  };

  const filtered = complaints.filter((c) => {
    if (statusFilter !== 'ALL') {
      if (statusFilter === 'Submitted' && c.status !== 'Submitted' && c.status !== 'Acknowledged') {
        return false;
      }
      if (statusFilter !== 'Submitted' && c.status !== statusFilter) {
        return false;
      }
    }
    if (categoryFilter !== 'ALL' && c.category !== categoryFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = c.id.toLowerCase().includes(q);
      const matchStudent =
        c.studentName?.toLowerCase().includes(q) || c.studentRollNo?.toLowerCase().includes(q);
      const matchRoom = c.room.toLowerCase().includes(q) || c.building.toLowerCase().includes(q);
      const matchCat = c.category.toLowerCase().includes(q);
      return matchId || matchStudent || matchRoom || matchCat;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] flex flex-col transition-colors duration-200">
      {/* Top Admin Header Bar */}
      <header className="sticky top-0 z-30 bg-[#061343] dark:bg-[#070d1e] text-white px-3 sm:px-6 py-2.5 sm:py-3 border-b border-[#1e2958] shadow-md transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Brand Icon & Admin App Name */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#0051d5] flex items-center justify-center text-white shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[20px] sm:text-[24px]">school</span>
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-jakarta text-[15px] sm:text-[18px] font-extrabold tracking-tight truncate">
                  SmartCampus
                </span>
                <span className="font-inter text-[9px] sm:text-[10px] uppercase font-extrabold bg-[#316bf3] text-white px-1.5 sm:px-2 py-0.5 rounded-full shrink-0">
                  Admin
                </span>
              </div>
              <span className="hidden sm:block font-inter text-[11px] text-[#b9c4fc] truncate">
                Campus Facilities & Incident Dispatch Directorate
              </span>
            </div>
          </div>

          {/* Right: Actions and Profile */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Dark/Light Mode Theme Switcher */}
            <ThemeSwitcher variant="nav" compact />

            {/* Sign Out Button */}
            <button
              onClick={onSignOut}
              className="h-8 sm:h-9 px-2 sm:px-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 hover:text-white border border-red-400/30 font-inter text-[11px] sm:text-[12px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
              title="Sign out of the Administrator Console"
            >
              <span className="material-symbols-outlined text-[16px] sm:text-[18px]">logout</span>
              <span className="hidden sm:inline">Sign Out</span>
            </button>

            {/* Admin Avatar */}
            <div className="flex items-center gap-2 pl-1.5 sm:pl-2 border-l border-white/20">
              <img
                src={admin.avatarUrl}
                alt={admin.name}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full ring-2 ring-[#0051d5] object-cover"
              />
              <div className="hidden lg:flex flex-col text-left">
                <span className="font-inter text-[12px] font-bold text-white leading-tight truncate max-w-[120px]">
                  {admin.name}
                </span>
                <span className="font-inter text-[10px] text-[#b9c4fc] leading-tight">
                  {admin.role}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {/* Key Metrics Row (Including Delayed SLA Watch) */}
        <section className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
          {/* Total Complaints */}
          <div className="bg-white rounded-2xl p-4 border border-[#e5eeff] shadow-xs flex flex-col">
            <div className="flex items-center justify-between text-[#45464f]">
              <span className="font-inter text-[11px] font-bold uppercase tracking-wider">
                Total
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#e5eeff] text-[#061343] flex items-center justify-center">
                <span className="material-symbols-outlined text-[16px]">receipt_long</span>
              </div>
            </div>
            <span className="font-jakarta text-[26px] font-extrabold text-[#061343] mt-1.5">
              {totalComplaints}
            </span>
            <span className="font-inter text-[10px] text-[#767680]">Active incidents</span>
          </div>

          {/* New Complaints */}
          <div className="bg-white rounded-2xl p-4 border border-[#e5eeff] shadow-xs flex flex-col">
            <div className="flex items-center justify-between text-[#ba1a1a]">
              <span className="font-inter text-[11px] font-bold uppercase tracking-wider">
                New
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#ffdad6] text-[#ba1a1a] flex items-center justify-center">
                <span className="material-symbols-outlined text-[16px]">new_releases</span>
              </div>
            </div>
            <span className="font-jakarta text-[26px] font-extrabold text-[#ba1a1a] mt-1.5">
              {newComplaints}
            </span>
            <span className="font-inter text-[10px] text-[#45464f]">Requires triage</span>
          </div>

          {/* In Progress */}
          <div className="bg-white rounded-2xl p-4 border border-[#e5eeff] shadow-xs flex flex-col">
            <div className="flex items-center justify-between text-[#0051d5]">
              <span className="font-inter text-[11px] font-bold uppercase tracking-wider">
                In Progress
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#e5eeff] text-[#0051d5] flex items-center justify-center">
                <span className="material-symbols-outlined text-[16px]">engineering</span>
              </div>
            </div>
            <span className="font-jakarta text-[26px] font-extrabold text-[#0051d5] mt-1.5">
              {inProgressComplaints}
            </span>
            <span className="font-inter text-[10px] text-[#45464f]">Field dispatched</span>
          </div>

          {/* Resolved */}
          <div className="bg-white rounded-2xl p-4 border border-[#e5eeff] shadow-xs flex flex-col">
            <div className="flex items-center justify-between text-[#047857]">
              <span className="font-inter text-[11px] font-bold uppercase tracking-wider">
                Resolved
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#ecfdf5] text-[#047857] flex items-center justify-center">
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
              </div>
            </div>
            <span className="font-jakarta text-[26px] font-extrabold text-[#047857] mt-1.5">
              {resolvedComplaints}
            </span>
            <span className="font-inter text-[10px] text-[#047857] font-semibold">98% Sign-off</span>
          </div>

          {/* Delayed & Escalated SLA Watch */}
          <div
            onClick={() => setActiveTab('escalated')}
            className={`rounded-2xl p-4 border shadow-xs flex flex-col cursor-pointer transition-all ${
              delayedComplaints.length > 0
                ? 'bg-red-50/80 border-red-200 hover:bg-red-100/70'
                : 'bg-white border-[#e5eeff] hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between text-red-600">
              <span className="font-inter text-[11px] font-bold uppercase tracking-wider flex items-center gap-1">
                <span>Delayed SLA</span>
                {delayedComplaints.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-red-600 animate-ping"></span>
                )}
              </span>
              <div className="w-7 h-7 rounded-lg bg-red-100 text-red-700 flex items-center justify-center">
                <span className="material-symbols-outlined text-[16px]">alarm_on</span>
              </div>
            </div>
            <span className="font-jakarta text-[26px] font-extrabold text-red-700 mt-1.5">
              {delayedComplaints.length}
            </span>
            <span className="font-inter text-[10px] text-red-600 font-semibold">
              {delayedComplaints.length > 0 ? 'Urgent: Breached' : '0 Breaches'}
            </span>
          </div>
        </section>

        {/* Admin Navigation Tabs */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#e5eeff] dark:border-[#1e293b] pb-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0 w-full lg:w-auto -mx-1 px-1">
            <button
              onClick={() => setActiveTab('tickets')}
              className={`px-3.5 py-2 rounded-xl font-inter text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'tickets'
                  ? 'bg-[#061343] dark:bg-[#3b82f6] text-white shadow-sm'
                  : 'bg-white dark:bg-[#111827] text-[#45464f] dark:text-[#cbd5e1] border border-[#e5eeff] dark:border-[#1e293b] hover:text-[#061343]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">list_alt</span>
              <span>Work Orders</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20">
                {complaints.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('escalated')}
              className={`px-3.5 py-2 rounded-xl font-inter text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'escalated'
                  ? 'bg-red-700 text-white shadow-sm'
                  : 'bg-white dark:bg-[#111827] text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/40 hover:bg-red-50'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">crisis_alert</span>
              <span>Delayed SLA</span>
              {delayedComplaints.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-red-600 text-white font-black animate-pulse">
                  {delayedComplaints.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-3.5 py-2 rounded-xl font-inter text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'analytics'
                  ? 'bg-gradient-to-r from-indigo-700 to-blue-700 text-white shadow-sm'
                  : 'bg-white dark:bg-[#111827] text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/40 hover:bg-indigo-50'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">insights</span>
              <span>Recurring Issues</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-indigo-100 text-indigo-800 font-extrabold">
                AI
              </span>
            </button>

            <button
              onClick={() => setActiveTab('assets')}
              className={`px-3.5 py-2 rounded-xl font-inter text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'assets'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-white dark:bg-[#111827] text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40 hover:bg-emerald-50'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">precision_manufacturing</span>
              <span>Assets & IoT</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-900 font-extrabold">
                IoT
              </span>
            </button>

            <button
              onClick={() => setActiveTab('heatmap')}
              className={`px-3.5 py-2 rounded-xl font-inter text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'heatmap'
                  ? 'bg-rose-700 text-white shadow-sm'
                  : 'bg-white dark:bg-[#111827] text-rose-800 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 hover:bg-rose-50'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">heat_pump</span>
              <span>Heatmap</span>
            </button>

            <button
              onClick={() => setActiveTab('3d-map')}
              className={`px-3.5 py-2 rounded-xl font-inter text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === '3d-map'
                  ? 'bg-[#0051d5] text-white shadow-sm'
                  : 'bg-white dark:bg-[#111827] text-[#0051d5] dark:text-[#60a5fa] border border-[#dbe1ff] dark:border-[#1e293b] hover:bg-[#eff4ff]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">deployed_code</span>
              <span>3D Twin & Map</span>
            </button>

            <button
              onClick={() => setActiveTab('departments')}
              className={`px-3.5 py-2 rounded-xl font-inter text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'departments'
                  ? 'bg-[#0051d5] text-white shadow-sm'
                  : 'bg-white dark:bg-[#111827] text-[#45464f] dark:text-[#cbd5e1] border border-[#e5eeff] dark:border-[#1e293b] hover:text-[#061343]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">corporate_fare</span>
              <span>Departments</span>
            </button>
          </div>

          {/* Quick Admin Actions */}
          <div className="flex items-center gap-2 shrink-0 self-start lg:self-auto">
            {onBroadcastNotice && (
              <button
                onClick={() => setShowBroadcastModal(true)}
                className="px-3.5 py-2 rounded-xl bg-[#0051d5] hover:bg-[#316bf3] text-white font-inter text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
                title="Publish a live announcement to all student dashboards"
              >
                <span className="material-symbols-outlined text-[17px]">campaign</span>
                <span>Broadcast Notice</span>
              </button>
            )}
            <button
              onClick={handleTriggerAutoEscalation}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-inter text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              title="Scan all tickets against SLA targets and auto-escalate breached tickets"
            >
              <span className="material-symbols-outlined text-[18px]">bolt</span>
              <span>Scan & Auto-Escalate</span>
            </button>
          </div>
        </section>

        {/* Escalation Engine Feedback */}
        {escalationFeedback && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-center justify-between text-amber-900 animate-fadeIn shadow-xs">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[22px] text-amber-700">info</span>
              <span className="text-xs font-bold">{escalationFeedback}</span>
            </div>
            <button
              onClick={() => setEscalationFeedback(null)}
              className="text-amber-700 hover:text-amber-900 text-xs font-bold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: WORK ORDERS & DISPATCH TABLE */}
        {activeTab === 'tickets' && (
          <section className="bg-white rounded-2xl border border-[#e5eeff] shadow-xs p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-jakarta text-[18px] font-extrabold text-[#061343]">
                  Facility Incidents & Work Orders
                </h2>
                <p className="font-jakarta text-[12px] text-[#45464f]">
                  Click on any complaint to update triage status, reassign field staff, or enter remarks.
                </p>
              </div>

              {/* Status Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5 bg-[#f8f9ff] border border-[#e5eeff] p-1 rounded-xl">
                <button
                  onClick={() => setStatusFilter('ALL')}
                  className={`px-3 py-1.5 rounded-lg font-inter text-[11px] font-bold transition-all cursor-pointer ${
                    statusFilter === 'ALL'
                      ? 'bg-[#061343] text-white shadow-xs'
                      : 'text-[#45464f] hover:text-[#061343]'
                  }`}
                >
                  All ({complaints.length})
                </button>
                <button
                  onClick={() => setStatusFilter('Submitted')}
                  className={`px-3 py-1.5 rounded-lg font-inter text-[11px] font-bold transition-all cursor-pointer ${
                    statusFilter === 'Submitted'
                      ? 'bg-[#ba1a1a] text-white shadow-xs'
                      : 'text-[#45464f] hover:text-[#061343]'
                  }`}
                >
                  New ({newComplaints})
                </button>
                <button
                  onClick={() => setStatusFilter('In Progress')}
                  className={`px-3 py-1.5 rounded-lg font-inter text-[11px] font-bold transition-all cursor-pointer ${
                    statusFilter === 'In Progress'
                      ? 'bg-[#0051d5] text-white shadow-xs'
                      : 'text-[#45464f] hover:text-[#061343]'
                  }`}
                >
                  In Progress ({inProgressComplaints})
                </button>
                <button
                  onClick={() => setStatusFilter('Resolved')}
                  className={`px-3 py-1.5 rounded-lg font-inter text-[11px] font-bold transition-all cursor-pointer ${
                    statusFilter === 'Resolved'
                      ? 'bg-[#047857] text-white shadow-xs'
                      : 'text-[#45464f] hover:text-[#061343]'
                  }`}
                >
                  Resolved ({resolvedComplaints})
                </button>
              </div>
            </div>

            {/* Search & Category Filter Controls */}
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <div className="relative flex-1 w-full flex items-center bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2">
                <span className="material-symbols-outlined text-[#767680] text-[18px] mr-2">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ticket ID (CMP-1025), student name, room, or category..."
                  className="w-full bg-transparent font-inter text-[12px] text-[#061343] placeholder:text-[#767680] focus:outline-hidden"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-[#767680] hover:text-[#061343]"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                )}
              </div>

              <div className="w-full sm:w-auto flex items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as any)}
                  className="w-full sm:w-auto bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2 font-inter text-[12px] font-semibold text-[#061343] focus:outline-hidden cursor-pointer"
                >
                  <option value="ALL">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji} {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-3 py-2 rounded-xl bg-[#eff4ff] hover:bg-[#dbe1ff] text-[#0051d5] border border-[#d3e4fe] font-inter text-[12px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  title="Download filtered work orders as CSV"
                >
                  <span className="material-symbols-outlined text-[16px]">download</span>
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Table for Desktop / Cards for Mobile */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5eeff] text-[#767680] font-inter text-[11px] uppercase tracking-wider font-bold">
                    <th className="py-3 px-3">Ticket ID</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3">Student</th>
                    <th className="py-3 px-3">Urgency</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Assigned Lead / Dept</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5eeff]">
                  {filtered.map((complaint) => {
                    const isResolved = complaint.status === 'Resolved';
                    const isInProgress = complaint.status === 'In Progress';
                    const isOverdue =
                      !isResolved &&
                      (complaint.isDelayed ||
                        complaint.isEscalated ||
                        (complaint.slaDeadlineIso &&
                          new Date(complaint.slaDeadlineIso).getTime() < nowMs));

                    return (
                      <tr
                        key={complaint.id}
                        className={`hover:bg-[#f8f9ff] transition-colors cursor-pointer group ${
                          isOverdue ? 'bg-red-50/40' : ''
                        }`}
                        onClick={() => onOpenManageModal(complaint)}
                      >
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <span className="bg-[#e5eeff] text-[#061343] font-inter text-[11px] font-bold px-2 py-0.5 rounded-md">
                              {complaint.id}
                            </span>
                            {isOverdue && (
                              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-red-100 text-red-700 border border-red-300">
                                ⏰ Overdue
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span className="font-inter text-[12px] font-semibold text-[#061343] flex items-center gap-1">
                            <span>{CATEGORIES.find((c) => c.id === complaint.category)?.emoji}</span>
                            <span>{complaint.category}</span>
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="flex flex-col">
                            <span className="font-inter text-[12px] font-bold text-[#061343]">
                              {complaint.room}
                            </span>
                            <span className="font-inter text-[11px] text-[#767680]">
                              {complaint.building}
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <div className="flex flex-col">
                            <span className="font-inter text-[12px] font-semibold text-[#061343]">
                              {complaint.studentName}
                            </span>
                            <span className="font-inter text-[10px] text-[#767680]">
                              {complaint.studentRollNo}
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`font-inter text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              complaint.urgency === 'critical'
                                ? 'bg-red-600 text-white animate-pulse'
                                : complaint.urgency === 'high'
                                ? 'bg-[#ffdad6] text-[#ba1a1a]'
                                : complaint.urgency === 'medium'
                                ? 'bg-[#e5eeff] text-[#0051d5]'
                                : 'bg-[#f1f5f9] text-[#475569]'
                            }`}
                          >
                            {complaint.urgency.toUpperCase()}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-inter text-[11px] font-semibold ${
                              isResolved
                                ? 'bg-[#ecfdf5] text-[#047857]'
                                : complaint.status === 'Escalated'
                                ? 'bg-red-600 text-white font-bold'
                                : isInProgress
                                ? 'bg-[#eff4ff] text-[#0051d5]'
                                : 'bg-[#ffdad6]/60 text-[#ba1a1a]'
                            }`}
                          >
                            {isInProgress && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#0051d5] animate-ping"></span>
                            )}
                            <span>{complaint.status}</span>
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="flex flex-col">
                            <span className="font-inter text-[12px] text-[#061343]">
                              {complaint.assignedTechName || 'Queued'}
                            </span>
                            <span className="font-inter text-[10px] text-[#767680] truncate max-w-[150px]">
                              {complaint.assignedDept || 'Facilities'}
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenManageModal(complaint);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0051d5] text-white font-inter text-[11px] font-bold hover:bg-[#316bf3] transition-all cursor-pointer shadow-xs"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filtered.length === 0 && (
                <div className="p-8 text-center text-[#767680] font-jakarta text-[13px]">
                  No incident tickets match the selected filters.
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 2: DELAYED SLA ESCALATIONS MONITOR */}
        {activeTab === 'escalated' && (
          <section className="flex flex-col gap-5">
            {/* Header Alert Card */}
            <div className="bg-gradient-to-r from-red-900 via-red-800 to-[#061343] text-white rounded-2xl p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/30 text-red-200 text-xs font-bold">
                  <span className="material-symbols-outlined text-[14px]">warning</span>
                  Automatic SLA Escalation Engine Active
                </div>
                <h2 className="text-xl font-black font-jakarta tracking-tight">
                  Delayed & Overdue Complaints Command
                </h2>
                <p className="text-xs text-red-100 max-w-xl">
                  Complaints that breach their category-specific SLA window are automatically elevated to Tier 2 (HOD Direct Intervention) and Tier 3 (Dean & Directorate).
                </p>
              </div>

              <button
                onClick={handleTriggerAutoEscalation}
                className="self-start sm:self-center px-4 py-2.5 rounded-xl bg-white text-red-800 font-inter text-xs font-extrabold hover:bg-red-50 transition-all shadow-md active:scale-95 cursor-pointer shrink-0 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">forward_to_inbox</span>
                <span>Send Emergency Escalation Alerts</span>
              </button>
            </div>

            {/* Delayed Complaints List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {delayedComplaints.map((c) => {
                const targetDept = CAMPUS_DEPARTMENTS.find((d) => d.id === c.assignedDeptId) || {
                  name: c.assignedDept || 'General Operations',
                  hodName: c.assignedHodName || 'HOD Facilities',
                  hodEmail: c.assignedHodEmail || 'hod@university.edu',
                  leadTechnician: c.assignedTechName || 'Field Lead',
                };

                return (
                  <div
                    key={c.id}
                    className="bg-white rounded-2xl border-2 border-red-300 p-5 shadow-sm space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-800 font-mono text-xs font-extrabold">
                          {c.id}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold uppercase">
                          SLA Breached
                        </span>
                      </div>

                      <h3 className="font-bold text-sm text-[#061343] line-clamp-1">{c.title}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{c.description}</p>

                      <div className="p-3 bg-red-50/70 rounded-xl border border-red-200 text-xs space-y-1">
                        <div className="flex justify-between text-red-900 font-semibold">
                          <span>Target SLA Window:</span>
                          <span>{c.targetSlaHours || 6} Hours</span>
                        </div>
                        <div className="flex justify-between text-red-800">
                          <span>Escalated To:</span>
                          <span className="font-bold">{c.escalatedTo || `${targetDept.hodName} (HOD)`}</span>
                        </div>
                        <div className="flex justify-between text-red-800">
                          <span>Department:</span>
                          <span>{c.assignedDept || targetDept.name}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div className="text-[11px] text-slate-500">
                        Student: <span className="font-bold text-slate-700">{c.studentName}</span> ({c.studentRollNo})
                      </div>
                      <button
                        onClick={() => onOpenManageModal(c)}
                        className="px-3 py-1.5 rounded-lg bg-red-700 text-white font-inter text-xs font-bold hover:bg-red-800 transition-colors cursor-pointer"
                      >
                        Intervene Ticket
                      </button>
                    </div>
                  </div>
                );
              })}

              {delayedComplaints.length === 0 && (
                <div className="col-span-full p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-2">
                  <span className="material-symbols-outlined text-4xl text-emerald-600">
                    verified
                  </span>
                  <h3 className="font-bold text-base text-slate-800">Zero SLA Breaches Currently</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    All campus complaints are being attended to and resolved within their designated SLA time limits.
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: RECURRING PROBLEMS & PREDICTIVE ANALYTICS */}
        {activeTab === 'analytics' && (
          <section className="space-y-4">
            <RecurringProblemsAnalytics
              complaints={complaints}
              onSelectComplaint={(c) => onOpenManageModal(c)}
            />
          </section>
        )}

        {/* TAB 4: CAMPUS DEPARTMENTS & HOD ROUTING MATRIX */}
        {activeTab === 'departments' && (
          <section className="space-y-4">
            <div className="bg-white rounded-2xl p-5 border border-[#e5eeff] shadow-xs">
              <h2 className="font-jakarta text-lg font-extrabold text-[#061343]">
                Automated Department Routing Directory & HOD Service Levels
              </h2>
              <p className="font-jakarta text-xs text-[#45464f] mt-1">
                The AI Complaint Engine routes reported tickets directly to these department heads with contractually binding resolution windows.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CAMPUS_DEPARTMENTS.map((dept) => {
                const assignedTickets = complaints.filter(
                  (c) => c.assignedDeptId === dept.id || dept.categoryKeys.includes(c.category)
                );

                return (
                  <div
                    key={dept.id}
                    className="bg-white rounded-2xl border border-[#e5eeff] p-5 shadow-xs flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded bg-blue-100 text-[#0051d5] font-mono text-[11px] font-extrabold">
                          {dept.shortCode}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          {assignedTickets.length} active tickets
                        </span>
                      </div>

                      <h3 className="font-bold text-sm text-[#061343]">{dept.name}</h3>
                      <p className="text-xs text-slate-500">{dept.hodTitle}</p>

                      <div className="p-3 bg-slate-50 rounded-xl space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">HOD Lead:</span>
                          <span className="font-bold text-slate-800">{dept.hodName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">HOD Email:</span>
                          <span className="text-[#0051d5] font-medium truncate max-w-[150px]">
                            {dept.hodEmail}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Field Lead:</span>
                          <span className="font-medium text-slate-700">
                            {dept.leadTechnician} ({dept.technicianPhone})
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          SLA Resolution Target:
                        </span>
                        <div className="grid grid-cols-4 gap-1 text-center">
                          <div className="bg-red-50 p-1 rounded text-[10px]">
                            <span className="font-bold text-red-700 block">Crit</span>
                            <span className="text-slate-600">{dept.slaStandardHours.critical}h</span>
                          </div>
                          <div className="bg-amber-50 p-1 rounded text-[10px]">
                            <span className="font-bold text-amber-700 block">High</span>
                            <span className="text-slate-600">{dept.slaStandardHours.high}h</span>
                          </div>
                          <div className="bg-blue-50 p-1 rounded text-[10px]">
                            <span className="font-bold text-blue-700 block">Med</span>
                            <span className="text-slate-600">{dept.slaStandardHours.medium}h</span>
                          </div>
                          <div className="bg-slate-100 p-1 rounded text-[10px]">
                            <span className="font-bold text-slate-700 block">Low</span>
                            <span className="text-slate-600">{dept.slaStandardHours.low}h</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Tab 5: Asset Management & Predictive Maintenance */}
        {activeTab === 'assets' && (
          <AssetManagementView
            complaints={complaints}
            onOpenComplaint={(c) => onOpenManageModal(c)}
          />
        )}

        {/* Tab 6: Campus Incident Heatmap */}
        {activeTab === 'heatmap' && (
          <CampusHeatmapView
            complaints={complaints}
            onSelectComplaint={(c) => onOpenManageModal(c)}
          />
        )}

        {/* Tab 7: 3D Campus Twin & Google Maps Platform */}
        {activeTab === '3d-map' && (
          <CampusFacilityMap
            complaints={complaints}
            onSelectComplaint={(c) => onOpenManageModal(c)}
          />
        )}
      </main>

      {/* Broadcast Campus Notice Modal */}
      {showBroadcastModal && (
        <div
          className="fixed inset-0 z-50 bg-[#061343]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowBroadcastModal(false);
          }}
        >
          <form
            onSubmit={handlePublishBroadcast}
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-[#e5eeff] flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between border-b border-[#e5eeff] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0051d5] text-white flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">campaign</span>
                </div>
                <div>
                  <h3 className="font-jakarta text-base font-extrabold text-[#061343]">
                    Broadcast Campus Notice
                  </h3>
                  <p className="font-inter text-[11px] text-[#767680]">
                    Appears live on Student Portal & Alerts Feed
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBroadcastModal(false)}
                className="text-[#767680] hover:text-[#061343] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-inter text-xs font-bold text-[#061343]">Notice Title</label>
              <input
                type="text"
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="e.g. Scheduled Power Maintenance - Block A"
                className="bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2 font-inter text-xs text-[#061343] focus:outline-hidden focus:border-[#0051d5]"
                required
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-inter text-xs font-bold text-[#061343]">
                Announcement Message
              </label>
              <textarea
                rows={4}
                value={noticeMessage}
                onChange={(e) => setNoticeMessage(e.target.value)}
                placeholder="Write the maintenance window, affected buildings, and student instructions..."
                className="bg-[#f8f9ff] border border-[#e5eeff] rounded-xl p-3 font-jakarta text-xs text-[#061343] focus:outline-hidden focus:border-[#0051d5] resize-none"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#e5eeff]">
              <button
                type="button"
                onClick={() => setShowBroadcastModal(false)}
                className="px-4 py-2 rounded-xl border border-[#e5eeff] text-[#45464f] font-inter text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0051d5] hover:bg-[#316bf3] text-white font-inter text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">send</span>
                <span>Publish Live Notice</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
