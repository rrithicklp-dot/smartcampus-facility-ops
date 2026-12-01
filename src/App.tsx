import React, { useState, useEffect } from 'react';
import {
  ActiveTab,
  Complaint,
  ComplaintCategory,
  StudentUser,
  AdminUser,
  AppNotification,
} from './types';
import {
  MOCK_COMPLAINTS,
  CURRENT_STUDENT,
  CURRENT_ADMIN,
  INITIAL_NOTIFICATIONS,
} from './data/mockData';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { StudentDashboard } from './components/StudentDashboard';
import { ReportForm } from './components/ReportForm';
import { IssueDetails } from './components/IssueDetails';
import { MyIssues } from './components/MyIssues';
import { AlertsScreen } from './components/AlertsScreen';
import { StudentLogin } from './components/StudentLogin';
import { AdminLogin } from './components/AdminLogin';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminComplaintModal } from './components/AdminComplaintModal';
import { ImageInspectModal } from './components/ImageInspectModal';
import { GeminiChatModal } from './components/GeminiChatModal';
import { CampusFacilityMap } from './components/CampusFacilityMap';
import { PortalGate } from './components/PortalGate';
import { AccessDeniedGuard } from './components/AccessDeniedGuard';
import { TicketGeneratedModal } from './components/TicketGeneratedModal';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import {
  subscribeToComplaints,
  saveComplaintToFirestore,
  updateComplaintInFirestore,
  deleteComplaintFromFirestore,
  subscribeToNotifications,
  saveNotificationToFirestore,
  markNotificationReadInFirestore,
  markAllNotificationsReadInFirestore,
  clearNotificationsInFirestore,
  getUserProfileFromFirestore,
} from './lib/firestoreService';
import { auth, onAuthStateChanged, fbSignOut } from './lib/firebase';

type AppRole = 'student' | 'admin' | null;
type AppView = 'portal-gate' | 'student-app' | 'admin-app' | 'student-login' | 'admin-login';

