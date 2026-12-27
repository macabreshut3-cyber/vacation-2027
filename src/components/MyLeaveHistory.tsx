/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Edit3,
  KeyRound,
  Lock,
  Save,
  Shield,
  Trash2,
  User,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  Employee,
  HolidayWorkRecord,
  LeaderAlert,
  LeaveRequest,
  LeaveType,
} from '../types/leave';
import { TEAM_LEADER } from '../data/team';
import { StorageService } from '../services/storage';
import {
  calculateLeaveEndTime,
  checkHolidayWorkDate,
  formatHoursAndDays,
  getRequestHourBreakdown,
  projectNegativeBalance,
} from '../utils/leaveHelpers';
import { generateDeficitAlertToLeader } from '../utils/emailTemplate';
import { EmployeeAuthModal } from './EmployeeAuthModal';
import { ChangePasswordModal } from './ChangePasswordModal';
import { NegativeBalanceWarningModal } from './NegativeBalanceWarningModal';
import { LeaderDeficitPopup } from './LeaderDeficitPopup';

interface Props {
  currentYear: number;
  initialEmployeeId?: string;
  onDataChanged?: () => void;
}

export const MyLeaveHistory: React.FC<Props> = ({
  currentYear,
  initialEmployeeId,
  onDataChanged,
}) => {
  const employees = StorageService.getEmployees();
  const [employeeId, setEmployeeId] = useState(initialEmployeeId || '');
  const [activeEmployee, setActiveEmployee] = useState<Employee | null>(() => {
    return employees.find((m) => m.id === initialEmployeeId) || null;
  });

  // Authentication
  const [authenticatedId, setAuthenticatedId] = useState<string | null>(null);
  const [authTargetMember, setAuthTargetMember] = useState<Employee | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showChangePwModal, setShowChangePwModal] = useState(false);

  // Local revision to refresh after edits/deletes
  const [localRev, setLocalRev] = useState(0);

  // Sub-tabs & Filters
  const [subTab, setSubTab] = useState<'USAGE' | 'HOLIDAY_WORK'>('USAGE');
  const [filterType, setFilterType] = useState<'ALL' | 'EXHAUST' | 'GENERAL' | 'COMBINED'>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'>('ALL');

  // Feedback banner
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Edit LeaveRequest modal state
  const [editingReq, setEditingReq] = useState<LeaveRequest | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStartTime, setEditStartTime] = useState('08:30');
  const [editExhaustHours, setEditExhaustHours] = useState(0);
  const [editGeneralHours, setEditGeneralHours] = useState(0);
  const [editReason, setEditReason] = useState('');
  const [editReqError, setEditReqError] = useState('');

  // Negative warning during edit
  const [showEditNegWarning, setShowEditNegWarning] = useState(false);
  const [sentLeaderAlerts, setSentLeaderAlerts] = useState<LeaderAlert[]>([]);
  const [showLeaderSentPopup, setShowLeaderSentPopup] = useState(false);

  // Edit HolidayWork modal state
  const [editingHW, setEditingHW] = useState<HolidayWorkRecord | null>(null);
  const [editHWDate, setEditHWDate] = useState('');
  const [editHWReason, setEditHWReason] = useState('');
  const [editHWError, setEditHWError] = useState('');

  const notifyChange = () => {
    setLocalRev((v) => v + 1);
    if (onDataChanged) onDataChanged();
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Load current employee summary and records (depend on localRev)
  const summary = useMemo(() => {
    if (!activeEmployee) return null;
    return StorageService.getEmployeeSummary(activeEmployee.id, currentYear);
  }, [activeEmployee, currentYear, localRev]);

  const myRequests = useMemo(() => {
    if (!activeEmployee) return [];
    return StorageService.getRequests().filter(
      (r) =>
        r.employeeId === activeEmployee.id &&
        r.year === currentYear &&
        (filterType === 'ALL' || r.leaveType === filterType) &&
        (filterStatus === 'ALL' || r.status === filterStatus)
    );
  }, [activeEmployee, currentYear, filterType, filterStatus, localRev]);

  const myHolidayWorks = useMemo(() => {
    if (!activeEmployee) return [];
    return StorageService.getHolidayWorks().filter(
      (w) =>
        w.employeeId === activeEmployee.id &&
        w.year === currentYear &&
        (filterStatus === 'ALL' || w.status === filterStatus)
    );
  }, [activeEmployee, currentYear, filterStatus, localRev]);

  const isUnlocked = Boolean(activeEmployee && authenticatedId === activeEmployee.id);

  const editHWEligibility = useMemo(() => checkHolidayWorkDate(editHWDate), [editHWDate]);

  const editProjection = useMemo(() => {
    if (!summary || !editingReq) return null;
    return projectNegativeBalance(summary, editGeneralHours, editExhaustHours);
  }, [summary, editingReq, editGeneralHours, editExhaustHours]);

  const handleSelectMember = (member: Employee) => {
    setActiveEmployee(member);
    setEmployeeId(member.id);
    if (authenticatedId !== member.id) {
      setAuthTargetMember(member);
      setShowAuthModal(true);
    }
  };

  const handleVerify = (idToTest?: string) => {
    const target = idToTest || employeeId;
    const found = employees.find((m) => m.id === target.trim());
    if (found) {
      setActiveEmployee(found);
      setEmployeeId(found.id);
      if (authenticatedId !== found.id) {
        setAuthTargetMember(found);
        setShowAuthModal(true);
      }
    } else {
      setActiveEmployee(null);
    }
  };

  const handleAuthSuccess = (member: Employee) => {
    setAuthenticatedId(member.id);
    setActiveEmployee(member);
    setEmployeeId(member.id);
    setShowAuthModal(false);
    setAuthTargetMember(null);
  };

  // --- Leave Request Actions ---
  const openEditRequestModal = (req: LeaveRequest) => {
    const { exhaustHours, generalHours } = getRequestHourBreakdown(req);
    setEditingReq(req);
    setEditDate(req.date);
    setEditStartTime(req.startTime || '08:30');
    setEditExhaustHours(exhaustHours);
    setEditGeneralHours(generalHours);
    setEditReason(req.reason || '');
    setEditReqError('');
  };

  const commitEditRequest = (deficitConfirmed: boolean) => {
    if (!editingReq || !activeEmployee || !editProjection) return;
    const totalHours = editExhaustHours + editGeneralHours;
    const determinedType: LeaveType =
      editExhaustHours > 0 && editGeneralHours > 0
        ? 'COMBINED'
        : editExhaustHours > 0
        ? 'EXHAUST'
        : 'GENERAL';
    const newEndTime = calculateLeaveEndTime(editStartTime, totalHours);
    const newYear = Number(editDate.slice(0, 4)) || currentYear;

    const updated = StorageService.updateRequest(editingReq.id, {
      date: editDate,
      year: newYear,
      startTime: editStartTime,
      endTime: newEndTime,
      leaveType: determinedType,
      exhaustHours: editExhaustHours,
      generalHours: editGeneralHours,
      hours: totalHours,
      reason: editReason.trim() || undefined,
      isNegativeBalance: editProjection.isNegative,
      negativeGeneralHours: editProjection.isGeneralNegative ? editProjection.generalAfter : undefined,
      negativeExhaustHours: editProjection.isExhaustNegative ? editProjection.exhaustAfter : undefined,
      deficitAcknowledged: deficitConfirmed ? true : editingReq.deficitAcknowledged,
    });

    if (!updated) {
      setEditReqError('이미 결재 처리된 신청 건은 수정할 수 없습니다.');
      return;
    }

    StorageService.addEmailLog({
      id: `WEB-EDIT-${Date.now()}`,
      timestamp: new Date().toISOString(),
      trigger: 'REQUEST_UPDATED',
      from: `${activeEmployee.name} (${activeEmployee.id})`,
      to: `${TEAM_LEADER.name} 팀장`,
      recipientName: `${TEAM_LEADER.name} 팀장`,
      subject: `[신청 수정] ${activeEmployee.name} ${activeEmployee.role} - ${editDate} (${totalHours}시간)`,
      bodyText: `${activeEmployee.name}님이 승인 전 대체휴무 신청 내용을 수정했습니다.\n일정: ${editDate} (${editStartTime}~${newEndTime})\n시간: 총 ${totalHours}시간 (소진 ${editExhaustHours}h / 일반 ${editGeneralHours}h)\n사유: ${editReason || '-'}`,
      bodyHtml: `<div style="font-size:13px;color:#334155;line-height:1.6;"><strong>${activeEmployee.name}</strong>님이 승인 전 대체휴무 신청을 수정했습니다.<br/>일정: <strong>${editDate} (${editStartTime}~${newEndTime})</strong><br/>시간: <strong>총 ${totalHours}시간</strong> (소진 ${editExhaustHours}h / 일반 ${editGeneralHours}h)<br/>사유: ${editReason || '-'}</div>`,
      requestId: updated.id,
    });

    if (editProjection.isNegative && deficitConfirmed) {
      const leaderAlert: LeaderAlert = {
        id: `ALERT-${Date.now()}`,
        timestamp: new Date().toISOString(),
        employeeId: activeEmployee.id,
        employeeName: activeEmployee.name,
        employeeRole: activeEmployee.role,
        requestId: updated.id,
        leaveDate: editDate,
        leaveHours: totalHours,
        requestedGeneralHours: editGeneralHours,
        requestedExhaustHours: editExhaustHours,
        generalRemainingAfter: editProjection.generalAfter,
        exhaustRemainingAfter: editProjection.exhaustAfter,
        message: '승인 전 수정 과정에서 사전 협의 확인 후 마이너스 잔여 상태로 변경되었습니다.',
        acknowledged: false,
      };
      StorageService.addLeaderAlert(leaderAlert);

      const alertNotif = generateDeficitAlertToLeader(leaderAlert);
      StorageService.addEmailLog({
        id: `WEB-DEFICIT-${Date.now() + 1}`,
        timestamp: new Date().toISOString(),
        trigger: 'DEFICIT_ALERT',
        from: `${activeEmployee.name} (${activeEmployee.id})`,
        to: `${TEAM_LEADER.name} 팀장`,
        recipientName: `${TEAM_LEADER.name} 팀장`,
        subject: alertNotif.subject,
        bodyText: alertNotif.bodyText,
        bodyHtml: alertNotif.bodyHtml,
        requestId: updated.id,
      });

      setSentLeaderAlerts([leaderAlert]);
      setShowLeaderSentPopup(true);
    }

    setEditingReq(null);
    notifyChange();
    showToast('승인 전 대체 휴무 신청 내역이 수정되었습니다.');
  };

  const handleSaveEditRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setEditReqError('');
    if (!editDate) {
      setEditReqError('사용 일자를 입력해 주세요.');
      return;
    }
    const total = editExhaustHours + editGeneralHours;
    if (total < 1) {
      setEditReqError('소진 대휴 또는 일반 대휴 중 최소 1시간 이상 설정해 주세요.');
      return;
    }
    if (editProjection && editProjection.isNegative) {
      setShowEditNegWarning(true);
      return;
    }
    commitEditRequest(false);
  };

  const handleCancelRequest = (requestId: string) => {
    if (window.confirm('승인 대기 중인 대체 휴무 신청을 취소(삭제)하시겠습니까?')) {
      StorageService.deleteRequest(requestId);
      notifyChange();
      showToast('대체 휴무 신청이 취소되었습니다.');
    }
  };

  // --- Holiday Work Actions ---
  const openEditHolidayWorkModal = (rec: HolidayWorkRecord) => {
    setEditingHW(rec);
    setEditHWDate(rec.workDate);
    setEditHWReason(rec.reason || '');
    setEditHWError('');
  };

  const handleSaveEditHolidayWork = (e: React.FormEvent) => {
    e.preventDefault();
    setEditHWError('');
    if (!editingHW || !activeEmployee) return;

    if (!editHWEligibility.eligible || !editHWEligibility.dayType) {
      setEditHWError('법정공휴일 또는 토요일만 근무일로 등록할 수 있습니다.');
      return;
    }

    const dup = StorageService.getHolidayWorks().find(
      (w) =>
        w.id !== editingHW.id &&
        w.employeeId === activeEmployee.id &&
        w.workDate === editHWDate &&
        w.status !== 'REJECTED' &&
        w.status !== 'CANCELLED'
    );
    if (dup) {
      setEditHWError(`${editHWDate}은(는) 이미 등록된 근무 내역이 있습니다.`);
      return;
    }

    const updatedYear = Number(editHWDate.slice(0, 4)) || currentYear;
    const updated = StorageService.updateHolidayWork(editingHW.id, {
      workDate: editHWDate,
      year: updatedYear,
      dayType: editHWEligibility.dayType,
      holidayName: editHWEligibility.holidayName,
      reason: editHWReason.trim() || `${editHWEligibility.label} 근무`,
    });

    if (!updated) {
      setEditHWError('이미 결재 처리된 근무 기록은 수정할 수 없습니다.');
      return;
    }

    StorageService.addEmailLog({
      id: `WEB-HW-EDIT-${Date.now()}`,
      timestamp: new Date().toISOString(),
      trigger: 'REQUEST_UPDATED',
      from: `${activeEmployee.name} (${activeEmployee.id})`,
      to: `${TEAM_LEADER.name} 팀장`,
      recipientName: `${TEAM_LEADER.name} 팀장`,
      subject: `[휴일근무 수정] ${activeEmployee.name} ${activeEmployee.role} - ${editHWDate}`,
      bodyText: `${activeEmployee.name}님이 승인 전 휴일/토요일 근무 내역을 수정했습니다.\n근무일: ${editHWDate} (${editHWEligibility.label})\n내용: ${editHWReason || '-'}`,
      bodyHtml: `<div style="font-size:13px;color:#334155;line-height:1.6;"><strong>${activeEmployee.name}</strong>님이 승인 전 휴일/토요일 근무 내역을 수정했습니다.<br/>근무일: <strong>${editHWDate} (${editHWEligibility.label})</strong><br/>내용: ${editHWReason || '-'}</div>`,
      requestId: updated.id,
    });

    setEditingHW(null);
    notifyChange();
    showToast('휴일/토요일 근무 등록 내역이 수정되었습니다.');
  };

  const handleDeleteHolidayWork = (recordId: string) => {
    if (window.confirm('승인 대기 중인 휴일/토요일 근무 등록을 취소(삭제)하시겠습니까?')) {
      StorageService.deleteHolidayWork(recordId);
      notifyChange();
      showToast('휴일/토요일 근무 등록이 취소되었습니다.');
    }
  };

  const pendingUsageCount = myRequests.filter((r) => r.status === 'PENDING').length;
  const pendingHWCount = myHolidayWorks.filter((w) => w.status === 'PENDING').length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-500/20 text-blue-400 rounded-xl">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">내 대휴 현황 조회 · 승인 전 수정</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              본인 비밀번호 인증 후 적립/사용/잔여 현황 확인 및 <strong>결재 대기 건 수정·취소</strong>가 가능합니다.
            </p>
          </div>
        </div>
        <div className="text-xs bg-slate-800 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700 shrink-0">
          기준연도: <strong className="text-white">{currentYear}년</strong>
        </div>
      </div>

      {toastMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs font-bold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Employee Selector */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-blue-600" />
            담당자 사번 선택 (클릭 시 비밀번호 입력)
          </label>
          <span className="text-xs text-slate-400">최초 비밀번호는 사번과 동일합니다</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {employees.map((m) => {
            const isCurrent = activeEmployee?.id === m.id;
            const isAuthed = authenticatedId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectMember(m)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-xl border transition ${
                  isCurrent
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs ring-2 ring-blue-100'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <span>{m.name}</span>
                <span className="text-[10px] opacity-80">({m.id})</span>
                {isAuthed && <span className="text-[10px] font-black">✓</span>}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleVerify();
            }}
            placeholder="사번 4자리 입력 후 확인 (예: 1699)"
            className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
          />
          <button
            type="button"
            onClick={() => handleVerify()}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-xs"
          >
            내역 조회
          </button>
        </div>
      </div>

      {activeEmployee ? (
        <div className="space-y-6">
          {/* Profile + Accumulated Summary Cards */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                  {activeEmployee.name.slice(0, 1)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">{activeEmployee.name}</h3>
                    <span className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded font-bold">
                      {activeEmployee.role}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      사번 {activeEmployee.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{activeEmployee.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isUnlocked ? (
                  <>
                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-200 font-bold">
                      <UserCheck className="w-4 h-4 text-emerald-600" />
                      본인 인증됨
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowChangePwModal(true)}
                      className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl border border-blue-200 font-bold transition shadow-xs"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                      <span>비밀번호 변경</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTargetMember(activeEmployee);
                      setShowAuthModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-white bg-blue-600 hover:bg-blue-700 px-3.5 py-2 rounded-xl font-bold shadow-xs transition"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>비밀번호 입력하기</span>
                  </button>
                )}
              </div>
            </div>

            {isUnlocked && summary ? (
              <div className="grid md:grid-cols-2 gap-4">
                {/* 일반 대휴 요약 */}
                <div className="border border-indigo-200 bg-gradient-to-br from-indigo-50 to-blue-50/40 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-indigo-950 text-sm">
                      <Clock className="w-4 h-4 text-indigo-600" />
                      <span>일반 대휴 (적립 - 사용 = 잔여)</span>
                    </div>
                    <span className="text-[10px] bg-indigo-200 text-indigo-900 font-bold px-2 py-0.5 rounded">
                      근무 1회 +8h(1일)
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-slate-600">현재 잔여</span>
                    <span
                      className={`text-2xl font-black ${
                        summary.generalRemainingHours < 0 ? 'text-rose-600' : 'text-indigo-950'
                      }`}
                    >
                      {formatHoursAndDays(summary.generalRemainingHours)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-indigo-200/70 text-xs">
                    <div className="bg-white/80 rounded-lg p-2">
                      <span className="text-slate-500 block text-[11px]">누적 적립</span>
                      <strong className="text-emerald-700">
                        +{formatHoursAndDays(summary.generalGrantedHours)}
                      </strong>
                    </div>
                    <div className="bg-white/80 rounded-lg p-2">
                      <span className="text-slate-500 block text-[11px]">누적 사용</span>
                      <strong className="text-slate-800">
                        -{formatHoursAndDays(summary.generalUsedHours)}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* 소진 대휴 요약 */}
                <div className="border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/40 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-amber-950 text-sm">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>소진 대휴 (연말 소멸형)</span>
                    </div>
                    <span className="text-[10px] bg-amber-200 text-amber-900 font-bold px-2 py-0.5 rounded">
                      근무 1회 +4h(0.5일)
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-slate-600">현재 잔여</span>
                    <span
                      className={`text-2xl font-black ${
                        summary.exhaustRemainingHours < 0 ? 'text-rose-600' : 'text-amber-950'
                      }`}
                    >
                      {formatHoursAndDays(summary.exhaustRemainingHours)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-amber-200/70 text-xs">
                    <div className="bg-white/80 rounded-lg p-2">
                      <span className="text-slate-500 block text-[11px]">누적 적립</span>
                      <strong className="text-emerald-700">
                        +{formatHoursAndDays(summary.exhaustGrantedHours)}
                      </strong>
                    </div>
                    <div className="bg-white/80 rounded-lg p-2">
                      <span className="text-slate-500 block text-[11px]">누적 사용</span>
                      <strong className="text-slate-800">
                        -{formatHoursAndDays(summary.exhaustUsedHours)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">
                    비밀번호를 입력해야 {activeEmployee.name}님의 상세 내역을 볼 수 있습니다.
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    최초 비밀번호는 본인 사번({activeEmployee.id})과 동일합니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTargetMember(activeEmployee);
                    setShowAuthModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>비밀번호 입력 및 잠금 해제</span>
                </button>
              </div>
            )}
          </div>

          {/* Sub-tabs & Lists (Unlocked only) */}
          {isUnlocked && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {/* Sub-tab header */}
              <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSubTab('USAGE')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                      subTab === 'USAGE'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>대체 휴무 사용 신청 ({myRequests.length})</span>
                    {pendingUsageCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black">
                        대기 {pendingUsageCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('HOLIDAY_WORK')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                      subTab === 'HOLIDAY_WORK'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>휴일/토요일 근무 적립 ({myHolidayWorks.length})</span>
                    {pendingHWCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black">
                        대기 {pendingHWCount}
                      </span>
                    )}
                  </button>
                </div>

                {/* Filters */}
                <div className="flex items-center gap-2 text-xs">
                  {subTab === 'USAGE' && (
                    <select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value as any)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700"
                    >
                      <option value="ALL">전체 종류</option>
                      <option value="EXHAUST">소진 대휴</option>
                      <option value="GENERAL">일반 대휴</option>
                      <option value="COMBINED">복합 대휴</option>
                    </select>
                  )}
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as any)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700"
                  >
                    <option value="ALL">전체 상태</option>
                    <option value="PENDING">결재 대기</option>
                    <option value="APPROVED">승인 완료</option>
                    <option value="REJECTED">반려</option>
                    <option value="CANCELLED">취소됨</option>
                  </select>
                </div>
              </div>

              {/* USAGE LIST */}
              {subTab === 'USAGE' && (
                <>
                  {myRequests.length === 0 ? (
                    <div className="p-12 text-center text-slate-400">
                      <Calendar className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                      <p className="text-sm font-medium text-slate-600">
                        해당 조건의 대체 휴무 신청 내역이 없습니다.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {myRequests.map((req) => {
                        const isPending = req.status === 'PENDING';
                        const isApproved = req.status === 'APPROVED';
                        const isRejected = req.status === 'REJECTED';
                        const { exhaustHours, generalHours } = getRequestHourBreakdown(req);

                        return (
                          <div
                            key={req.id}
                            className="p-4 sm:p-5 hover:bg-slate-50/70 transition space-y-3"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                                    req.leaveType === 'EXHAUST'
                                      ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                      : req.leaveType === 'COMBINED'
                                      ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                      : 'bg-indigo-100 text-indigo-900 border border-indigo-200'
                                  }`}
                                >
                                  {req.leaveType === 'EXHAUST'
                                    ? '소진 대휴'
                                    : req.leaveType === 'COMBINED'
                                    ? `복합 (소진 ${exhaustHours}h + 일반 ${generalHours}h)`
                                    : '일반 대휴'}
                                </span>

                                <span className="font-bold text-slate-900 text-sm">
                                  {req.hours} 시간
                                </span>

                                {req.startTime && (
                                  <span className="text-xs text-slate-500">
                                    ({req.startTime} ~ {req.endTime})
                                  </span>
                                )}

                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold ${
                                    isPending
                                      ? 'bg-amber-100 text-amber-800'
                                      : isApproved
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : req.status === 'CANCELLED'
                                      ? 'bg-slate-200 text-slate-700'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {isPending && <Clock className="w-3 h-3" />}
                                  {isApproved && <CheckCircle2 className="w-3 h-3" />}
                                  {isRejected && <XCircle className="w-3 h-3" />}
                                  {isPending
                                    ? '결재 대기 (웹 알림 전송됨)'
                                    : isApproved
                                    ? '승인 완료'
                                    : req.status === 'CANCELLED'
                                    ? '취소됨'
                                    : '반려'}
                                </span>

                                {req.isNegativeBalance && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[11px] font-bold">
                                    <AlertTriangle className="w-3 h-3" />
                                    마이너스 사전협의
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 text-xs text-slate-400">
                                <span>
                                  {new Date(req.appliedAt).toLocaleDateString('ko-KR')}
                                  {req.updatedAt && ' (수정됨)'}
                                </span>
                                {isPending && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => openEditRequestModal(req)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                      <span>수정</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleCancelRequest(req.id)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition"
                                      title="신청 취소"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70 text-xs space-y-1.5">
                              <div className="flex items-center gap-2 text-slate-700">
                                <strong className="text-slate-900">사용 일자:</strong>
                                <span className="font-semibold text-blue-700">{req.date}</span>
                              </div>

                              {req.reason && (
                                <div className="text-slate-600">
                                  <strong className="text-slate-700">신청 사유:</strong> {req.reason}
                                </div>
                              )}

                              {req.reviewedAt && (
                                <div className="mt-2 pt-2 border-t border-slate-200 text-xs flex items-start gap-2">
                                  <span className="font-bold text-slate-800 shrink-0">
                                    [{req.reviewerName || '팀장'} 결재 의견]:
                                  </span>
                                  <span
                                    className={`font-medium ${
                                      isApproved ? 'text-emerald-700' : 'text-rose-700'
                                    }`}
                                  >
                                    {req.reviewComment ||
                                      (isApproved ? '승인되었습니다.' : '반려되었습니다.')}
                                  </span>
                                  <span className="text-slate-400 text-[11px] ml-auto">
                                    ({new Date(req.reviewedAt).toLocaleString('ko-KR')})
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* HOLIDAY WORK LIST */}
              {subTab === 'HOLIDAY_WORK' && (
                <>
                  {myHolidayWorks.length === 0 ? (
                    <div className="p-12 text-center text-slate-400">
                      <CalendarPlus className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                      <p className="text-sm font-medium text-slate-600">
                        등록된 휴일/토요일 근무 내역이 없습니다.
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        [휴일/토요일 근무 등록] 탭에서 근무일을 등록하면 일반 8h + 소진 4h가 적립됩니다.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {myHolidayWorks.map((rec) => {
                        const isPending = rec.status === 'PENDING';
                        const isApproved = rec.status === 'APPROVED';
                        const dayBadge =
                          rec.dayType === 'HOLIDAY_SATURDAY'
                            ? `${rec.holidayName || '법정공휴일'} · 토요일`
                            : rec.dayType === 'HOLIDAY'
                            ? `${rec.holidayName || '법정공휴일'}`
                            : '토요일 근무';

                        return (
                          <div
                            key={rec.id}
                            className="p-4 sm:p-5 hover:bg-slate-50/70 transition space-y-3"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-200">
                                  {dayBadge}
                                </span>
                                <span className="font-bold text-slate-900 text-sm">
                                  {rec.workDate}
                                </span>
                                <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                                  일반 +{rec.generalEarnedHours}h
                                </span>
                                <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                                  소진 +{rec.exhaustEarnedHours}h
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold ${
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
                                    ? '승인 대기'
                                    : isApproved
                                    ? '적립 완료'
                                    : rec.status === 'CANCELLED'
                                    ? '취소됨'
                                    : '반려'}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 text-xs text-slate-400">
                                <span>
                                  {new Date(rec.appliedAt).toLocaleDateString('ko-KR')}
                                  {rec.updatedAt && ' (수정됨)'}
                                </span>
                                {isPending && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => openEditHolidayWorkModal(rec)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                      <span>수정</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteHolidayWork(rec.id)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition"
                                      title="등록 취소"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70 text-xs space-y-1">
                              <div className="text-slate-700">
                                <strong className="text-slate-900">근무 내용:</strong>{' '}
                                {rec.reason || '-'}
                              </div>
                              {rec.reviewedAt && (
                                <div className="pt-1.5 border-t border-slate-200 flex items-center gap-2">
                                  <strong className="text-slate-800">
                                    [{rec.reviewerName || '팀장'} 의견]:
                                  </strong>
                                  <span
                                    className={
                                      isApproved ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'
                                    }
                                  >
                                    {rec.reviewComment || (isApproved ? '적립 승인되었습니다.' : '반려되었습니다.')}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-xs space-y-3">
          <User className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">
            사번을 선택하여 비밀번호를 입력해 주세요
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            본인 사번의 비밀번호 확인 후 적립/사용/잔여 현황 및 승인 전 수정 기능을 이용할 수 있습니다.
          </p>
        </div>
      )}

      {/* Edit PENDING Leave Request Modal */}
      {editingReq && activeEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="bg-blue-700 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5" />
                <h3 className="font-bold text-base">승인 전 대체 휴무 신청 수정</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingReq(null)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditRequest} className="p-6 space-y-4">
              {editReqError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editReqError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">사용 일자</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">시작 시간</label>
                  <select
                    value={editStartTime}
                    onChange={(e) => setEditStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="08:30">08:30</option>
                    <option value="09:30">09:30</option>
                    <option value="10:30">10:30</option>
                    <option value="11:30">11:30</option>
                    <option value="13:30">13:30</option>
                    <option value="14:30">14:30</option>
                    <option value="15:30">15:30</option>
                    <option value="16:30">16:30</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-amber-900 mb-1">
                    소진 대휴 시간
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step={1}
                    value={editExhaustHours}
                    onChange={(e) => setEditExhaustHours(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 text-sm font-bold rounded-xl border border-amber-300 bg-amber-50/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">
                    일반 대휴 시간
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step={1}
                    value={editGeneralHours}
                    onChange={(e) => setEditGeneralHours(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 text-sm font-bold rounded-xl border border-indigo-300 bg-indigo-50/40"
                  />
                </div>
              </div>

              <div className="text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
                <span>
                  적용 시간대:{' '}
                  <strong>
                    {editStartTime} ~{' '}
                    {calculateLeaveEndTime(editStartTime, editExhaustHours + editGeneralHours || 1)}
                  </strong>
                </span>
                <strong className="text-blue-700">
                  총 {editExhaustHours + editGeneralHours}시간
                </strong>
              </div>

              {editProjection?.isNegative && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-800 font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>저장 시 잔여 부족 경고 및 팀장 팝업 알림 절차가 진행됩니다.</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">신청 사유</label>
                <input
                  type="text"
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="신청 사유 입력"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingReq(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-100"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>수정 내용 저장</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit PENDING Holiday Work Modal */}
      {editingHW && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="bg-emerald-700 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5" />
                <h3 className="font-bold text-base">승인 전 휴일/토요일 근무 수정</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingHW(null)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditHolidayWork} className="p-6 space-y-4">
              {editHWError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editHWError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  근무 일자 (법정공휴일 · 토요일)
                </label>
                <input
                  type="date"
                  required
                  value={editHWDate}
                  onChange={(e) => setEditHWDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                />
                <div
                  className={`mt-2 px-3 py-1.5 rounded-lg text-xs font-bold border ${
                    editHWEligibility.eligible
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {editHWEligibility.label}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">근무 내용</label>
                <input
                  type="text"
                  value={editHWReason}
                  onChange={(e) => setEditHWReason(e.target.value)}
                  placeholder="근무 내용 입력"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingHW(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-100"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={!editHWEligibility.eligible}
                  className={`inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold rounded-xl shadow-xs ${
                    editHWEligibility.eligible
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>수정 내용 저장</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Negative Balance Warning during edit */}
      {editingReq && activeEmployee && summary && editProjection && (
        <NegativeBalanceWarningModal
          isOpen={showEditNegWarning}
          onCancel={() => setShowEditNegWarning(false)}
          onProceed={() => {
            setShowEditNegWarning(false);
            commitEditRequest(true);
          }}
          employeeName={activeEmployee.name}
          leaveDate={editDate}
          currentGeneralRemaining={summary.generalRemainingHours}
          requestedGeneralHours={editGeneralHours}
          generalAfter={editProjection.generalAfter}
          currentExhaustRemaining={summary.exhaustRemainingHours}
          requestedExhaustHours={editExhaustHours}
          exhaustAfter={editProjection.exhaustAfter}
          actionLabel="다음으로 넘김"
        />
      )}

      <LeaderDeficitPopup
        isOpen={showLeaderSentPopup}
        alerts={sentLeaderAlerts}
        mode="SENT_CONFIRM"
        onClose={() => setShowLeaderSentPopup(false)}
      />

      <EmployeeAuthModal
        isOpen={showAuthModal}
        employee={authTargetMember}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
      />

      <ChangePasswordModal
        isOpen={showChangePwModal}
        employee={activeEmployee}
        onClose={() => setShowChangePwModal(false)}
        onChanged={() => {}}
      />
    </div>
  );
};
