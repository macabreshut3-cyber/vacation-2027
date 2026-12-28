/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppTab, Header } from './components/Header';
import { LeaveApplicationForm } from './components/LeaveApplicationForm';
import { HolidayWorkForm } from './components/HolidayWorkForm';
import { MonthlyLeaveCalendar } from './components/MonthlyLeaveCalendar';
import { TeamBalanceBoard } from './components/TeamBalanceBoard';
import { MyLeaveHistory } from './components/MyLeaveHistory';
import { AdminDashboard } from './components/AdminDashboard';
import { EmailNotificationCenter } from './components/EmailNotificationCenter';
import { LeaveTypeGuideModal } from './components/LeaveTypeGuideModal';
import { AdminAuthModal } from './components/AdminAuthModal';
import { StorageService } from './services/storage';

export default function App() {
  const [currentTab, setCurrentTab] = useState<AppTab>('CALENDAR');
  const [currentYear, setCurrentYear] = useState<number>(2027);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);
  const [showAdminAuthModal, setShowAdminAuthModal] = useState<boolean>(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const [activeEmployeeId] = useState<string>('1699');
  const [preselectedDate, setPreselectedDate] = useState<string | undefined>(undefined);
  const [preselectedWorkDate, setPreselectedWorkDate] = useState<string | undefined>(undefined);

  // Data counts (including pending holiday work + unack negative balance alerts)
  const allRequests = StorageService.getRequests().filter((r) => r.year === currentYear);
  const allHolidayWorks = StorageService.getHolidayWorks().filter((w) => w.year === currentYear);
  const pendingCount =
    allRequests.filter((r) => r.status === 'PENDING').length +
    allHolidayWorks.filter((w) => w.status === 'PENDING').length;
  const unackAlertCount = StorageService.getUnacknowledgedLeaderAlerts().length;
  const emails = StorageService.getEmailLogs();

  const handleRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleRequestAdminAccess = () => {
    setShowAdminAuthModal(true);
  };

  const handleAdminAuthSuccess = () => {
    setIsAdminAuthenticated(true);
    setShowAdminAuthModal(false);
    setCurrentTab('ADMIN');
  };

  const handleTabChange = (targetTab: AppTab) => {
    if (targetTab === 'ADMIN') {
      handleRequestAdminAccess();
      return;
    }

    if (currentTab === 'ADMIN') {
      setIsAdminAuthenticated(false);
    }
    setCurrentTab(targetTab);
  };

  const handleExitAdmin = () => {
    setIsAdminAuthenticated(false);
    setCurrentTab('CALENDAR');
  };

  const handleOpenApplyWithDate = (dateString?: string) => {
    if (dateString) {
      setPreselectedDate(dateString);
    }
    setCurrentTab('APPLY');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenWorkWithDate = (dateString?: string) => {
    setPreselectedWorkDate(dateString);
    setCurrentTab('HOLIDAY_WORK');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetData = () => {
    if (window.confirm('기본 초기 상태로 리셋하시겠습니까?')) {
      StorageService.resetToDefault();
      handleRefresh();
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-slate-800 antialiased selection:bg-blue-600 selection:text-white">
      <Header
        currentTab={currentTab}
        onChangeTab={handleTabChange}
        onOpenGuide={() => setShowGuideModal(true)}
        onResetData={handleResetData}
        currentYear={currentYear}
        onChangeYear={(year) => setCurrentYear(year)}
        emailCount={emails.length}
        pendingCount={pendingCount}
        unackAlertCount={unackAlertCount}
        isAdminAuthenticated={isAdminAuthenticated}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* MAIN: 당월+익월 캘린더 + 팀원별 대휴 누적/소진 현황판 */}
        {currentTab === 'CALENDAR' && (
          <div className="space-y-8">
            <MonthlyLeaveCalendar
              key={`calendar-main-${refreshTrigger}`}
              currentYear={currentYear}
              onRequestLeaveClick={handleOpenApplyWithDate}
              onRegisterWorkClick={handleOpenWorkWithDate}
            />
            <TeamBalanceBoard
              key={`balance-board-${refreshTrigger}`}
              currentYear={currentYear}
              onOpenHolidayWork={() => handleOpenWorkWithDate()}
              onOpenApply={() => handleOpenApplyWithDate()}
            />
          </div>
        )}

        {/* HOLIDAY / WEEKEND WORK REGISTRATION */}
        {currentTab === 'HOLIDAY_WORK' && (
          <HolidayWorkForm
            key={`holiday-work-${refreshTrigger}-${preselectedWorkDate || 'default'}`}
            currentYear={currentYear}
            preselectedEmployeeId={activeEmployeeId}
            initialDate={preselectedWorkDate}
            onSubmitted={handleRefresh}
            onOpenMyLeaves={() => setCurrentTab('MY_LEAVES')}
            onOpenCalendar={() => setCurrentTab('CALENDAR')}
          />
        )}

        {/* LEAVE APPLICATION */}
        {currentTab === 'APPLY' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-xs font-semibold text-slate-600">
                팀원들의 당월/익월 휴무 일정과 대휴 누적 현황을 먼저 확인하시겠습니까?
              </span>
              <button
                type="button"
                onClick={() => setCurrentTab('CALENDAR')}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition"
              >
                <span>← 메인 달력·현황으로 이동</span>
              </button>
            </div>

            <LeaveApplicationForm
              key={`apply-${refreshTrigger}`}
              currentYear={currentYear}
              preselectedEmployeeId={activeEmployeeId}
              initialDate={preselectedDate}
              onOpenGuide={() => setShowGuideModal(true)}
              onOpenAdmin={handleRequestAdminAccess}
              onOpenCalendar={() => setCurrentTab('CALENDAR')}
              onSubmitted={handleRefresh}
            />
          </div>
        )}

        {/* MY LEAVES & PRE-APPROVAL EDIT */}
        {currentTab === 'MY_LEAVES' && (
          <MyLeaveHistory
            key={`history-${refreshTrigger}`}
            currentYear={currentYear}
            initialEmployeeId={activeEmployeeId}
            onDataChanged={handleRefresh}
          />
        )}

        {/* ADMIN DASHBOARD */}
        {currentTab === 'ADMIN' && (
          <AdminDashboard
            key={`admin-${refreshTrigger}`}
            currentYear={currentYear}
            onExitAdmin={handleExitAdmin}
            onLogoutAdmin={handleExitAdmin}
            onRequestChanged={handleRefresh}
          />
        )}

        {/* WEB NOTIFICATION CENTER */}
        {currentTab === 'EMAILS' && (
          <EmailNotificationCenter
            key={`emails-${refreshTrigger}`}
            emails={emails}
            onClearAll={() => {
              if (window.confirm('등록된 모든 사내 웹 알림 기록을 삭제하시겠습니까?')) {
                StorageService.clearEmailLogs();
                handleRefresh();
              }
            }}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <span className="font-bold text-slate-700">KSDB IT 시스템팀</span>
            <span className="text-slate-300">|</span>
            <span>대체 휴무 관리 시스템</span>
            <span className="text-slate-300">|</span>
            <span>휴일·토·일요일 근무 자동 적립(일반 1일+소진 0.5일) 및 누적·차감 관리</span>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <button
              type="button"
              onClick={() => setCurrentTab('CALENDAR')}
              className="hover:text-slate-700 hover:underline transition"
            >
              메인 달력·현황
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="hover:text-slate-700 hover:underline transition"
            >
              대체휴무 규정 안내
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={handleRequestAdminAccess}
              className="hover:text-slate-700 hover:underline transition"
            >
              관리자 모드 (PW 필요)
            </button>
          </div>
        </div>
      </footer>

      <LeaveTypeGuideModal isOpen={showGuideModal} onClose={() => setShowGuideModal(false)} />

      <AdminAuthModal
        isOpen={showAdminAuthModal}
        onClose={() => setShowAdminAuthModal(false)}
        onSuccess={handleAdminAuthSuccess}
      />
    </div>
  );
}
