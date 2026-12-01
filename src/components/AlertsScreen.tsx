import React from 'react';
import { AppNotification } from '../types';

interface AlertsScreenProps {
  notifications: AppNotification[];
  onNotificationClick: (notif: AppNotification) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

export const AlertsScreen: React.FC<AlertsScreenProps> = ({
  notifications,
  onNotificationClick,
  onMarkAllRead,
  onClearAll,
}) => {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="flex flex-col w-full max-w-2xl mx-auto px-4 pb-28 pt-2 gap-4">
      <div className="flex items-center justify-between pt-1">
        <div>
          <h1 className="font-jakarta text-[22px] font-extrabold text-[#061343]">Alerts & Notices</h1>
          <p className="font-jakarta text-[13px] text-[#45464f]">
            Status updates and campus facility announcements.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {unreadCount > 0 && (
            <button
              onClick={onMarkAllRead}
              className="text-[11px] font-inter font-bold text-[#0051d5] hover:underline cursor-pointer bg-[#e5eeff] px-2.5 py-1 rounded-lg"
            >
              Mark all read
            </button>
          )}
          {notifications.length > 0 && (
            <button
              onClick={onClearAll}
              className="text-[11px] font-inter text-[#767680] hover:text-[#ba1a1a] cursor-pointer px-2 py-1"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-8 bg-white border border-[#e5eeff] rounded-2xl text-center mt-4">
          <div className="w-12 h-12 rounded-full bg-[#e5eeff] flex items-center justify-center text-[#0051d5] mb-2">
            <span className="material-symbols-outlined text-[24px]">notifications_off</span>
          </div>
          <span className="font-jakarta text-[15px] font-bold text-[#061343]">
            No alerts at this moment
          </span>
          <p className="font-jakarta text-[12px] text-[#45464f] mt-1">
            Whenever campus administration or technicians update your tickets, notifications will appear here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => onNotificationClick(notif)}
              className={`flex items-start gap-3 p-3.5 rounded-2xl border transition-all cursor-pointer ${
                notif.read
                  ? 'bg-white border-[#e5eeff] hover:border-[#b4c5ff]'
                  : 'bg-[#eff4ff] border-[#b4c5ff] shadow-xs'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  notif.type === 'resolved'
                    ? 'bg-[#ecfdf5] text-[#047857]'
                    : notif.type === 'notice'
                    ? 'bg-[#e5eeff] text-[#0051d5]'
                    : 'bg-[#dde1ff] text-[#061343]'
                }`}
              >
                <span className="material-symbols-outlined text-[19px]">
                  {notif.type === 'resolved'
                    ? 'check_circle'
                    : notif.type === 'notice'
                    ? 'campaign'
                    : 'notifications_active'}
                </span>
              </div>

              <div className="flex-1 flex flex-col min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-inter text-[13px] font-bold text-[#061343] truncate">
                    {notif.title}
                  </span>
                  <span className="font-inter text-[10px] text-[#767680] shrink-0">
                    {notif.timestamp}
                  </span>
                </div>
                <p className="font-jakarta text-[12px] text-[#45464f] mt-0.5 leading-relaxed">
                  {notif.message}
                </p>

                {notif.complaintId && (
                  <div className="flex items-center gap-1 mt-1.5 text-[11px] font-inter font-bold text-[#0051d5]">
                    <span>View Ticket {notif.complaintId}</span>
                    <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                  </div>
                )}
              </div>

              {!notif.read && (
                <span className="w-2 h-2 rounded-full bg-[#0051d5] shrink-0 mt-1"></span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Info notice explaining hackathon notification architecture */}
      <div className="bg-[#f8f9ff] border border-[#e5eeff] rounded-xl p-3 text-[11px] font-jakarta text-[#45464f] flex items-start gap-2">
        <span className="material-symbols-outlined text-[16px] text-[#0051d5] shrink-0 mt-0.5">
          info
        </span>
        <p>
          Status updates trigger instant in-app alerts. When administrators update status in the Admin Console, real-time events propagate here immediately.
        </p>
      </div>
    </div>
  );
};
