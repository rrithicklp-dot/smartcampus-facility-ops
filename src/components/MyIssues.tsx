import React, { useState } from 'react';
import { Complaint, ComplaintStatus } from '../types';
import { CATEGORIES } from '../data/mockData';

interface MyIssuesProps {
  complaints: Complaint[];
  onOpenComplaint: (complaint: Complaint) => void;
  onFileNew: () => void;
}

export const MyIssues: React.FC<MyIssuesProps> = ({
  complaints,
  onOpenComplaint,
  onFileNew,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'resolved'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = complaints.filter((c) => {
    if (filter === 'active' && c.status === 'Resolved') return false;
    if (filter === 'resolved' && c.status !== 'Resolved') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = c.id.toLowerCase().includes(q);
      const matchCat = c.category.toLowerCase().includes(q);
      const matchDesc = c.description.toLowerCase().includes(q);
      const matchRoom = c.room.toLowerCase().includes(q);
      return matchId || matchCat || matchDesc || matchRoom;
    }
    return true;
  });

  return (
    <div className="flex flex-col w-full max-w-2xl mx-auto px-4 pb-28 pt-2 gap-4">
      <div className="flex items-center justify-between pt-1">
        <div className="flex flex-col">
          <h1 className="font-jakarta text-[22px] font-extrabold text-[#061343]">My Issues</h1>
          <p className="font-jakarta text-[13px] text-[#45464f]">
            Track status updates and technician logs in real-time.
          </p>
        </div>
        <button
          onClick={onFileNew}
          className="inline-flex items-center gap-1.5 bg-[#0051d5] text-white px-3 py-1.5 rounded-xl font-inter text-[12px] font-bold shadow-2xs hover:bg-[#316bf3] active:scale-95 transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          <span>New Ticket</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative flex items-center bg-white border border-[#e5eeff] rounded-xl px-3 py-2 shadow-2xs focus-within:border-[#0051d5]">
        <span className="material-symbols-outlined text-[#767680] text-[20px] mr-2">search</span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by ID (e.g. CMP-1025), category, or room..."
          className="w-full bg-transparent font-inter text-[13px] text-[#0b1c30] placeholder:text-[#767680] focus:outline-hidden"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="text-[#767680] hover:text-[#061343] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 bg-[#e5eeff] p-1 rounded-xl">
        <button
          onClick={() => setFilter('all')}
          className={`flex-1 py-1.5 rounded-lg font-inter text-[12px] font-bold transition-all cursor-pointer ${
            filter === 'all'
              ? 'bg-white text-[#061343] shadow-xs'
              : 'text-[#45464f] hover:text-[#061343]'
          }`}
        >
          All ({complaints.length})
        </button>
        <button
          onClick={() => setFilter('active')}
          className={`flex-1 py-1.5 rounded-lg font-inter text-[12px] font-bold transition-all cursor-pointer ${
            filter === 'active'
              ? 'bg-white text-[#0051d5] shadow-xs'
              : 'text-[#45464f] hover:text-[#061343]'
          }`}
        >
          Active ({complaints.filter((c) => c.status !== 'Resolved').length})
        </button>
        <button
          onClick={() => setFilter('resolved')}
          className={`flex-1 py-1.5 rounded-lg font-inter text-[12px] font-bold transition-all cursor-pointer ${
            filter === 'resolved'
              ? 'bg-white text-[#047857] shadow-xs'
              : 'text-[#45464f] hover:text-[#061343]'
          }`}
        >
          Resolved ({complaints.filter((c) => c.status === 'Resolved').length})
        </button>
      </div>

      {/* Tickets List */}
      <div className="flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 bg-white border border-[#e5eeff] rounded-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-[#e5eeff] flex items-center justify-center text-[#0051d5] mb-2">
              <span className="material-symbols-outlined text-[24px]">inbox</span>
            </div>
            <span className="font-jakarta text-[15px] font-bold text-[#061343]">
              No complaints found
            </span>
            <p className="font-jakarta text-[12px] text-[#45464f] max-w-xs mt-1">
              No facility reports match your filter criteria. File a new complaint if you face an issue.
            </p>
            <button
              onClick={onFileNew}
              className="mt-3 px-4 py-2 bg-[#0051d5] text-white rounded-xl font-inter text-[12px] font-bold cursor-pointer"
            >
              File New Complaint
            </button>
          </div>
        ) : (
          filtered.map((complaint) => {
            const isResolved = complaint.status === 'Resolved';
            const isInProgress = complaint.status === 'In Progress';
            const isAck = complaint.status === 'Acknowledged';

            return (
              <article
                key={complaint.id}
                onClick={() => onOpenComplaint(complaint)}
                className="flex flex-col gap-2.5 rounded-2xl bg-white border border-[#e5eeff] hover:border-[#b4c5ff] p-3.5 shadow-2xs hover:shadow-sm transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#e5eeff] text-[#061343] font-inter text-[11px] font-bold">
                      {complaint.id}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#dde1ff] text-[#0b1746] font-inter text-[11px] font-semibold">
                      {complaint.category}
                    </span>
                  </div>

                  <div
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-inter text-[11px] font-semibold ${
                      isResolved
                        ? 'bg-[#ecfdf5] text-[#047857]'
                        : isInProgress
                        ? 'bg-[#eff4ff] text-[#0051d5]'
                        : isAck
                        ? 'bg-[#e5eeff] text-[#061343]'
                        : 'bg-[#f1f5f9] text-[#475569]'
                    }`}
                  >
                    {isInProgress && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0051d5] animate-ping"></span>
                    )}
                    <span>{complaint.status}</span>
                  </div>
                </div>

                <div className="flex gap-3 items-center">
                  {complaint.imageUrl ? (
                    <div className="w-14 h-14 rounded-lg bg-[#e5eeff] shrink-0 overflow-hidden border border-[#d3e4fe]">
                      <img
                        src={complaint.imageUrl}
                        alt="Evidence"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-[#eff4ff] border border-[#d3e4fe] shrink-0 flex items-center justify-center text-2xl">
                      {CATEGORIES.find((c) => c.id === complaint.category)?.emoji || '🔧'}
                    </div>
                  )}

                  <div className="flex flex-col flex-1 min-w-0">
                    <h3 className="font-jakarta text-[14px] font-bold text-[#0b1c30] line-clamp-1 group-hover:text-[#0051d5] transition-colors">
                      {complaint.title}
                    </h3>
                    <p className="font-jakarta text-[12px] text-[#45464f] mt-0.5 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[13px] text-[#767680]">
                        pin_drop
                      </span>
                      <span className="truncate">{complaint.room}</span>
                    </p>
                    <span className="font-inter text-[10px] text-[#767680] mt-0.5">
                      Updated {complaint.updatedAt}
                    </span>
                  </div>

                  <span className="material-symbols-outlined text-[#767680] group-hover:text-[#0051d5] group-hover:translate-x-0.5 transition-all text-[20px]">
                    chevron_right
                  </span>
                </div>

                {/* Progress Mini Bar */}
                <div className="w-full bg-[#e5eeff] rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-1.5 rounded-full ${
                      isResolved ? 'bg-[#10b981]' : 'bg-[#0051d5]'
                    }`}
                    style={{ width: `${complaint.progressPercent}%` }}
                  ></div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
