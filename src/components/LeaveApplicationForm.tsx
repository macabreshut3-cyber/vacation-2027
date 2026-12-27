/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  HelpCircle,
  KeyRound,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import { Employee, LeaderAlert, LeaveRequest, LeaveType } from '../types/leave';
import { TEAM_LEADER } from '../data/team';
import { getKoreanHoliday } from '../data/holidays';
import { StorageService } from '../services/storage';
import {
  generateDeficitAlertToLeader,
  generateRequestEmailToLeader,
} from '../utils/emailTemplate';
import {
  calculateLeaveEndTime,
  formatHoursAndDays,
  getLocalTomorrowStr,
  projectNegativeBalance,
} from '../utils/leaveHelpers';
import { EmailPreviewModal } from './EmailPreviewModal';
import { EmployeeAuthModal } from './EmployeeAuthModal';
import { ChangePasswordModal } from './ChangePasswordModal';
import { NegativeBalanceWarningModal } from './NegativeBalanceWarningModal';
import { LeaderDeficitPopup } from './LeaderDeficitPopup';

interface Props {
  currentYear: number;
  onSubmitted?: () => void;
  onOpenGuide?: () => void;
  onOpenAdmin?: () => void;
  onOpenCalendar?: () => void;
  preselectedEmployeeId?: string;
  initialDate?: string;
}

