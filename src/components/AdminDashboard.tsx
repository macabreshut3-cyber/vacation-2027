/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Filter,
  Lock,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { Employee, HolidayWorkRecord, LeaderAlert, LeaveRequest } from '../types/leave';
import { TEAM_LEADER } from '../data/team';
import { StorageService } from '../services/storage';
import {
  formatHoursAndDays,
  formatHoursAsDays,
  getRequestHourBreakdown,
} from '../utils/leaveHelpers';
import {
  generateApprovalEmailToEmployee,
  generateCancellationEmailToEmployee,
  generateHolidayWorkApprovalEmailToEmployee,
} from '../utils/emailTemplate';
import { EmailPreviewModal } from './EmailPreviewModal';
import { LeaderDeficitPopup } from './LeaderDeficitPopup';

interface Props {
  currentYear: number;
  onExitAdmin: () => void;
  onRequestChanged: () => void;
  onLogoutAdmin?: () => void;
}

export const AdminDashboard: React.FC<Props> = ({
  currentYear,
  onExitAdmin,
  onRequestChanged,
  onLogoutAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<'PENDING' | 'TEAM_SUMMARY' | 'ALL_REQUESTS'>('PENDING');
  const [allSubTab, setAllSubTab] = useState<'USAGE' | 'HOLIDAY_WORK'>('USAGE');

  // Filter states
  const [filterEmployeeId, setFilterEmployeeId] = useState<string>('ALL');
  const [filterLeaveType, setFilterLeaveType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Leader negative-balance alerts popup state
  const [unackAlerts, setUnackAlerts] = useState<LeaderAlert[]>(() =>
    StorageService.getUnacknowledgedLeaderAlerts()
  );
  const [showLeaderAlertPopup, setShowLeaderAlertPopup] = useState<boolean>(
    () => StorageService.getUnacknowledgedLeaderAlerts().length > 0
  );

  // Sync unacknowledged alerts on mount
  useEffect(() => {
    const latest = StorageService.getUnacknowledgedLeaderAlerts();
    setUnackAlerts(latest);
    if (latest.length > 0) {
      setShowLeaderAlertPopup(true);
    }
  }, []);

  // Review modal state (LeaveRequest)
  const [reviewingReq, setReviewingReq] = useState<LeaveRequest | null>(null);
  const [reviewAction, setReviewAction] = useState<'APPROVE' | 'REJECT'>('APPROVE');
  const [reviewComment, setReviewComment] = useState<string>('');

  // Review modal state (HolidayWorkRecord)
  const [reviewingHW, setReviewingHW] = useState<HolidayWorkRecord | null>(null);
  const [reviewHWAction, setReviewHWAction] = useState<'APPROVE' | 'REJECT'>('APPROVE');
  const [reviewHWComment, setReviewHWComment] = useState<string>('');

  // Cancellation modal state (LeaveRequest)
  const [cancelingReq, setCancelingReq] = useState<LeaveRequest | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('업무 일정 조정으로 인한 사용 취소');

  // Notification dispatched modal
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [dispatchedEmail, setDispatchedEmail] = useState<any>(null);

  // Add Member Modal State
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberId, setNewMemberId] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'팀원' | '팀장'>('팀원');
  const [addMemberError, setAddMemberError] = useState('');

  // Full Reset Confirmation modal state
  const [showResetConfirmModal, setShowResetConfirmModal] = useState<boolean>(false);

  // Load dynamic data from StorageService
  const employees = StorageService.getEmployees();
  const requests = StorageService.getRequests().filter((r) => r.year === currentYear);
  const holidayWorks = StorageService.getHolidayWorks().filter((w) => w.year === currentYear);
  const summaries = StorageService.getTeamSummaries(currentYear);
  const summaryMap = new Map(summaries.map((s) => [s.employeeId, s]));

  const pendingRequests = requests.filter((r) => r.status === 'PENDING');
  const pendingHolidayWorks = holidayWorks.filter((w) => w.status === 'PENDING');
  const totalPendingCount = pendingRequests.length + pendingHolidayWorks.length;

  // Aggregated team totals
  const totals = summaries.reduce(
    (acc, s) => ({
      generalGranted: acc.generalGranted + s.generalGrantedHours,
      generalUsed: acc.generalUsed + s.generalUsedHours,
      generalRemaining: acc.generalRemaining + s.generalRemainingHours,
      exhaustGranted: acc.exhaustGranted + s.exhaustGrantedHours,
      exhaustUsed: acc.exhaustUsed + s.exhaustUsedHours,
      exhaustRemaining: acc.exhaustRemaining + s.exhaustRemainingHours,
      negativeCount: acc.negativeCount + (s.hasNegativeBalance ? 1 : 0),
    }),
    {
      generalGranted: 0,
      generalUsed: 0,
      generalRemaining: 0,
      exhaustGranted: 0,
      exhaustUsed: 0,
      exhaustRemaining: 0,
      negativeCount: 0,
    }
  );

  // Alert acknowledgements
  const handleAcknowledgeOneAlert = (alertId: string) => {
    StorageService.acknowledgeLeaderAlert(alertId);
    const remaining = StorageService.getUnacknowledgedLeaderAlerts();
    setUnackAlerts(remaining);
    if (remaining.length === 0) {
      setShowLeaderAlertPopup(false);
    }
    onRequestChanged();
  };

  const handleAcknowledgeAllAlerts = () => {
    StorageService.acknowledgeAllLeaderAlerts();
    setUnackAlerts([]);
    setShowLeaderAlertPopup(false);
    onRequestChanged();
  };

  // --- Leave Request Review ---
  const handleOpenReviewModal = (req: LeaveRequest, action: 'APPROVE' | 'REJECT') => {
    setReviewingReq(req);
    setReviewAction(action);
    setReviewComment(
      action === 'APPROVE' ? '대체 휴무 신청 승인합니다.' : '일정 조율 필요로 반려합니다.'
    );
  };

  const executeReview = (targetReq: LeaveRequest, isApproved: boolean, comment?: string) => {
    const updated = StorageService.updateRequestStatus(
      targetReq.id,
      isApproved ? 'APPROVED' : 'REJECTED',
      `${TEAM_LEADER.name} 팀장`,
      comment
    );

    if (updated) {
      const emailPayload = generateApprovalEmailToEmployee(updated, isApproved, comment);
      StorageService.addEmailLog({
        id: `WEB-APPR-${Date.now()}`,
        timestamp: new Date().toISOString(),
        trigger: isApproved ? 'APPROVED' : 'REJECTED',
        from: emailPayload.from,
        to: emailPayload.to,
        recipientName: emailPayload.recipientName,
        subject: emailPayload.subject,
        bodyText: emailPayload.bodyText,
        bodyHtml: emailPayload.bodyHtml,
        requestId: updated.id,
      });

      setDispatchedEmail(emailPayload);
      setShowEmailModal(true);
      setReviewingReq(null);
      setReviewComment('');
      onRequestChanged();
    }
  };

  // --- Holiday Work Review ---
  const handleOpenHWReviewModal = (rec: HolidayWorkRecord, action: 'APPROVE' | 'REJECT') => {
    setReviewingHW(rec);
    setReviewHWAction(action);
    setReviewHWComment(
      action === 'APPROVE'
        ? '휴일/토요일 근무 적립 승인합니다.'
        : '근무 내역 확인 필요로 반려합니다.'
    );
  };

  const executeHWReview = (rec: HolidayWorkRecord, isApproved: boolean, comment?: string) => {
    const updated = StorageService.updateHolidayWorkStatus(
      rec.id,
      isApproved ? 'APPROVED' : 'REJECTED',
      `${TEAM_LEADER.name} 팀장`,
      comment
    );

    if (updated) {
      const payload = generateHolidayWorkApprovalEmailToEmployee(updated, isApproved, comment);
      StorageService.addEmailLog({
        id: `WEB-HW-APPR-${Date.now()}`,
        timestamp: new Date().toISOString(),
        trigger: isApproved ? 'HOLIDAY_WORK_APPROVED' : 'HOLIDAY_WORK_REJECTED',
        from: payload.from,
        to: payload.to,
        recipientName: payload.recipientName,
        subject: payload.subject,
        bodyText: payload.bodyText,
        bodyHtml: payload.bodyHtml,
        requestId: updated.id,
      });

      setDispatchedEmail(payload);
      setShowEmailModal(true);
      setReviewingHW(null);
      setReviewHWComment('');
      onRequestChanged();
    }
  };

  // --- Cancellation ---
  const executeCancelRequest = (targetReq: LeaveRequest, reason: string) => {
    const updated = StorageService.cancelRequest(
      targetReq.id,
      `${TEAM_LEADER.name} 팀장`,
      reason
    );

    if (updated) {
      const emailPayload = generateCancellationEmailToEmployee(updated, reason);
      StorageService.addEmailLog({
        id: `WEB-CANCEL-${Date.now()}`,
        timestamp: new Date().toISOString(),
        trigger: 'CANCELLED',
        from: emailPayload.from,
        to: emailPayload.to,
        recipientName: emailPayload.recipientName,
        subject: emailPayload.subject,
        bodyText: emailPayload.bodyText,
        bodyHtml: emailPayload.bodyHtml,
        requestId: updated.id,
      });

      setDispatchedEmail(emailPayload);
      setShowEmailModal(true);
      setCancelingReq(null);
      setCancelReason('업무 일정 조정으로 인한 사용 취소');
      onRequestChanged();
    }
  };

  const handleCancelHolidayWork = (rec: HolidayWorkRecord) => {
    if (
      window.confirm(
        `${rec.employeeName}님의 ${rec.workDate} 휴일/토요일 근무 적립(일반 +${rec.generalEarnedHours}h / 소진 +${rec.exhaustEarnedHours}h)을 취소(원복)하시겠습니까?`
      )
    ) {
      StorageService.cancelHolidayWork(rec.id, `${TEAM_LEADER.name} 팀장`, '관리자에 의한 적립 취소');
      onRequestChanged();
    }
  };

  // --- Full Reset ---
  const handleExecuteFullReset = () => {
    StorageService.resetAllUsageToZero();
    setUnackAlerts([]);
    setShowResetConfirmModal(false);
    onRequestChanged();
  };

  // --- Add / Delete Member ---
  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    setAddMemberError('');

    if (!newMemberName.trim() || !newMemberId.trim() || !newMemberEmail.trim()) {
      setAddMemberError('이름, 사번, 이메일을 모두 입력해 주세요.');
      return;
    }

    const success = StorageService.addEmployee({
      name: newMemberName.trim(),
      id: newMemberId.trim(),
      email: newMemberEmail.trim(),
      role: newMemberRole,
      isTeamLeader: newMemberRole === '팀장',
    });

    if (!success) {
      setAddMemberError(`사번 [${newMemberId}]은(는) 이미 등록되어 있습니다.`);
      return;
    }

    setNewMemberName('');
    setNewMemberId('');
    setNewMemberEmail('');
    setNewMemberRole('팀원');
    setShowAddMemberModal(false);
    onRequestChanged();
  };

  const handleDeleteMember = (member: Employee) => {
    if (member.isTeamLeader) return;
    if (
      window.confirm(`[${member.name} (${member.role} / 사번: ${member.id})] 팀원을 삭제하시겠습니까?`)
    ) {
      StorageService.deleteEmployee(member.id);
      onRequestChanged();
    }
  };

  // --- CSV Export (Summary + Usage + Holiday Works) ---
  const handleExportCSV = () => {
    const headers = [
      '구분',
      'ID',
      '담당자',
      '사번',
      '직책',
      '일자',
      '상세유형',
      '일반대휴(h)',
      '소진대휴(h)',
      '상태',
      '마이너스여부',
      '사유/내용',
      '팀장의견',
    ];

    const leaveRows = requests.map((r) => {
      const { exhaustHours, generalHours } = getRequestHourBreakdown(r);
      return [
        '대휴사용',
        r.id,
        r.employeeName,
        r.employeeId,
        r.employeeRole,
        r.date,
        r.leaveType === 'COMBINED' ? '복합' : r.leaveType === 'EXHAUST' ? '소진' : '일반',
        `-${generalHours}`,
        `-${exhaustHours}`,
        r.status === 'APPROVED'
          ? '승인'
          : r.status === 'PENDING'
          ? '대기'
          : r.status === 'CANCELLED'
          ? '취소'
          : '반려',
        r.isNegativeBalance ? 'Y' : 'N',
        `"${(r.reason || '').replace(/"/g, '""')}"`,
        `"${(r.reviewComment || '').replace(/"/g, '""')}"`,
      ];
    });

    const hwRows = holidayWorks.map((w) => [
      '휴일근무적립',
      w.id,
      w.employeeName,
      w.employeeId,
      w.employeeRole,
      w.workDate,
      w.holidayName || '토요일',
      `+${w.generalEarnedHours}`,
      `+${w.exhaustEarnedHours}`,
      w.status === 'APPROVED'
        ? '승인'
        : w.status === 'PENDING'
        ? '대기'
        : w.status === 'CANCELLED'
        ? '취소'
        : '반려',
      'N',
      `"${(w.reason || '').replace(/"/g, '""')}"`,
      `"${(w.reviewComment || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...hwRows.map((row) => row.join(',')), ...leaveRows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `KSDB_대체휴무_누적및사용내역_${currentYear}년.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered lists
  const filteredRequests = requests.filter((r) => {
    if (filterEmployeeId !== 'ALL' && r.employeeId !== filterEmployeeId) return false;
    if (filterLeaveType !== 'ALL' && r.leaveType !== filterLeaveType) return false;
    if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      if (
        !r.employeeName.toLowerCase().includes(q) &&
        !r.employeeId.includes(q) &&
        !(r.reason && r.reason.toLowerCase().includes(q)) &&
        !r.date.includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const filteredHolidayWorks = holidayWorks.filter((w) => {
    if (filterEmployeeId !== 'ALL' && w.employeeId !== filterEmployeeId) return false;
    if (filterStatus !== 'ALL' && w.status !== filterStatus) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      if (
        !w.employeeName.toLowerCase().includes(q) &&
        !w.employeeId.includes(q) &&
        !(w.reason && w.reason.toLowerCase().includes(q)) &&
        !w.workDate.includes(q) &&
        !(w.holidayName && w.holidayName.toLowerCase().includes(q))
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Unacknowledged Negative Balance Alert Banner */}
      {unackAlerts.length > 0 && (
        <div className="bg-rose-600 text-white rounded-2xl px-5 py-3.5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-200 shrink-0 animate-pulse" />
            <div className="text-xs sm:text-sm font-bold">
              미확인 마이너스(잔여 부족) 발생 알림이 <strong>{unackAlerts.length}건</strong> 있습니다.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowLeaderAlertPopup(true)}
            className="px-4 py-1.5 bg-white text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-black transition shrink-0"
          >
            팝업으로 확인하기
          </button>
        </div>
      )}

      {/* Top Admin Header Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white rounded-2xl p-6 shadow-md border border-indigo-900/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center border border-indigo-400/30">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/30 text-indigo-200 border border-indigo-400/40 text-xs font-bold">
                관리자 모드 (팀장 전용)
              </span>
              <span className="text-xs text-slate-400">{currentYear}년도 (01.01 ~ 12.31)</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight mt-1">
              대체 휴무 통합 관리 대시보드
            </h1>
            <p className="text-xs text-indigo-200 mt-0.5">
              휴일/토요일 근무 적립 승인, 대체 휴무 사용 승인, 마이너스 경고 확인 및 팀원 관리
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setShowAddMemberModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>신규 팀원 추가</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV 다운로드</span>
          </button>

          <button
            type="button"
            onClick={() => setShowResetConfirmModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-bold shadow-xs border border-rose-500/50 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>전체 0으로 리셋</span>
          </button>

          {onLogoutAdmin && (
            <button
              type="button"
              onClick={onLogoutAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>인증 해제</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition shadow-xs"
          >
            <span>메인으로</span>
          </button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setActiveTab('PENDING')}
          className={`cursor-pointer rounded-2xl p-4 border transition ${
            activeTab === 'PENDING'
              ? 'bg-amber-500/10 border-amber-400 ring-2 ring-amber-200'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">결재 대기 합계</span>
            <div
              className={`p-2 rounded-xl ${
                totalPendingCount > 0 ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900">{totalPendingCount}</span>
            <span className="text-xs font-semibold text-slate-500">건</span>
          </div>
          <p className="text-[11px] text-amber-700 font-medium mt-1">
            휴무 사용 {pendingRequests.length}건 · 휴일 근무 {pendingHolidayWorks.length}건
          </p>
        </div>

        <div
          onClick={() => setActiveTab('TEAM_SUMMARY')}
          className="cursor-pointer rounded-2xl p-4 bg-white border border-slate-200 hover:border-slate-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-900">일반 대휴 팀 총 잔여</span>
            <div className="p-2 rounded-xl bg-indigo-100 text-indigo-700">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-black ${
                totals.generalRemaining < 0 ? 'text-rose-600' : 'text-indigo-950'
              }`}
            >
              {totals.generalRemaining}h
            </span>
            <span className="text-xs font-semibold text-slate-500">
              ({formatHoursAsDays(totals.generalRemaining)})
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            적립 {totals.generalGranted}h / 사용 {totals.generalUsed}h
          </p>
        </div>

        <div
          onClick={() => setActiveTab('TEAM_SUMMARY')}
          className="cursor-pointer rounded-2xl p-4 bg-white border border-slate-200 hover:border-slate-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-900">소진 대휴 팀 총 잔여</span>
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-black ${
                totals.exhaustRemaining < 0 ? 'text-rose-600' : 'text-amber-950'
              }`}
            >
              {totals.exhaustRemaining}h
            </span>
            <span className="text-xs font-semibold text-slate-500">
              ({formatHoursAsDays(totals.exhaustRemaining)})
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            적립 {totals.exhaustGranted}h / 사용 {totals.exhaustUsed}h
          </p>
        </div>

        <div
          onClick={() => {
            if (unackAlerts.length > 0) setShowLeaderAlertPopup(true);
            else setActiveTab('TEAM_SUMMARY');
          }}
          className={`cursor-pointer rounded-2xl p-4 border transition ${
            totals.negativeCount > 0 || unackAlerts.length > 0
              ? 'bg-rose-50 border-rose-300'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">마이너스 / 경고 현황</span>
            <div
              className={`p-2 rounded-xl ${
                totals.negativeCount > 0 || unackAlerts.length > 0
                  ? 'bg-rose-600 text-white'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-black ${
                totals.negativeCount > 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {totals.negativeCount}명
            </span>
            <span className="text-xs font-semibold text-slate-500">
              미확인 알림 {unackAlerts.length}건
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {unackAlerts.length > 0 ? '클릭하여 경고 팝업 확인' : '현재 확인 완료 상태'}
          </p>
        </div>
      </div>

      {/* Admin Tab Navigation */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('PENDING')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition shrink-0 ${
            activeTab === 'PENDING'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>결재 대기 승인함</span>
          {totalPendingCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-amber-400 text-slate-950 font-black">
              {totalPendingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('TEAM_SUMMARY')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition shrink-0 ${
            activeTab === 'TEAM_SUMMARY'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>팀원 누적 현황 및 인원 관리 ({employees.length}명)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ALL_REQUESTS')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition shrink-0 ${
            activeTab === 'ALL_REQUESTS'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Filter className="w-4 h-4" />
          <span>전체 내역 관리</span>
        </button>
      </div>

      {/* TAB 1: PENDING APPROVALS (BOTH USAGE + HOLIDAY WORK) */}
      {activeTab === 'PENDING' && (
        <div className="space-y-6">
          {/* 1A: Pending Holiday / Saturday Work Records */}
          <div className="space-y-3">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CalendarPlus className="w-5 h-5 text-emerald-700" />
                <div>
                  <h3 className="text-sm font-bold text-emerald-950">
                    휴일/토요일 근무 적립 승인 대기 ({pendingHolidayWorks.length}건)
                  </h3>
                  <p className="text-xs text-emerald-800">
                    승인 시 일반 대휴 +8시간(1일) 및 소진 대휴 +4시간(0.5일)이 자동 적립됩니다.
                  </p>
                </div>
              </div>
            </div>

            {pendingHolidayWorks.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 text-xs text-slate-400">
                대기 중인 휴일/토요일 근무 적립 요청이 없습니다.
              </div>
            ) : (
              <div className="grid gap-3">
                {pendingHolidayWorks.map((rec) => {
                  const dayLabel =
                    rec.dayType === 'HOLIDAY_SATURDAY'
                      ? `${rec.holidayName || '법정공휴일'} · 토요일`
                      : rec.dayType === 'HOLIDAY'
                      ? `${rec.holidayName || '법정공휴일'}`
                      : '토요일 근무';
                  return (
                    <div
                      key={rec.id}
                      className="bg-white rounded-2xl border-2 border-emerald-200 p-5 shadow-xs space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-bold text-slate-900 text-base">
                            {rec.employeeName}
                          </span>
                          <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-semibold">
                            {rec.employeeRole} · {rec.employeeId}
                          </span>
                          <span className="text-xs bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded font-bold">
                            {rec.workDate} ({dayLabel})
                          </span>
                        </div>
                        <span className="text-xs text-slate-400">
                          등록: {new Date(rec.appliedAt).toLocaleString('ko-KR')}
                          {rec.updatedAt && ' (수정됨)'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-indigo-800 bg-indigo-100 px-2 py-1 rounded">
                            일반 대휴 +{formatHoursAndDays(rec.generalEarnedHours)}
                          </span>
                          <span className="font-bold text-amber-900 bg-amber-100 px-2 py-1 rounded">
                            소진 대휴 +{formatHoursAndDays(rec.exhaustEarnedHours)}
                          </span>
                          <span className="text-slate-600 ml-1">
                            내용: <strong>{rec.reason || '-'}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenHWReviewModal(rec, 'REJECT')}
                          className="px-4 py-2 bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          반려
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenHWReviewModal(rec, 'APPROVE')}
                          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          적립 승인 및 알림 전송
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 1B: Pending Leave Usage Requests */}
          <div className="space-y-3">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-amber-700" />
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    대체 휴무 사용 승인 대기 ({pendingRequests.length}건)
                  </h3>
                  <p className="text-xs text-amber-800">
                    승인 시 해당 담당자의 적립 대휴에서 사용 시간이 즉시 차감됩니다.
                  </p>
                </div>
              </div>
            </div>

            {pendingRequests.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 text-xs text-slate-400">
                대기 중인 대체 휴무 사용 신청이 없습니다.
              </div>
            ) : (
              <div className="grid gap-4">
                {pendingRequests.map((req) => {
                  const s =
                    summaryMap.get(req.employeeId) ||
                    StorageService.getEmployeeSummary(req.employeeId, currentYear);
                  const { exhaustHours, generalHours } = getRequestHourBreakdown(req);

                  return (
                    <div
                      key={req.id}
                      className={`bg-white rounded-2xl border-2 p-5 shadow-sm space-y-4 ${
                        req.isNegativeBalance ? 'border-rose-300' : 'border-amber-200/80'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm">
                            {req.employeeName.slice(0, 1)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-bold text-slate-900 text-base">
                                {req.employeeName}
                              </h4>
                              <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold border border-blue-200">
                                {req.employeeRole}
                              </span>
                              <span className="text-xs text-slate-500 font-mono">
                                사번 {req.employeeId}
                              </span>
                              {req.isNegativeBalance && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-bold">
                                  <AlertTriangle className="w-3 h-3" />
                                  마이너스 사전협의 건
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-slate-500">{req.employeeEmail}</span>
                          </div>
                        </div>

                        <div className="text-xs text-slate-400">
                          신청: {new Date(req.appliedAt).toLocaleString('ko-KR')}
                          {req.updatedAt && ' (수정됨)'}
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 rounded-xl p-3.5 border border-slate-200 text-xs">
                        <div className="space-y-1">
                          <span className="text-slate-500 block">신청 구분 및 현재 잔여</span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-bold ${
                                req.leaveType === 'EXHAUST'
                                  ? 'bg-amber-100 text-amber-900'
                                  : req.leaveType === 'COMBINED'
                                  ? 'bg-purple-100 text-purple-900'
                                  : 'bg-indigo-100 text-indigo-900'
                              }`}
                            >
                              {req.leaveType === 'EXHAUST'
                                ? `소진 ${exhaustHours}h`
                                : req.leaveType === 'COMBINED'
                                ? `복합 (소진 ${exhaustHours}h + 일반 ${generalHours}h)`
                                : `일반 ${generalHours}h`}
                            </span>
                            <span className="text-[11px] text-slate-600">
                              현재 잔여: 일반{' '}
                              <strong
                                className={
                                  s.generalRemainingHours < 0 ? 'text-rose-600' : 'text-indigo-800'
                                }
                              >
                                {s.generalRemainingHours}h
                              </strong>{' '}
                              / 소진{' '}
                              <strong
                                className={
                                  s.exhaustRemainingHours < 0 ? 'text-rose-600' : 'text-amber-800'
                                }
                              >
                                {s.exhaustRemainingHours}h
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div>
                          <span className="text-slate-500 block">사용 일자 및 시간</span>
                          <strong className="text-slate-900 text-sm block mt-0.5">
                            {req.date} · <span className="text-blue-700">{req.hours}시간</span>
                            {req.startTime && (
                              <span className="text-xs text-slate-500 font-normal ml-1">
                                ({req.startTime} ~ {req.endTime})
                              </span>
                            )}
                          </strong>
                          {req.reason && (
                            <span className="text-[11px] text-slate-600 block mt-0.5">
                              사유: {req.reason}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleOpenReviewModal(req, 'REJECT')}
                          className="px-4 py-2 bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          반려 처리
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenReviewModal(req, 'APPROVE')}
                          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          승인 및 웹 알림 전송
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TEAM SUMMARY */}
      {activeTab === 'TEAM_SUMMARY' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                팀원별 대체휴무 누적 / 소진 / 잔여 현황 ({employees.length}명)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                적립(승인된 휴일/토요일 근무) - 사용(승인된 대체휴무) = 잔여(마이너스 허용)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddMemberModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                팀원 추가
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                CSV 내보내기
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                    <th className="py-3 px-4">담당자 정보</th>
                    <th className="py-3 px-4 text-center bg-indigo-50/70 border-l border-indigo-200/50">
                      일반 대휴 (적립 / 사용 / 잔여)
                    </th>
                    <th className="py-3 px-4 text-center bg-amber-50/70 border-l border-amber-200/50">
                      소진 대휴 (적립 / 사용 / 잔여)
                    </th>
                    <th className="py-3 px-4 text-center bg-blue-50/70 border-l border-blue-200/50">
                      총 잔여 (시간 / 일)
                    </th>
                    <th className="py-3 px-4 text-center border-l border-slate-200">관리</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((member) => {
                    const s =
                      summaryMap.get(member.id) ||
                      StorageService.getEmployeeSummary(member.id, currentYear);

                    return (
                      <tr
                        key={member.id}
                        className={`hover:bg-slate-50/70 transition ${
                          s.hasNegativeBalance ? 'bg-rose-50/30' : ''
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs">
                              {member.name.slice(0, 1)}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900 text-sm">
                                  {member.name}
                                </span>
                                <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-semibold">
                                  {member.role}
                                </span>
                                <span className="text-[11px] text-slate-400 font-mono">
                                  {member.id}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-400">{member.email}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 border-l border-indigo-100 text-center whitespace-nowrap">
                          <div className="text-[11px] text-slate-500">
                            적립 {s.generalGrantedHours}h · 사용 {s.generalUsedHours}h
                          </div>
                          <div
                            className={`font-black text-sm mt-0.5 ${
                              s.generalRemainingHours < 0 ? 'text-rose-600' : 'text-indigo-900'
                            }`}
                          >
                            잔여 {formatHoursAndDays(s.generalRemainingHours)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 border-l border-amber-100 text-center whitespace-nowrap">
                          <div className="text-[11px] text-slate-500">
                            적립 {s.exhaustGrantedHours}h · 사용 {s.exhaustUsedHours}h
                          </div>
                          <div
                            className={`font-black text-sm mt-0.5 ${
                              s.exhaustRemainingHours < 0 ? 'text-rose-600' : 'text-amber-900'
                            }`}
                          >
                            잔여 {formatHoursAndDays(s.exhaustRemainingHours)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 border-l border-blue-100 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-lg font-black text-xs ${
                              s.totalRemainingHours < 0
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-blue-100 text-blue-900'
                            }`}
                          >
                            {formatHoursAndDays(s.totalRemainingHours)}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center border-l border-slate-100">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setFilterEmployeeId(member.id);
                                setActiveTab('ALL_REQUESTS');
                              }}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded text-[11px] font-semibold transition"
                            >
                              내역
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMember(member)}
                              disabled={member.isTeamLeader}
                              className={`p-1.5 rounded-lg transition ${
                                member.isTeamLeader
                                  ? 'text-slate-300 cursor-not-allowed'
                                  : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                              }`}
                              title={member.isTeamLeader ? '팀장은 삭제 불가' : '팀원 삭제'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ALL REQUESTS & HOLIDAY WORKS */}
      {activeTab === 'ALL_REQUESTS' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAllSubTab('USAGE')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    allSubTab === 'USAGE'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  대체 휴무 사용 내역 ({filteredRequests.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAllSubTab('HOLIDAY_WORK')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    allSubTab === 'HOLIDAY_WORK'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  휴일/토요일 근무 적립 내역 ({filteredHolidayWorks.length})
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFilterEmployeeId('ALL');
                    setFilterLeaveType('ALL');
                    setFilterStatus('ALL');
                    setSearchTerm('');
                  }}
                  className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg"
                >
                  필터 초기화
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <select
                value={filterEmployeeId}
                onChange={(e) => setFilterEmployeeId(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-slate-50"
              >
                <option value="ALL">전체 담당자 ({employees.length}명)</option>
                {employees.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role} / {m.id})
                  </option>
                ))}
              </select>

              {allSubTab === 'USAGE' ? (
                <select
                  value={filterLeaveType}
                  onChange={(e) => setFilterLeaveType(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-slate-50"
                >
                  <option value="ALL">전체 종류</option>
                  <option value="EXHAUST">소진 대휴</option>
                  <option value="GENERAL">일반 대휴</option>
                  <option value="COMBINED">복합 대휴</option>
                </select>
              ) : (
                <div className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-500 flex items-center">
                  근무 1회: 일반 +8h / 소진 +4h
                </div>
              )}

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-slate-50"
              >
                <option value="ALL">전체 상태</option>
                <option value="PENDING">대기</option>
                <option value="APPROVED">승인</option>
                <option value="REJECTED">반려</option>
                <option value="CANCELLED">취소됨</option>
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="담당자, 일자 검색..."
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-slate-50"
                />
              </div>
            </div>
          </div>

          {/* Usage Table */}
          {allSubTab === 'USAGE' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {filteredRequests.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  일치하는 대체 휴무 사용 내역이 없습니다.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="py-3 px-4">신청 일시</th>
                        <th className="py-3 px-4">담당자</th>
                        <th className="py-3 px-4">휴무 종류</th>
                        <th className="py-3 px-4">사용 일자 및 시간</th>
                        <th className="py-3 px-4">상태</th>
                        <th className="py-3 px-4 text-center">처리</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRequests.map((req) => {
                        const isPending = req.status === 'PENDING';
                        const isApproved = req.status === 'APPROVED';
                        const { exhaustHours, generalHours } = getRequestHourBreakdown(req);

                        return (
                          <tr key={req.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                              {new Date(req.appliedAt).toLocaleDateString('ko-KR')}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="font-bold text-slate-900">{req.employeeName}</span>
                              <span className="block text-[10px] text-slate-400 font-mono">
                                {req.employeeId} ({req.employeeRole})
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                  req.leaveType === 'EXHAUST'
                                    ? 'bg-amber-100 text-amber-900'
                                    : req.leaveType === 'COMBINED'
                                    ? 'bg-purple-100 text-purple-900'
                                    : 'bg-indigo-100 text-indigo-900'
                                }`}
                              >
                                {req.leaveType === 'EXHAUST'
                                  ? '소진 대휴'
                                  : req.leaveType === 'COMBINED'
                                  ? `복합 (${exhaustHours}h+${generalHours}h)`
                                  : '일반 대휴'}
                              </span>
                              {req.isNegativeBalance && (
                                <span className="ml-1 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                                  마이너스
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <strong className="text-slate-900">{req.date}</strong>
                              <span className="ml-1.5 text-blue-700 font-bold">{req.hours}h</span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                  isPending
                                    ? 'bg-amber-100 text-amber-800'
                                    : isApproved
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : req.status === 'CANCELLED'
                                    ? 'bg-slate-200 text-slate-700'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {isPending
                                  ? '대기'
                                  : isApproved
                                  ? '승인'
                                  : req.status === 'CANCELLED'
                                  ? '취소됨'
                                  : '반려'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1.5">
                                {isPending && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenReviewModal(req, 'APPROVE')}
                                      className="px-2 py-1 bg-emerald-600 text-white rounded text-[11px] font-bold"
                                    >
                                      승인
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenReviewModal(req, 'REJECT')}
                                      className="px-2 py-1 bg-rose-100 text-rose-800 rounded text-[11px] font-bold"
                                    >
                                      반려
                                    </button>
                                  </>
                                )}
                                {isApproved && (
                                  <button
                                    type="button"
                                    onClick={() => setCancelingReq(req)}
                                    className="px-2 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded text-[11px] font-bold"
                                  >
                                    취소(원복)
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm('이 기록을 영구 삭제하시겠습니까?')) {
                                      StorageService.deleteRequest(req.id);
                                      onRequestChanged();
                                    }
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                  title="영구 삭제"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Holiday Work Table */}
          {allSubTab === 'HOLIDAY_WORK' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {filteredHolidayWorks.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  일치하는 휴일/토요일 근무 적립 내역이 없습니다.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="py-3 px-4">근무일</th>
                        <th className="py-3 px-4">담당자</th>
                        <th className="py-3 px-4">구분 / 내용</th>
                        <th className="py-3 px-4">자동 발생</th>
                        <th className="py-3 px-4">상태</th>
                        <th className="py-3 px-4 text-center">처리</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredHolidayWorks.map((rec) => {
                        const isPending = rec.status === 'PENDING';
                        const isApproved = rec.status === 'APPROVED';
                        return (
                          <tr key={rec.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                              {rec.workDate}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="font-bold text-slate-900">{rec.employeeName}</span>
                              <span className="block text-[10px] text-slate-400 font-mono">
                                {rec.employeeId} ({rec.employeeRole})
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-semibold text-emerald-800">
                                {rec.holidayName || '토요일 근무'}
                              </span>
                              <span className="block text-[11px] text-slate-500">
                                {rec.reason || '-'}
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="text-indigo-700 font-bold">
                                일반 +{rec.generalEarnedHours}h
                              </span>
                              <span className="mx-1 text-slate-300">/</span>
                              <span className="text-amber-800 font-bold">
                                소진 +{rec.exhaustEarnedHours}h
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                  isPending
                                    ? 'bg-amber-100 text-amber-800'
                                    : isApproved
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : rec.status === 'CANCELLED'
                                    ? 'bg-slate-200 text-slate-700'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {isPending
                                  ? '대기'
                                  : isApproved
                                  ? '적립완료'
                                  : rec.status === 'CANCELLED'
                                  ? '취소됨'
                                  : '반려'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1.5">
                                {isPending && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenHWReviewModal(rec, 'APPROVE')}
                                      className="px-2 py-1 bg-emerald-600 text-white rounded text-[11px] font-bold"
                                    >
                                      승인
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenHWReviewModal(rec, 'REJECT')}
                                      className="px-2 py-1 bg-rose-100 text-rose-800 rounded text-[11px] font-bold"
                                    >
                                      반려
                                    </button>
                                  </>
                                )}
                                {isApproved && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelHolidayWork(rec)}
                                    className="px-2 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded text-[11px] font-bold"
                                  >
                                    취소(원복)
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm('이 휴일 근무 기록을 영구 삭제하시겠습니까?')) {
                                      StorageService.deleteHolidayWork(rec.id);
                                      onRequestChanged();
                                    }
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                  title="영구 삭제"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Leader Deficit Alert Popup (Auto-shown on Admin entry) */}
      <LeaderDeficitPopup
        isOpen={showLeaderAlertPopup}
        alerts={unackAlerts}
        mode="LEADER_VIEW"
        onAcknowledgeOne={handleAcknowledgeOneAlert}
        onAcknowledgeAll={handleAcknowledgeAllAlerts}
        onClose={() => setShowLeaderAlertPopup(false)}
      />

      {/* Review Leave Request Modal */}
      {reviewingReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div
              className={`px-6 py-4 text-white flex items-center justify-between ${
                reviewAction === 'APPROVE' ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            >
              <h3 className="font-bold text-base">
                대체 휴무 {reviewAction === 'APPROVE' ? '승인' : '반려'} 확인
              </h3>
              <button
                type="button"
                onClick={() => setReviewingReq(null)}
                className="p-1 rounded-lg text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1">
                <div>
                  <strong>{reviewingReq.employeeName}</strong> ({reviewingReq.employeeId})
                </div>
                <div>
                  일정: <strong>{reviewingReq.date}</strong> · 총{' '}
                  <strong>{reviewingReq.hours}시간</strong>
                </div>
                {reviewingReq.isNegativeBalance && (
                  <div className="text-rose-700 font-bold">
                    ※ 마이너스 잔여 발생 사전협의 신청 건입니다.
                  </div>
                )}
              </div>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                placeholder="결재 의견 입력"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewingReq(null)}
                  className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-xl"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() =>
                    executeReview(reviewingReq, reviewAction === 'APPROVE', reviewComment.trim())
                  }
                  className={`px-5 py-2 text-white text-xs font-bold rounded-xl ${
                    reviewAction === 'APPROVE' ? 'bg-emerald-600' : 'bg-rose-600'
                  }`}
                >
                  {reviewAction === 'APPROVE' ? '승인 확정' : '반려 확정'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Review Holiday Work Modal */}
      {reviewingHW && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div
              className={`px-6 py-4 text-white flex items-center justify-between ${
                reviewHWAction === 'APPROVE' ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            >
              <h3 className="font-bold text-base">
                휴일/토요일 근무 적립 {reviewHWAction === 'APPROVE' ? '승인' : '반려'} 확인
              </h3>
              <button
                type="button"
                onClick={() => setReviewingHW(null)}
                className="p-1 rounded-lg text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1">
                <div>
                  <strong>{reviewingHW.employeeName}</strong> ({reviewingHW.employeeId})
                </div>
                <div>
                  근무일: <strong>{reviewingHW.workDate}</strong> (
                  {reviewingHW.holidayName || '토요일'})
                </div>
                <div className="font-bold text-emerald-700">
                  적립 예정: 일반 +{formatHoursAndDays(reviewingHW.generalEarnedHours)} / 소진 +
                  {formatHoursAndDays(reviewingHW.exhaustEarnedHours)}
                </div>
              </div>
              <textarea
                rows={3}
                value={reviewHWComment}
                onChange={(e) => setReviewHWComment(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                placeholder="검토 의견 입력"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewingHW(null)}
                  className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-xl"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() =>
                    executeHWReview(
                      reviewingHW,
                      reviewHWAction === 'APPROVE',
                      reviewHWComment.trim()
                    )
                  }
                  className={`px-5 py-2 text-white text-xs font-bold rounded-xl ${
                    reviewHWAction === 'APPROVE' ? 'bg-emerald-600' : 'bg-rose-600'
                  }`}
                >
                  {reviewHWAction === 'APPROVE' ? '적립 승인 확정' : '반려 확정'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Leave Request Modal */}
      {cancelingReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="bg-rose-600 px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">대체 휴무 사용 취소 (시간 원복)</h3>
              <button
                type="button"
                onClick={() => setCancelingReq(null)}
                className="p-1 rounded-lg text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl text-xs">
                <strong>{cancelingReq.employeeName}</strong>님의 {cancelingReq.date} (
                {cancelingReq.hours}시간) 사용을 취소하고 잔여 시간을 원복합니다.
              </div>
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelingReq(null)}
                  className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-xl"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={() => executeCancelRequest(cancelingReq, cancelReason)}
                  className="px-5 py-2 bg-rose-600 text-white text-xs font-bold rounded-xl"
                >
                  취소 확정 및 원복
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">신규 팀원 등록</h3>
              <button
                type="button"
                onClick={() => setShowAddMemberModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddMember} className="p-6 space-y-4">
              {addMemberError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{addMemberError}</span>
                </div>
              )}
              <input
                type="text"
                required
                placeholder="이름"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300"
              />
              <input
                type="text"
                required
                placeholder="사번 4자리"
                value={newMemberId}
                onChange={(e) => setNewMemberId(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300"
              />
              <input
                type="email"
                required
                placeholder="회사 이메일"
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300"
              />
              <select
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value as any)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 bg-white"
              >
                <option value="팀원">팀원</option>
                <option value="팀장">팀장</option>
              </select>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddMemberModal(false)}
                  className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-xl"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl"
                >
                  팀원 추가
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Reset Modal */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="bg-rose-700 px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">전체 데이터 0으로 초기화</h3>
              <button
                type="button"
                onClick={() => setShowResetConfirmModal(false)}
                className="p-1 text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 space-y-1.5">
                <p className="font-bold">모든 팀원의 대휴 적립·사용·알림 기록을 0으로 초기화합니다.</p>
                <ul className="list-disc pl-4 space-y-1 text-rose-800">
                  <li>대체휴무 사용 신청 및 결재 내역 삭제</li>
                  <li>휴일/토요일 근무 적립 내역 삭제</li>
                  <li>마이너스 경고 팝업 및 웹 알림 로그 초기화</li>
                </ul>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowResetConfirmModal(false)}
                  className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-xl"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleExecuteFullReset}
                  className="px-5 py-2 bg-rose-600 text-white text-xs font-bold rounded-xl"
                >
                  전체 0으로 리셋
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dispatched Web Notification Preview */}
      <EmailPreviewModal
        isOpen={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        payload={dispatchedEmail}
        modeText="담당자 앞 결재 결과 웹 실시간 알림 전송 완료"
      />
    </div>
  );
};