export function App() {
  // Persistence with localStorage
  const [complaints, setComplaints] = useState<Complaint[]>(() => {
    const saved = localStorage.getItem('smartcampus_complaints');
    return saved ? JSON.parse(saved) : MOCK_COMPLAINTS;
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = localStorage.getItem('smartcampus_notifications');
    return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
  });

  const [student, setStudent] = useState<StudentUser>(() => {
    const saved = localStorage.getItem('smartcampus_student');
    return saved ? JSON.parse(saved) : CURRENT_STUDENT;
  });

  const [admin, setAdmin] = useState<AdminUser>(CURRENT_ADMIN);

  // App role & navigation state
  const [activeRole, setActiveRole] = useState<AppRole>(() => {
    const saved = localStorage.getItem('smartcampus_active_role');
    if (saved === 'student' || saved === 'admin') return saved;
    return 'student';
  });

  const [appView, setAppView] = useState<AppView>(() => {
    const saved = localStorage.getItem('smartcampus_active_role');
    if (saved === 'admin') return 'admin-app';
    if (saved === 'student') return 'student-app';
    return 'student-app';
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [reportInitialCategory, setReportInitialCategory] = useState<ComplaintCategory | undefined>(
    'Electrical'
  );
  const [reportInitialBuilding, setReportInitialBuilding] = useState<string | undefined>(undefined);

  // Modals & inspect
  const [managingComplaint, setManagingComplaint] = useState<Complaint | null>(null);
  const [justCreatedTicket, setJustCreatedTicket] = useState<Complaint | null>(null);
  const [inspectImage, setInspectImage] = useState<{ url: string; caption: string } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Frame simulation mode: mobile preview frame vs responsive
  const [isPhoneFrame, setIsPhoneFrame] = useState<boolean>(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Subscribe to real-time Firestore synchronization ONLY when Firebase Auth user is signed in
  useEffect(() => {
    let unsubComplaints: (() => void) | null = null;
    let unsubNotifs: (() => void) | null = null;

    const cleanupCloudListeners = () => {
      if (unsubComplaints) {
        unsubComplaints();
        unsubComplaints = null;
      }
      if (unsubNotifs) {
        unsubNotifs();
        unsubNotifs = null;
      }
    };

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      cleanupCloudListeners();

      if (fbUser) {
        unsubComplaints = subscribeToComplaints((cloudComplaints) => {
          if (cloudComplaints && cloudComplaints.length > 0) {
            setComplaints(cloudComplaints);
          }
        });

        unsubNotifs = subscribeToNotifications((cloudNotifs) => {
          if (cloudNotifs && cloudNotifs.length > 0) {
            setNotifications(cloudNotifs);
          }
        });

        try {
          const profile = await getUserProfileFromFirestore(fbUser.uid);
          if (profile?.role === 'admin' || fbUser.email === 'rrithicklp@gmail.com') {
            setAdmin((prev) => ({
              ...prev,
              id: fbUser.uid,
              name: fbUser.displayName || prev.name,
              email: fbUser.email || prev.email,
              avatarUrl: fbUser.photoURL || prev.avatarUrl,
            }));
            setActiveRole('admin');
            setAppView('admin-app');
          } else {
            setStudent((prev) => ({
              ...prev,
              id: fbUser.uid,
              name: fbUser.displayName || prev.name,
              email: fbUser.email || prev.email,
              avatarUrl: fbUser.photoURL || prev.avatarUrl,
            }));
            setActiveRole('student');
            setAppView('student-app');
          }
        } catch (err) {
          console.warn('Profile hydration error:', err);
        }
      }
    });

    return () => {
      cleanupCloudListeners();
      unsubAuth();
    };
  }, []);

  // Sync to localStorage as fast client cache
  useEffect(() => {
    localStorage.setItem('smartcampus_complaints', JSON.stringify(complaints));
  }, [complaints]);

  useEffect(() => {
    localStorage.setItem('smartcampus_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('smartcampus_student', JSON.stringify(student));
  }, [student]);

  useEffect(() => {
    if (activeRole) {
      localStorage.setItem('smartcampus_active_role', activeRole);
    } else {
      localStorage.removeItem('smartcampus_active_role');
    }
  }, [activeRole]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSignOut = async () => {
    try {
      await fbSignOut(auth);
    } catch (err) {
      console.warn('Sign out error:', err);
    }
    setActiveRole(null);
    localStorage.removeItem('smartcampus_active_role');
    setAppView('portal-gate');
    showToast('Signed out of session. Access to experience revoked.');
  };

  const handleResetData = () => {
    setShowResetConfirm(true);
  };

  const confirmResetData = () => {
    setComplaints(MOCK_COMPLAINTS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setStudent(CURRENT_STUDENT);
    setSelectedComplaint(null);
    setActiveRole('student');
    setAppView('student-app');
    setShowResetConfirm(false);
    localStorage.removeItem('smartcampus_complaints');
    localStorage.removeItem('smartcampus_notifications');
    localStorage.removeItem('smartcampus_student');
    localStorage.setItem('smartcampus_active_role', 'student');
    showToast('Demo data successfully restored to factory state.');
  };

  // Student filing new complaint
  const handleFileComplaintSubmit = (newComplaint: Complaint) => {
    setComplaints((prev) => [newComplaint, ...prev]);

    // Dispatch in-app notification
    const newNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      complaintId: newComplaint.id,
      title: `Complaint Registered (${newComplaint.id})`,
      message: `Your report "${newComplaint.title}" has been registered and dispatched to ${newComplaint.assignedDept}.`,
      timestamp: 'Just now',
      type: 'update',
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);

    // Persist to Cloud Firestore
    saveComplaintToFirestore(newComplaint).catch((err) => {
      console.warn('Could not save complaint to Firestore:', err);
    });
    saveNotificationToFirestore(newNotif).catch((err) => {
      console.warn('Could not save notification to Firestore:', err);
    });

    // Dispatch digital ticket modal and navigate to tracker
    setJustCreatedTicket(newComplaint);
    setSelectedComplaint(newComplaint);
    showToast(`Ticket ${newComplaint.id} generated! Routed to ${newComplaint.assignedDept}.`);
  };

  // Admin updating a complaint
  const handleAdminUpdateComplaint = (updated: Complaint) => {
    setComplaints((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));

    // Generate student notification matching Image 3 requirements
    const notifTitle =
      updated.status === 'Resolved'
        ? `Complaint Resolved (${updated.id})`
        : `Complaint Update (${updated.id})`;

    const notifMessage =
      updated.status === 'Resolved'
        ? `Your complaint ${updated.id} has been successfully resolved. "${updated.officialNote}"`
        : `Your complaint ${updated.id} has been changed to ${updated.status}. Official Note: "${updated.officialNote}"`;

    const newNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      complaintId: updated.id,
      title: notifTitle,
      message: notifMessage,
      timestamp: 'Just now',
      type: updated.status === 'Resolved' ? 'resolved' : 'update',
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);

    // Persist updates to Cloud Firestore
    updateComplaintInFirestore(updated.id, updated).catch((err) => {
      console.warn('Could not update complaint in Firestore:', err);
    });
    saveNotificationToFirestore(newNotif).catch((err) => {
      console.warn('Could not save notification to Firestore:', err);
    });

    // Update selected if open
    if (selectedComplaint && selectedComplaint.id === updated.id) {
      setSelectedComplaint(updated);
    }

    showToast(`Complaint ${updated.id} updated to "${updated.status}"`);
  };

  // Student canceling/withdrawing a ticket
  const handleCancelTicket = (complaintId: string) => {
    setComplaints((prev) => prev.filter((c) => c.id !== complaintId));
    setSelectedComplaint(null);
    deleteComplaintFromFirestore(complaintId).catch((err) => {
      console.warn('Could not delete complaint from Firestore:', err);
    });
    showToast(`Ticket ${complaintId} withdrawn from queue.`);
  };

  // Student rating a resolved complaint
  const handleRateComplaint = (complaintId: string, rating: number, feedback: string) => {
    const now = new Date();
    const submittedAt = `Today, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const ratingLogItem = {
      id: `act-rate-${Date.now()}`,
      title: `Student Rated Service ${rating}/5 Stars`,
      description: feedback ? `Feedback: "${feedback}"` : 'Resolution verified by student.',
      timestamp: submittedAt,
    };

    let updatedRecord: Complaint | null = null;
    setComplaints((prev) =>
      prev.map((c) => {
        if (c.id !== complaintId) return c;
        updatedRecord = {
          ...c,
          satisfactionRating: rating,
          satisfactionFeedback: feedback,
          satisfactionSubmittedAt: submittedAt,
          updatedAt: submittedAt,
          activityLog: [ratingLogItem, ...c.activityLog],
        };
        return updatedRecord;
      })
    );

    if (selectedComplaint && selectedComplaint.id === complaintId) {
      setSelectedComplaint((prev) =>
        prev
          ? {
              ...prev,
              satisfactionRating: rating,
              satisfactionFeedback: feedback,
              satisfactionSubmittedAt: submittedAt,
              updatedAt: submittedAt,
              activityLog: [ratingLogItem, ...prev.activityLog],
            }
          : prev
      );
    }

    updateComplaintInFirestore(complaintId, {
      satisfactionRating: rating,
      satisfactionFeedback: feedback,
      satisfactionSubmittedAt: submittedAt,
      updatedAt: submittedAt,
      ...(updatedRecord ? { activityLog: (updatedRecord as Complaint).activityLog } : {}),
    }).catch((err) => {
      console.warn('Could not persist satisfaction rating to Firestore:', err);
    });

    showToast(`Thank you! ${rating}-star feedback saved for ${complaintId}.`);
  };

  // Admin broadcasting a campus-wide facility notice
  const handleBroadcastNotice = (title: string, message: string) => {
    const newNotice: AppNotification = {
      id: `notif-notice-${Date.now()}`,
      title: `📢 ${title}`,
      message,
      timestamp: 'Just now',
      read: false,
      type: 'notice',
    };
    setNotifications((prev) => [newNotice, ...prev]);
    saveNotificationToFirestore(newNotice).catch((err) => {
      console.warn('Could not persist broadcast notice to Firestore:', err);
    });
    showToast('Campus notice published to all student dashboards.');
  };

  // Mark all notifications read
  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    markAllNotificationsReadInFirestore().catch((err) => {
      console.warn('Could not mark notifications read in Firestore:', err);
    });
    showToast('All alerts marked as read.');
  };

  const handleClearAllNotifications = () => {
    setNotifications([]);
    clearNotificationsInFirestore().catch((err) => {
      console.warn('Could not clear notifications in Firestore:', err);
    });
    showToast('Alert notifications cleared.');
  };

  const unreadAlertsCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] flex flex-col font-sans antialiased selection:bg-[#0051d5] selection:text-white transition-colors duration-200">
      {/* Case A Demo Key Quota Exceeded Banner */}
      {mapsQuotaExceeded && (
        <div className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 text-amber-950 px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-inter shadow-sm">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-amber-700 text-[18px] shrink-0">warning</span>
            <span>
              Google Maps Platform demo key quota reached. Switch to a custom API key in your project settings —{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline text-amber-900 hover:text-amber-700"
              >
                Quota troubleshooting guide
              </a>
              .
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            className="text-amber-800 hover:text-amber-950 font-bold cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Navigation & Global Controls Toolbar */}
      <nav className="sticky top-0 z-50 bg-[#061343] dark:bg-[#070d1e] text-white border-b border-[#1e2958] px-3 sm:px-4 py-2 flex items-center justify-between gap-2 shadow-xs text-xs">
        {/* Left: App Branding & Role Badge */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div
            onClick={() => setAppView('portal-gate')}
            className="flex items-center gap-2 cursor-pointer select-none group"
            title="Return to SmartCampus Portals Gateway"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#0051d5] flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[18px] sm:text-[20px] text-[#6ffbbe]">school</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-jakarta font-extrabold text-white tracking-tight text-[13px] sm:text-[15px]">
                SmartCampus
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse"></span>
            </div>
          </div>

          {/* Current Role Tag */}
          {activeRole && (
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-inter">
              <span className="text-white/60">Role:</span>
              <span
                className={`font-bold capitalize ${
                  activeRole === 'student' ? 'text-emerald-300' : 'text-[#6ffbbe]'
                }`}
              >
                {activeRole}
              </span>
            </div>
          )}
        </div>

        {/* Right: Properly Arranged Action Icons & Tool Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Switch Portal Button */}
          <button
            onClick={() => setAppView('portal-gate')}
            className="h-8 px-2 sm:px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#b9c4fc] hover:text-white font-inter text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
            title="Choose a different portal"
          >
            <span className="material-symbols-outlined text-[16px]">apps</span>
            <span className="hidden md:inline">Portals</span>
          </button>

          {/* Mobile Phone Frame Toggle */}
          {appView === 'student-app' && activeRole === 'student' && (
            <button
              onClick={() => setIsPhoneFrame(!isPhoneFrame)}
              className={`h-8 px-2 sm:px-2.5 rounded-lg font-inter text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                isPhoneFrame
                  ? 'bg-[#0051d5] text-white shadow-xs'
                  : 'bg-white/10 hover:bg-white/20 text-[#b9c4fc] hover:text-white'
              }`}
              title={isPhoneFrame ? 'Switch to Full Width Frame' : 'Switch to Mobile Frame'}
            >
              <span className="material-symbols-outlined text-[16px]">
                {isPhoneFrame ? 'desktop_windows' : 'smartphone'}
              </span>
              <span className="hidden lg:inline">
                {isPhoneFrame ? 'Full Width' : 'Mobile Frame'}
              </span>
            </button>
          )}

          {/* Dark / Light Theme Switcher */}
          <ThemeSwitcher variant="nav" compact />

          {/* Reset Demo Data Button */}
          <button
            onClick={handleResetData}
            className="h-8 px-2 sm:px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#b9c4fc] hover:text-white font-inter text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
            title="Reset complaints and notifications to default"
          >
            <span className="material-symbols-outlined text-[16px]">restart_alt</span>
            <span className="hidden xl:inline">Reset</span>
          </button>

          {/* Sign Out Button */}
          {activeRole && (
            <button
              onClick={handleSignOut}
              className="h-8 px-2 sm:px-2.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 hover:text-white border border-red-400/30 font-inter text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ml-0.5"
              title="Sign Out of current portal session"
            >
              <span className="material-symbols-outlined text-[15px]">logout</span>
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          )}
        </div>
      </nav>

      {/* Main Viewport Router with Strict Role Segregation */}
      <div className="flex-1 flex flex-col justify-start">
        {/* 0. Portal Selection Gateway */}
        {appView === 'portal-gate' && (
          <PortalGate
            currentRole={activeRole}
            onSelectStudent={() => {
              if (activeRole === 'student') {
                setAppView('student-app');
              } else {
                setAppView('student-login');
              }
            }}
            onSelectAdmin={() => {
              if (activeRole === 'admin') {
                setAppView('admin-app');
              } else {
                setAppView('admin-login');
              }
            }}
            onSignOut={handleSignOut}
          />
        )}

        {/* 1. Student Login Screen */}
        {appView === 'student-login' && (
          <StudentLogin
            onLoginSuccess={(loggedStudent) => {
              setStudent(loggedStudent);
              setActiveRole('student');
              localStorage.setItem('smartcampus_active_role', 'student');
              setAppView('student-app');
              setActiveTab('dashboard');
              showToast(`Logged in as student ${loggedStudent.name} (${loggedStudent.rollNo})`);
            }}
            onSwitchToAdmin={() => setAppView('admin-login')}
            onBackToGate={() => setAppView('portal-gate')}
          />
        )}

        {/* 2. Admin Login Screen */}
        {appView === 'admin-login' && (
          <AdminLogin
            onLoginSuccess={(loggedAdmin) => {
              setAdmin(loggedAdmin);
              setActiveRole('admin');
              localStorage.setItem('smartcampus_active_role', 'admin');
              setAppView('admin-app');
              showToast(`Authenticated into Campus Facilities Admin Console`);
            }}
            onSwitchToStudent={() => setAppView('student-login')}
            onBackToGate={() => setAppView('portal-gate')}
          />
        )}

        {/* 3. Admin Console Screen - STRICTLY ACCESSED ONLY BY ADMIN */}
        {appView === 'admin-app' && (
          activeRole === 'admin' ? (
            <AdminDashboard
              admin={admin}
              complaints={complaints}
              onOpenManageModal={(complaint) => setManagingComplaint(complaint)}
              onUpdateComplaint={handleAdminUpdateComplaint}
              onBroadcastNotice={handleBroadcastNotice}
              onSignOut={handleSignOut}
            />
          ) : (
            <AccessDeniedGuard
              requiredRole="admin"
              currentRole={activeRole}
              userName={activeRole === 'student' ? student.name : 'Unauthenticated'}
              userIdentifier={activeRole === 'student' ? student.rollNo : 'Guest'}
              onReturnToAuthorized={() => {
                if (activeRole === 'student') {
                  setAppView('student-app');
                } else {
                  setAppView('portal-gate');
                }
              }}
              onSignOut={handleSignOut}
            />
          )
        )}

        {/* 4. Student App Screen - STRICTLY ACCESSED ONLY BY STUDENT */}
        {appView === 'student-app' && (
          activeRole === 'student' ? (
            <div
              className={`w-full flex-1 flex flex-col ${
                isPhoneFrame
                  ? 'py-6 px-3 flex items-center justify-center bg-slate-900/60 dark:bg-black/60'
                  : 'bg-[var(--bg-page)]'
              }`}
            >
              <div
                className={`w-full flex-1 flex flex-col bg-[var(--bg-page)] transition-all duration-300 ${
                  isPhoneFrame
                    ? 'max-w-[420px] rounded-[44px] shadow-2xl ring-1 ring-white/10 border-[10px] border-[#061343] dark:border-[#0f172a] overflow-hidden min-h-[820px] relative'
                    : 'min-h-screen'
                }`}
              >
                {/* Mobile Frame Speaker & Camera Island */}
                {isPhoneFrame && (
                  <div className="w-full bg-[#061343] dark:bg-[#0f172a] h-4 flex items-center justify-center shrink-0">
                    <div className="w-20 h-3 bg-black/80 rounded-full flex items-center justify-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#1e293b]"></div>
                      <div className="w-8 h-1 rounded-full bg-white/20"></div>
                    </div>
                  </div>
                )}

                {/* Header */}
                <Header
                  title={
                    selectedComplaint
                      ? selectedComplaint.id
                      : activeTab === 'dashboard'
                      ? 'Campus Facilities'
                      : activeTab === 'report'
                      ? 'File Complaint'
                      : activeTab === 'my-issues'
                      ? 'My Issues'
                      : activeTab === 'campus-map'
                      ? 'Campus Map'
                      : 'Alerts & Notices'
                  }
                  subtitle={
                    selectedComplaint
                      ? selectedComplaint.category
                      : activeTab === 'campus-map'
                      ? 'Navigation'
                      : activeTab === 'dashboard'
                      ? 'Facility Ops'
                      : activeTab === 'report'
                      ? 'New Ticket'
                      : activeTab === 'my-issues'
                      ? 'Ticket History'
                      : 'Announcements'
                  }
                  showBack={!!selectedComplaint}
                  onBack={() => setSelectedComplaint(null)}
                  student={student}
                  unreadCount={unreadAlertsCount}
                  onSignOut={handleSignOut}
                  onNotificationClick={() => {
                    setSelectedComplaint(null);
                    setActiveTab('alerts');
                  }}
                  onProfileClick={() => {
                    setSelectedComplaint(null);
                    showToast(`Student Session: ${student.name} • Roll: ${student.rollNo}`);
                  }}
                />

              {/* Sub-Views */}
              <main className="flex-1 flex flex-col">
                {selectedComplaint ? (
                  <IssueDetails
                    complaint={selectedComplaint}
                    onBack={() => setSelectedComplaint(null)}
                    onCancelTicket={handleCancelTicket}
                    onInspectImage={(url, caption) => setInspectImage({ url, caption })}
                    onRateComplaint={handleRateComplaint}
                  />
                ) : activeTab === 'dashboard' ? (
                  <StudentDashboard
                    student={student}
                    complaints={complaints}
                    notifications={notifications}
                    onOpenComplaint={(c) => setSelectedComplaint(c)}
                    onFileComplaint={(category) => {
                      setReportInitialBuilding(undefined);
                      if (category) setReportInitialCategory(category);
                      setActiveTab('report');
                    }}
                    onViewAllIssues={() => setActiveTab('my-issues')}
                    onOpenCampusMap={() => setActiveTab('campus-map')}
                  />
                ) : activeTab === 'report' ? (
                  <ReportForm
                    student={student}
                    initialCategory={reportInitialCategory}
                    initialBuilding={reportInitialBuilding}
                    existingComplaints={complaints}
                    onSubmitComplaint={handleFileComplaintSubmit}
                    onCancel={() => setActiveTab('dashboard')}
                    onSelectExisting={(existing) => setSelectedComplaint(existing)}
                  />
                ) : activeTab === 'my-issues' ? (
                  <MyIssues
                    complaints={complaints}
                    onOpenComplaint={(c) => setSelectedComplaint(c)}
                    onFileNew={() => {
                      setReportInitialBuilding(undefined);
                      setReportInitialCategory('Electrical');
                      setActiveTab('report');
                    }}
                  />
                ) : activeTab === 'campus-map' ? (
                  <CampusFacilityMap
                    complaints={complaints}
                    onSelectComplaint={(c) => setSelectedComplaint(c)}
                    onFileIssueForBuilding={(buildingName) => {
                      setReportInitialBuilding(buildingName);
                      setReportInitialCategory('Electrical');
                      setActiveTab('report');
                    }}
                  />
                ) : (
                  <AlertsScreen
                    notifications={notifications}
                    onNotificationClick={(notif) => {
                      // Mark read
                      setNotifications((prev) =>
                        prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
                      );
                      markNotificationReadInFirestore(notif.id).catch(() => {});
                      if (notif.complaintId) {
                        const target = complaints.find((c) => c.id === notif.complaintId);
                        if (target) {
                          setSelectedComplaint(target);
                        }
                      }
                    }}
                    onMarkAllRead={handleMarkAllRead}
                    onClearAll={handleClearAllNotifications}
                  />
                )}
              </main>

              {/* Bottom Navigation */}
              {!selectedComplaint && (
                <BottomNav
                  activeTab={activeTab}
                  onTabChange={(tab) => {
                    setSelectedComplaint(null);
                    setActiveTab(tab);
                  }}
                  unreadAlertsCount={unreadAlertsCount}
                />
              )}

              {/* In-Frame Floating Ask Gemini Launcher for Mobile Frame */}
              {isPhoneFrame && (
                <button
                  onClick={() => setIsChatOpen(true)}
                  className="absolute bottom-20 right-3.5 z-40 h-11 px-3.5 rounded-full bg-gradient-to-r from-[#061343] via-[#0051d5] to-[#4338ca] text-white font-inter font-bold text-xs shadow-2xl hover:scale-105 active:scale-95 flex items-center gap-1.5 border border-white/20 transition-all cursor-pointer group"
                  aria-label="Ask Gemini AI Assistant"
                  title="Ask Gemini AI Assistant with Search, Maps & Voice"
                >
                  <span className="material-symbols-outlined text-[19px] text-[#6ffbbe] group-hover:rotate-12 transition-transform">
                    auto_awesome
                  </span>
                  <span className="font-jakarta tracking-tight">Ask Gemini</span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-white/20 text-[9px] uppercase tracking-wider font-extrabold text-[#b9c4fc]">
                    AI
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <AccessDeniedGuard
            requiredRole="student"
            currentRole={activeRole}
            userName={activeRole === 'admin' ? admin.name : 'Unauthenticated'}
            userIdentifier={activeRole === 'admin' ? admin.staffId : 'Guest'}
            onReturnToAuthorized={() => {
              if (activeRole === 'admin') {
                setAppView('admin-app');
              } else {
                setAppView('portal-gate');
              }
            }}
            onSignOut={handleSignOut}
          />
        ))}
      </div>

      {/* Floating Gemini AI Launcher Button (rendered when not inside phone frame container) */}
      {(!isPhoneFrame || appView !== 'student-app') && (
        <button
          onClick={() => setIsChatOpen(true)}
          className={`${
            appView === 'student-app'
              ? 'bottom-20 right-4 sm:right-6'
              : 'bottom-6 right-4 sm:right-6'
          } fixed z-40 h-11 sm:h-12 px-3.5 sm:px-4 rounded-full bg-gradient-to-r from-[#061343] via-[#0051d5] to-[#4338ca] text-white font-inter font-bold text-xs shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 flex items-center gap-2 border border-white/20 transition-all cursor-pointer group`}
          aria-label="Ask Gemini AI Assistant"
          title="Open Gemini AI Assistant with Search, Maps & Voice"
        >
          <span className="material-symbols-outlined text-[20px] text-[#6ffbbe] group-hover:rotate-12 transition-transform">
            auto_awesome
          </span>
          <span className="font-jakarta tracking-tight">Ask Gemini</span>
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-white/20 text-[9px] uppercase tracking-wider font-extrabold text-[#b9c4fc]">
            AI
          </span>
        </button>
      )}

      {/* Gemini Chatbot Modal */}
      <GeminiChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
      />

      {/* Ticket Generated Pass Modal */}
      {justCreatedTicket && (
        <TicketGeneratedModal
          complaint={justCreatedTicket}
          onClose={() => setJustCreatedTicket(null)}
          onTrackStatus={(c) => {
            setJustCreatedTicket(null);
            setSelectedComplaint(c);
            setActiveTab('dashboard');
          }}
        />
      )}

      {/* Admin Complaint Management Modal */}
      {managingComplaint && (
        <AdminComplaintModal
          complaint={managingComplaint}
          onClose={() => setManagingComplaint(null)}
          onUpdateComplaint={handleAdminUpdateComplaint}
          onInspectImage={(url, caption) => setInspectImage({ url, caption })}
        />
      )}

      {/* High-Resolution Image Zoom Modal */}
      {inspectImage && (
        <ImageInspectModal
          imageUrl={inspectImage.url}
          caption={inspectImage.caption}
          onClose={() => setInspectImage(null)}
        />
      )}

      {/* In-App Reset Demo Data Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 bg-[#061343]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowResetConfirm(false);
          }}
        >
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-[#e5eeff] flex flex-col gap-3">
            <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">restart_alt</span>
            </div>
            <div>
              <h4 className="font-jakarta text-[17px] font-bold text-[#061343]">
                Reset Demo Data?
              </h4>
              <p className="font-jakarta text-[13px] text-[#45464f] mt-1">
                Restore all complaints, student ratings, and alert notifications back to their initial sample state?
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 h-11 rounded-xl bg-[#e5eeff] text-[#061343] font-inter text-[12px] font-bold hover:bg-[#d3e4fe] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmResetData}
                className="flex-1 h-11 rounded-xl bg-[#0051d5] text-white font-inter text-[12px] font-bold hover:bg-[#316bf3] cursor-pointer"
              >
                Yes, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback Notification Banner */}
      {toastMessage && (
        <div className="fixed bottom-20 inset-x-4 max-w-sm mx-auto z-50 bg-[#061343] text-white px-4 py-3 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-2.5 animate-bounce-subtle">
          <span className="material-symbols-outlined text-[#6ffbbe] text-[20px]">
            check_circle
          </span>
          <span className="font-inter text-[12px] font-semibold flex-1">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-white/60 hover:text-white text-xs"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
export default App;