export const LeaveApplicationForm: React.FC<Props> = ({
  currentYear,
  onSubmitted,
  onOpenGuide,
  onOpenAdmin,
  onOpenCalendar,
  preselectedEmployeeId,
  initialDate,
}) => {
  const [employees, setEmployees] = useState<Employee[]>(() => StorageService.getEmployees());
  const [employeeId, setEmployeeId] = useState(preselectedEmployeeId || '');
  const [selectedMember, setSelectedMember] = useState<Employee | null>(() => {
    const list = StorageService.getEmployees();
    return list.find((m) => m.id === preselectedEmployeeId) || null;
  });

  // Password Authentication State
  const [authenticatedId, setAuthenticatedId] = useState<string | null>(null);
  const [authTargetMember, setAuthTargetMember] = useState<Employee | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showChangePwModal, setShowChangePwModal] = useState(false);

  // Hour selection for Exhaust Leave and General Leave
  const [exhaustHours, setExhaustHours] = useState<number>(0);
  const [generalHours, setGeneralHours] = useState<number>(8);
  const totalHours = exhaustHours + generalHours;

  // Schedule & Working hours (08:30 ~ 17:30)
  const [date, setDate] = useState(() => initialDate || getLocalTomorrowStr());
  const [startTime, setStartTime] = useState<string>('08:30');
  const [reason, setReason] = useState<string>('');

  // Warning & leader deficit popup state
  const [showNegativeWarning, setShowNegativeWarning] = useState(false);
  const [sentLeaderAlerts, setSentLeaderAlerts] = useState<LeaderAlert[]>([]);
  const [showLeaderSentPopup, setShowLeaderSentPopup] = useState(false);

  // Notification popup state
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailPayload, setEmailPayload] = useState<any>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const list = StorageService.getEmployees();
    setEmployees(list);
    if (selectedMember && !list.some((m) => m.id === selectedMember.id)) {
      setSelectedMember(null);
      setEmployeeId('');
      setAuthenticatedId(null);
    }
  }, []);

  const holidayInfo = useMemo(() => (date ? getKoreanHoliday(date) : null), [date]);

  const handleEmployeeIdInput = (val: string) => {
    setEmployeeId(val);
    const found = employees.find((m) => m.id === val.trim());
    setSelectedMember(found || null);
    setErrorMessage('');
    if (found && authenticatedId !== found.id) {
      setAuthTargetMember(found);
      setShowAuthModal(true);
    }
  };

  const handleSelectChip = (member: Employee) => {
    setEmployeeId(member.id);
    setSelectedMember(member);
    setErrorMessage('');

    if (authenticatedId !== member.id) {
      setAuthTargetMember(member);
      setShowAuthModal(true);
    }
  };

  const handleAuthSuccess = (member: Employee) => {
    setAuthenticatedId(member.id);
    setSelectedMember(member);
    setEmployeeId(member.id);
    setShowAuthModal(false);
    setAuthTargetMember(null);
  };

  const isUsageUnlocked = Boolean(selectedMember && authenticatedId === selectedMember.id);

  const memberSummary = selectedMember
    ? StorageService.getEmployeeSummary(selectedMember.id, currentYear)
    : null;

  const projection = memberSummary
    ? projectNegativeBalance(memberSummary, generalHours, exhaustHours)
    : null;

  const endTime = calculateLeaveEndTime(startTime, totalHours > 0 ? totalHours : 1);

  const finalizeSubmit = (deficitConfirmed: boolean) => {
    if (!selectedMember || !memberSummary || !projection) return;

    const determinedLeaveType: LeaveType =
      exhaustHours > 0 && generalHours > 0
        ? 'COMBINED'
        : exhaustHours > 0
        ? 'EXHAUST'
        : 'GENERAL';

    const targetYear = Number(date.slice(0, 4)) || currentYear;
    const newRequestId = `REQ-${targetYear}-${Date.now().toString().slice(-4)}`;

    const newRequest: LeaveRequest = {
      id: newRequestId,
      employeeId: selectedMember.id,
      employeeName: selectedMember.name,
      employeeEmail: selectedMember.email,
      employeeRole: selectedMember.role,
      year: targetYear,
      leaveType: determinedLeaveType,
      exhaustHours,
      generalHours,
      date,
      startTime,
      endTime,
      hours: totalHours,
      reason: reason.trim() || undefined,
      status: 'PENDING',
      appliedAt: new Date().toISOString(),
      isNegativeBalance: projection.isNegative,
      negativeGeneralHours: projection.isGeneralNegative ? projection.generalAfter : undefined,
      negativeExhaustHours: projection.isExhaustNegative ? projection.exhaustAfter : undefined,
      deficitAcknowledged: deficitConfirmed ? true : undefined,
    };

    // 1. Save Request
    StorageService.addRequest(newRequest);

    // 2. Record normal web notification to team leader
    const notificationData = generateRequestEmailToLeader(newRequest);
    StorageService.addEmailLog({
      id: `WEB-NOTIF-${Date.now()}`,
      timestamp: new Date().toISOString(),
      trigger: 'REQUEST_SUBMITTED',
      from: `${selectedMember.name} (${selectedMember.id})`,
      to: `${TEAM_LEADER.name} 팀장`,
      recipientName: `${TEAM_LEADER.name} 팀장`,
      subject: `[대체휴무 결재요청] ${selectedMember.name} ${selectedMember.role} - ${date} (${totalHours}시간)${
        projection.isNegative ? ' [마이너스 발생]' : ''
      }`,
      bodyText: notificationData.bodyText,
      bodyHtml: notificationData.bodyHtml,
      requestId: newRequestId,
    });

    // 3. If negative balance & confirmed via '다음으로 넘김', push Leader Alert popup & log
    if (projection.isNegative && deficitConfirmed) {
      const leaderAlert: LeaderAlert = {
        id: `ALERT-${Date.now()}`,
        timestamp: new Date().toISOString(),
        employeeId: selectedMember.id,
        employeeName: selectedMember.name,
        employeeRole: selectedMember.role,
        requestId: newRequestId,
        leaveDate: date,
        leaveHours: totalHours,
        requestedGeneralHours: generalHours,
        requestedExhaustHours: exhaustHours,
        generalRemainingAfter: projection.generalAfter,
        exhaustRemainingAfter: projection.exhaustAfter,
        message: '팀장님과 사전 협의 완료 확인 후 마이너스 잔여 상태로 신청이 진행되었습니다.',
        acknowledged: false,
      };
      StorageService.addLeaderAlert(leaderAlert);

      const alertNotif = generateDeficitAlertToLeader(leaderAlert);
      StorageService.addEmailLog({
        id: `WEB-DEFICIT-${Date.now() + 1}`,
        timestamp: new Date().toISOString(),
        trigger: 'DEFICIT_ALERT',
        from: `${selectedMember.name} (${selectedMember.id})`,
        to: `${TEAM_LEADER.name} 팀장`,
        recipientName: `${TEAM_LEADER.name} 팀장`,
        subject: alertNotif.subject,
        bodyText: alertNotif.bodyText,
        bodyHtml: alertNotif.bodyHtml,
        requestId: newRequestId,
      });

      setSentLeaderAlerts([leaderAlert]);
      setShowLeaderSentPopup(true);
    } else {
      setEmailPayload(notificationData);
      setShowEmailModal(true);
    }

    setSubmitSuccess(true);
    setReason('');

    if (onSubmitted) {
      onSubmitted();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!date) {
      setErrorMessage('사용 일정을 선택해 주세요.');
      return;
    }

    if (!selectedMember) {
      setErrorMessage('유효한 담당자 사번을 선택하거나 입력해 주세요.');
      return;
    }

    if (!isUsageUnlocked) {
      setAuthTargetMember(selectedMember);
      setShowAuthModal(true);
      return;
    }

    if (totalHours < 1) {
      setErrorMessage('소진 대휴 또는 일반 대휴 중 최소 1시간 이상 설정해 주세요.');
      return;
    }

    // Check negative balance -> show required warning popup first
    if (projection && projection.isNegative) {
      setShowNegativeWarning(true);
      return;
    }

    finalizeSubmit(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-blue-800/40 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-blue-800/80 text-blue-200 text-xs font-semibold mb-2">
              <Calendar className="w-3.5 h-3.5" />
              <span>{currentYear}년도 연간 기준 (01.01 ~ 12.31)</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">대체 휴무 간편 신청서</h1>
            <p className="text-sm text-blue-200 mt-1">
              적립된 일반·소진 대휴에서 차감되며, 부족 시 사전 협의 경고 후{' '}
              <strong>{TEAM_LEADER.name} 팀장님</strong>께 팝업 알림이 전달됩니다.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
            {onOpenCalendar && (
              <button
                type="button"
                onClick={onOpenCalendar}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700/80 hover:bg-blue-600 text-white text-xs font-bold transition shadow-sm border border-blue-400/40"
              >
                <Calendar className="w-4 h-4 text-blue-200" />
                <span>메인 달력·현황</span>
              </button>
            )}

            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-sm border border-indigo-400/40"
              >
                <ShieldCheck className="w-4 h-4 text-indigo-200" />
                <span>관리자 모드</span>
              </button>
            )}

            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition border border-white/20"
              >
                <HelpCircle className="w-4 h-4 text-amber-300" />
                <span>규정 안내</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {submitSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between gap-3 text-emerald-900">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="text-sm font-bold">
                대체 휴무 신청 및 팀장 앞 웹 실시간 알림 전송이 완료되었습니다!
              </p>
              <p className="text-xs text-emerald-700 mt-0.5">
                승인 전에는 [내 사용 내역]에서 언제든 수정하거나 취소할 수 있습니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSubmitSuccess(false)}
            className="text-xs bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-semibold px-3 py-1.5 rounded-lg transition"
          >
            확인
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center gap-3 text-rose-900">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <p className="text-sm font-semibold">{errorMessage}</p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
      >
        {/* Step 1: 사용 일정 및 근무 시간 기준 (08:30 ~ 17:30) */}
        <div className="p-6 border-b border-slate-200 space-y-4 bg-gradient-to-b from-blue-50/40 to-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              1. 사용 일정 및 근무 시간 기준 (08:30 ~ 17:30)
            </label>
            <span className="text-[11px] font-bold text-blue-700 bg-blue-100/80 px-2.5 py-1 rounded-lg border border-blue-200">
              규정 근무 시간: 08:30 ~ 17:30 (휴게: 12:30 ~ 13:30)
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                사용 희망일 <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-2xs font-medium"
              />
              {holidayInfo && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-[11px] font-bold text-rose-700">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>법정공휴일 안내: {holidayInfo.name}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                시작 시간 선택 (근무시간 08:30 ~ 17:30)
              </label>
              <select
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-2xs font-medium"
              >
                <option value="08:30">08:30 (오전 업무 시작 / 전일 / 오전반차)</option>
                <option value="09:30">09:30</option>
                <option value="10:30">10:30</option>
                <option value="11:30">11:30</option>
                <option value="12:30">12:30 (점심시간 시작)</option>
                <option value="13:30">13:30 (오후 업무 시작 / 오후반차)</option>
                <option value="14:30">14:30</option>
                <option value="15:30">15:30 (2시간 조퇴)</option>
                <option value="16:30">16:30 (1시간 조퇴)</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-700 gap-2">
            <div>
              <span>적용 일정 및 시간대: </span>
              <strong className="text-blue-900 font-bold">
                {date} ({startTime} ~ {endTime})
              </strong>
            </div>
            <div className="text-slate-500">
              총 적용 시간: <strong className="text-blue-700 font-bold">{totalHours} 시간</strong>{' '}
              (점심시간 1시간 자동 산입 반영)
            </div>
          </div>
        </div>

        {/* Step 2: 담당자 사번 선택 / 입력 */}
        <div className="p-6 border-b border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <User className="w-4 h-4 text-blue-600" />
              2. 담당자 사번 선택 / 입력
            </label>
            <span className="text-xs text-slate-500">
              비밀번호 인증 후 적립 · 사용 · 잔여 시간이 표시됩니다
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {employees.map((member) => {
              const isSelected = selectedMember?.id === member.id;
              const isAuthed = authenticatedId === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => handleSelectChip(member)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs ring-2 ring-blue-200'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <span>{member.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      isSelected ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {member.id}
                  </span>
                  {isAuthed && <span className="text-[10px] font-black">✓</span>}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={employeeId}
            onChange={(e) => handleEmployeeIdInput(e.target.value)}
            placeholder="사번 4자리 직접 입력 (예: 1699, 2565, 2601, 2488, 2690, 1815)"
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
          />

          {selectedMember ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                    {selectedMember.name.slice(0, 1)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">
                        {selectedMember.name}
                      </span>
                      <span className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded font-semibold">
                        {selectedMember.role}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        사번: {selectedMember.id}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{selectedMember.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isUsageUnlocked ? (
                    <>
                      <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 font-medium">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                        본인 인증 완료
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowChangePwModal(true)}
                        className="inline-flex items-center gap-1 text-xs text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 font-semibold transition"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                        <span>비밀번호 변경</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTargetMember(selectedMember);
                        setShowAuthModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg font-bold shadow-xs transition"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>비밀번호 입력하고 잔여 확인</span>
                    </button>
                  )}
                </div>
              </div>

              {isUsageUnlocked && memberSummary ? (
                <div className="grid sm:grid-cols-2 gap-3 pt-1">
                  {/* 소진 대휴 */}
                  <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-900 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        소진 대휴 (연말 소멸형)
                      </span>
                      <span className="text-[10px] text-amber-700 font-semibold">
                        적립 {memberSummary.exhaustGrantedHours}h · 사용 {memberSummary.exhaustUsedHours}h
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-slate-600">현재 잔여</span>
                      <span
                        className={`text-lg font-black ${
                          memberSummary.exhaustRemainingHours < 0
                            ? 'text-rose-600'
                            : 'text-amber-950'
                        }`}
                      >
                        {formatHoursAndDays(memberSummary.exhaustRemainingHours)}
                      </span>
                    </div>
                  </div>

                  {/* 일반 대휴 */}
                  <div className="bg-indigo-50/80 border border-indigo-200 rounded-lg p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-900 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" />
                        일반 대휴 (누적 관리형)
                      </span>
                      <span className="text-[10px] text-indigo-700 font-semibold">
                        적립 {memberSummary.generalGrantedHours}h · 사용 {memberSummary.generalUsedHours}h
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-slate-600">현재 잔여</span>
                      <span
                        className={`text-lg font-black ${
                          memberSummary.generalRemainingHours < 0
                            ? 'text-rose-600'
                            : 'text-indigo-950'
                        }`}
                      >
                        {formatHoursAndDays(memberSummary.generalRemainingHours)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-white border border-slate-200 rounded-xl text-center space-y-2">
                  <Lock className="w-5 h-5 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-800">
                    비밀번호를 입력해야 {selectedMember.name}님의 적립/사용/잔여 현황을 확인하고 신청할 수 있습니다.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    (최초 비밀번호는 사번인 <strong>{selectedMember.id}</strong>입니다)
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-xs text-slate-500 text-center">
              위의 버튼을 누르거나 사번을 입력하시면 비밀번호 확인 후 잔여 시간이 표시됩니다.
            </div>
          )}
        </div>

        {/* Step 3: 대체 휴무 종류별 사용 시간 각각 선택 (프리셋 생략 유지) */}
        <div className="p-6 border-b border-slate-200 space-y-5 bg-slate-50/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <div>
              <label className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                3. 대체 휴무 종류별 사용 시간 각각 선택
              </label>
              <p className="text-xs text-slate-500 mt-0.5">
                소진 대휴와 일반 대휴의 사용 시간을 각각 독립적으로 설정하여 신청할 수 있습니다. (1시간 단위)
              </p>
            </div>
            <span className="text-[11px] font-bold text-indigo-800 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200 self-start sm:self-auto">
              1시간 단위 설정
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {/* 소진 대휴 Card */}
            <div
              className={`p-4 rounded-2xl border-2 transition ${
                exhaustHours > 0
                  ? 'border-amber-400 bg-amber-50/70 shadow-xs ring-2 ring-amber-200'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  소진 대휴 사용 시간
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-200 text-amber-900">
                  연말 소멸형
                </span>
              </div>

              {selectedMember && isUsageUnlocked && projection && memberSummary && (
                <div className="mt-1 text-[11px] font-semibold flex items-center justify-between px-2.5 py-1 rounded-lg bg-amber-100/70 text-amber-950">
                  <span>현재 잔여: {memberSummary.exhaustRemainingHours}h</span>
                  <span className={projection.exhaustAfter < 0 ? 'text-rose-600 font-black' : ''}>
                    → 신청 후 {projection.exhaustAfter}h
                  </span>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-amber-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">소진 대휴 신청 시간:</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-amber-950">{exhaustHours}</span>
                    <span className="text-xs font-bold text-amber-800">시간</span>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5 pt-1">
                  {[0, 1, 2, 4, 8].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setExhaustHours(h)}
                      className={`py-1.5 px-1 rounded-xl text-xs font-bold border transition ${
                        exhaustHours === h
                          ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                          : 'bg-white hover:bg-amber-100/80 text-slate-700 border-slate-200'
                      }`}
                    >
                      {h === 0 ? '0시간' : h === 4 ? '4h (반차)' : h === 8 ? '8h (전일)' : `${h}시간`}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                  <span>1시간 단위 직접 조정:</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setExhaustHours((prev) => Math.max(0, prev - 1))}
                      className="w-8 h-8 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-sm"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      step={1}
                      value={exhaustHours}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!isNaN(v) && v >= 0) setExhaustHours(v);
                      }}
                      className="w-14 text-center py-1 border border-slate-300 rounded-lg text-sm font-bold text-amber-950 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setExhaustHours((prev) => prev + 1)}
                      className="w-8 h-8 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-sm"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 일반 대휴 Card */}
            <div
              className={`p-4 rounded-2xl border-2 transition ${
                generalHours > 0
                  ? 'border-indigo-400 bg-indigo-50/70 shadow-xs ring-2 ring-indigo-200'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  일반 대휴 사용 시간
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-200 text-indigo-900">
                  누적 관리형
                </span>
              </div>

              {selectedMember && isUsageUnlocked && projection && memberSummary && (
                <div className="mt-1 text-[11px] font-semibold flex items-center justify-between px-2.5 py-1 rounded-lg bg-indigo-100/70 text-indigo-950">
                  <span>현재 잔여: {memberSummary.generalRemainingHours}h</span>
                  <span className={projection.generalAfter < 0 ? 'text-rose-600 font-black' : ''}>
                    → 신청 후 {projection.generalAfter}h
                  </span>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-indigo-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">일반 대휴 신청 시간:</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-indigo-950">{generalHours}</span>
                    <span className="text-xs font-bold text-indigo-800">시간</span>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5 pt-1">
                  {[0, 1, 2, 4, 8].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setGeneralHours(h)}
                      className={`py-1.5 px-1 rounded-xl text-xs font-bold border transition ${
                        generalHours === h
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white hover:bg-indigo-100/80 text-slate-700 border-slate-200'
                      }`}
                    >
                      {h === 0 ? '0시간' : h === 4 ? '4h (반차)' : h === 8 ? '8h (전일)' : `${h}시간`}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                  <span>1시간 단위 직접 조정:</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setGeneralHours((prev) => Math.max(0, prev - 1))}
                      className="w-8 h-8 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-sm"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      step={1}
                      value={generalHours}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!isNaN(v) && v >= 0) setGeneralHours(v);
                      }}
                      className="w-14 text-center py-1 border border-slate-300 rounded-lg text-sm font-bold text-indigo-950 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setGeneralHours((prev) => prev + 1)}
                      className="w-8 h-8 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-sm"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Reason Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              신청 사유 (선택)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="예: 개인 일정, 병원 진료, 휴일 근무 대체 휴식 등"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          {/* Real-time Combined Summary + Negative Warning Preview */}
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              totalHours === 0
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : isUsageUnlocked && projection?.isNegative
                ? 'bg-rose-50 border-rose-300 text-rose-950'
                : 'bg-blue-50/80 border-blue-200 text-blue-950'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold">총 신청 사용 시간:</span>
                <span className="text-xl font-black">{totalHours} 시간</span>
                {totalHours > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-200 text-blue-900">
                    {exhaustHours > 0 && generalHours > 0
                      ? '복합 분할 사용'
                      : exhaustHours > 0
                      ? '소진 대휴 단독'
                      : '일반 대휴 단독'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1">
                구성: <strong>소진 대휴 {exhaustHours}시간</strong> +{' '}
                <strong>일반 대휴 {generalHours}시간</strong>
              </p>
            </div>

            {totalHours === 0 ? (
              <span className="text-xs font-bold text-rose-600">
                소진 대휴 또는 일반 대휴 중 최소 1시간 이상 선택해주세요.
              </span>
            ) : isUsageUnlocked && projection?.isNegative ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-white px-3 py-1.5 rounded-lg border border-rose-300">
                <AlertTriangle className="w-3.5 h-3.5" />
                잔여 부족 (신청 시 사전 협의 경고창 표시)
              </span>
            ) : (
              <span className="text-xs font-bold text-emerald-700 bg-white px-3 py-1.5 rounded-lg border border-emerald-200">
                ✓ 총 {totalHours}시간 정상 적용됨
              </span>
            )}
          </div>
        </div>

        {/* Step 4: Submit */}
        <div className="p-6 bg-slate-50/70 space-y-4">
          <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-xl flex items-start gap-3 text-xs text-blue-900">
            <Bell className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-bold">사내 웹 실시간 알림 시스템 (외부 메일 발송 없음)</span>
              <p className="text-blue-800">
                신청 즉시 <strong>{TEAM_LEADER.name} 팀장님</strong> 대시보드에 결재 요청 알람이 등록되며, 승인 전에는 [내 사용 내역]에서 수정 가능합니다.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={totalHours < 1 || !selectedMember}
              className={`px-8 py-3 rounded-xl text-sm font-bold shadow-md transition flex items-center gap-2 ${
                totalHours < 1 || !selectedMember
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                  : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer hover:shadow-lg'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>대체 휴무 신청 및 팀장 웹 알림 전송</span>
            </button>
          </div>
        </div>
      </form>

      {/* Modals */}
      {authTargetMember && (
        <EmployeeAuthModal
          isOpen={showAuthModal}
          onClose={() => {
            setShowAuthModal(false);
            setAuthTargetMember(null);
          }}
          employee={authTargetMember}
          onSuccess={handleAuthSuccess}
        />
      )}

      {selectedMember && (
        <ChangePasswordModal
          isOpen={showChangePwModal}
          onClose={() => setShowChangePwModal(false)}
          employee={selectedMember}
          onChanged={() => setShowChangePwModal(false)}
        />
      )}

      {selectedMember && memberSummary && projection && (
        <NegativeBalanceWarningModal
          isOpen={showNegativeWarning}
          onCancel={() => setShowNegativeWarning(false)}
          onProceed={() => {
            setShowNegativeWarning(false);
            finalizeSubmit(true);
          }}
          employeeName={selectedMember.name}
          leaveDate={date}
          currentGeneralRemaining={memberSummary.generalRemainingHours}
          requestedGeneralHours={generalHours}
          generalAfter={projection.generalAfter}
          currentExhaustRemaining={memberSummary.exhaustRemainingHours}
          requestedExhaustHours={exhaustHours}
          exhaustAfter={projection.exhaustAfter}
          actionLabel="다음으로 넘김"
        />
      )}

      <LeaderDeficitPopup
        isOpen={showLeaderSentPopup}
        alerts={sentLeaderAlerts}
        mode="SENT_CONFIRM"
        onClose={() => setShowLeaderSentPopup(false)}
      />

      <EmailPreviewModal
        isOpen={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        payload={emailPayload}
        modeText="팀장 앞 웹 실시간 결재 알림 등록 완료"
      />
    </div>
  );
};
