/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileEdit,
  KeyRound,
  Lock,
  Send,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import { Employee, HolidayWorkRecord } from '../types/leave';
import { TEAM_LEADER } from '../data/team';
import { StorageService } from '../services/storage';
import {
  HOLIDAY_WORK_EXHAUST_HOURS,
  HOLIDAY_WORK_GENERAL_HOURS,
  checkHolidayWorkDate,
  formatHoursAndDays,
  formatHoursAsDays,
  getLocalTodayStr,
} from '../utils/leaveHelpers';
import { generateHolidayWorkEmailToLeader } from '../utils/emailTemplate';
import { EmployeeAuthModal } from './EmployeeAuthModal';
import { ChangePasswordModal } from './ChangePasswordModal';
import { EmailPreviewModal } from './EmailPreviewModal';

interface Props {
  currentYear: number;
  preselectedEmployeeId?: string;
  initialDate?: string;
  onSubmitted?: () => void;
  onOpenMyLeaves?: () => void;
  onOpenCalendar?: () => void;
}

export const HolidayWorkForm: React.FC<Props> = ({
  currentYear,
  preselectedEmployeeId,
  initialDate,
  onSubmitted,
  onOpenMyLeaves,
  onOpenCalendar,
}) => {
  const [employees] = useState<Employee[]>(() => StorageService.getEmployees());
  const [employeeId, setEmployeeId] = useState(preselectedEmployeeId || '');
  const [selectedMember, setSelectedMember] = useState<Employee | null>(() => {
    const list = StorageService.getEmployees();
    return list.find((m) => m.id === preselectedEmployeeId) || null;
  });

  // Authentication state
  const [authenticatedId, setAuthenticatedId] = useState<string | null>(null);
  const [authTargetMember, setAuthTargetMember] = useState<Employee | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showChangePwModal, setShowChangePwModal] = useState(false);

  // Holiday work inputs
  const [workDate, setWorkDate] = useState<string>(() => initialDate || getLocalTodayStr());
  const [reason, setReason] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);
  const [lastRecord, setLastRecord] = useState<HolidayWorkRecord | null>(null);

  // Web notification preview modal
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [notifPayload, setNotifPayload] = useState<any>(null);

  const isUnlocked = Boolean(selectedMember && authenticatedId === selectedMember.id);

  // Eligibility check for selected date
  const dateEligibility = useMemo(() => checkHolidayWorkDate(workDate), [workDate]);

  // Duplicate check (exclude REJECTED / CANCELLED)
  const existingDuplicate = useMemo(() => {
    if (!selectedMember || !workDate) return null;
    return (
      StorageService.getHolidayWorks().find(
        (w) =>
          w.employeeId === selectedMember.id &&
          w.workDate === workDate &&
          w.status !== 'REJECTED' &&
          w.status !== 'CANCELLED'
      ) || null
    );
  }, [selectedMember, workDate, submitSuccess]);

  const memberSummary = selectedMember
    ? StorageService.getEmployeeSummary(selectedMember.id, currentYear)
    : null;

  const handleSelectMember = (member: Employee) => {
    setEmployeeId(member.id);
    setSelectedMember(member);
    setErrorMessage('');
    if (authenticatedId !== member.id) {
      setAuthTargetMember(member);
      setShowAuthModal(true);
    }
  };

  const handleEmployeeIdInput = (val: string) => {
    setEmployeeId(val);
    setErrorMessage('');
    const found = employees.find((m) => m.id === val.trim());
    setSelectedMember(found || null);
    if (found && authenticatedId !== found.id) {
      setAuthTargetMember(found);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedMember) {
      setErrorMessage('담당자를 선택하거나 사번을 입력해 주세요.');
      return;
    }

    if (!isUnlocked) {
      setAuthTargetMember(selectedMember);
      setShowAuthModal(true);
      return;
    }

    if (!dateEligibility.eligible || !dateEligibility.dayType) {
      setErrorMessage(
        '대한민국 법정공휴일, 토요일 또는 일요일만 대체휴무 발생 근무일로 등록할 수 있습니다.'
      );
      return;
    }

    if (existingDuplicate) {
      setErrorMessage(
        `${workDate}은(는) 이미 등록된 휴일/토·일요일 근무 내역(${
          existingDuplicate.status === 'APPROVED' ? '승인 완료' : '결재 대기'
        })이 있습니다.`
      );
      return;
    }

    const workYear = Number(workDate.slice(0, 4)) || currentYear;
    const newId = `HW-${workYear}-${Date.now().toString().slice(-4)}`;

    const record: HolidayWorkRecord = {
      id: newId,
      employeeId: selectedMember.id,
      employeeName: selectedMember.name,
      employeeEmail: selectedMember.email,
      employeeRole: selectedMember.role,
      year: workYear,
      workDate,
      dayType: dateEligibility.dayType,
      holidayName: dateEligibility.holidayName,
      generalEarnedHours: HOLIDAY_WORK_GENERAL_HOURS,
      exhaustEarnedHours: HOLIDAY_WORK_EXHAUST_HOURS,
      reason: reason.trim() || `${dateEligibility.label} 근무`,
      status: 'PENDING',
      appliedAt: new Date().toISOString(),
    };

    StorageService.addHolidayWork(record);

    const payload = generateHolidayWorkEmailToLeader(record);
    StorageService.addEmailLog({
      id: `WEB-HW-${Date.now()}`,
      timestamp: new Date().toISOString(),
      trigger: 'HOLIDAY_WORK_SUBMITTED',
      from: `${selectedMember.name} (${selectedMember.id})`,
      to: `${TEAM_LEADER.name} 팀장`,
      recipientName: `${TEAM_LEADER.name} 팀장`,
      subject: payload.subject,
      bodyText: payload.bodyText,
      bodyHtml: payload.bodyHtml,
      requestId: newId,
    });

    setLastRecord(record);
    setNotifPayload(payload);
    setShowNotifModal(true);
    setSubmitSuccess(true);
    setReason('');

    if (onSubmitted) onSubmitted();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-emerald-800/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-800/80 text-emerald-200 text-xs font-semibold mb-2">
              <CalendarPlus className="w-3.5 h-3.5" />
              <span>법정공휴일 · 토·일요일 근무 대휴 적립 등록</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              휴일 / 토·일요일 근무 등록 (대체휴무 자동 생성)
            </h1>
            <p className="text-sm text-emerald-100 mt-1">
              대한민국 법정공휴일, 토요일, 일요일 근무 시 <strong>일반 대휴 1일(8시간)</strong>과{' '}
              <strong>소진 대휴 0.5일(4시간)</strong>이 자동으로 적립 요청됩니다.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
            {onOpenCalendar && (
              <button
                type="button"
                onClick={onOpenCalendar}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition"
              >
                메인 현황 보기
              </button>
            )}
            {onOpenMyLeaves && (
              <button
                type="button"
                onClick={onOpenMyLeaves}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-sm"
              >
                <FileEdit className="w-3.5 h-3.5" />
                <span>내 내역 / 승인전 수정</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Success Banner */}
      {submitSuccess && lastRecord && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-emerald-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <p className="text-sm font-bold">
                {lastRecord.workDate} 휴일/토·일요일 근무가 등록되어 팀장 승인 대기 중입니다.
              </p>
              <p className="text-emerald-800">
                승인 완료 시 <strong>일반 대휴 +{lastRecord.generalEarnedHours}시간(1일)</strong> 및{' '}
                <strong>소진 대휴 +{lastRecord.exhaustEarnedHours}시간(0.5일)</strong>이 누적 적립됩니다.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenMyLeaves && (
              <button
                type="button"
                onClick={onOpenMyLeaves}
                className="text-xs bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-3 py-1.5 rounded-lg transition"
              >
                수정/내역 확인
              </button>
            )}
            <button
              type="button"
              onClick={() => setSubmitSuccess(false)}
              className="text-xs bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold px-3 py-1.5 rounded-lg transition"
            >
              닫기
            </button>
          </div>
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
        {/* Step 1: Employee Login / Authentication */}
        <div className="p-6 border-b border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600" />
              1. 개별 담당자 로그인 (사번 선택 / 비밀번호 인증)
            </label>
            <span className="text-xs text-slate-500">최초 비밀번호는 본인 사번과 동일합니다</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {employees.map((member) => {
              const isSelected = selectedMember?.id === member.id;
              const isAuthed = authenticatedId === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => handleSelectMember(member)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    isSelected
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs ring-2 ring-emerald-200'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <span>{member.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      isSelected ? 'bg-emerald-700 text-emerald-100' : 'bg-slate-200 text-slate-600'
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
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50"
          />

          {selectedMember && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm">
                    {selectedMember.name.slice(0, 1)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">
                        {selectedMember.name}
                      </span>
                      <span className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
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
                  {isUnlocked ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 font-bold">
                        <UserCheck className="w-3.5 h-3.5" />
                        인증 완료
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowChangePwModal(true)}
                        className="inline-flex items-center gap-1 text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 font-semibold transition"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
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
                      className="inline-flex items-center gap-1.5 text-xs text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg font-bold transition"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>로그인 (비밀번호 입력)</span>
                    </button>
                  )}
                </div>
              </div>

              {isUnlocked && memberSummary ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg p-3 space-y-1">
                    <div className="flex items-center justify-between font-bold text-indigo-950">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" />
                        일반 대휴 누적 현황 ({currentYear})
                      </span>
                      <span className="text-[10px] text-indigo-700">근무 1회 +8h (1일)</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600 pt-1">
                      <span>적립 {memberSummary.generalGrantedHours}h</span>
                      <span>사용 {memberSummary.generalUsedHours}h</span>
                      <span
                        className={`font-black ${
                          memberSummary.generalRemainingHours < 0
                            ? 'text-rose-600'
                            : 'text-indigo-900'
                        }`}
                      >
                        잔여 {formatHoursAndDays(memberSummary.generalRemainingHours)}
                      </span>
                    </div>
                  </div>

                  <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3 space-y-1">
                    <div className="flex items-center justify-between font-bold text-amber-950">
                      <span className="flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        소진 대휴 누적 현황 ({currentYear})
                      </span>
                      <span className="text-[10px] text-amber-700">근무 1회 +4h (0.5일)</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600 pt-1">
                      <span>적립 {memberSummary.exhaustGrantedHours}h</span>
                      <span>사용 {memberSummary.exhaustUsedHours}h</span>
                      <span
                        className={`font-black ${
                          memberSummary.exhaustRemainingHours < 0
                            ? 'text-rose-600'
                            : 'text-amber-900'
                        }`}
                      >
                        잔여 {formatHoursAndDays(memberSummary.exhaustRemainingHours)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-3 text-xs text-slate-500">
                  비밀번호 인증 후 휴일/토·일요일 근무를 등록할 수 있습니다.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 2: Select Holiday / Weekend Date */}
        <div className="p-6 border-b border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              2. 근무일 선택 (대한민국 법정공휴일 · 토요일 · 일요일 기준)
            </label>
            <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
              평일(월~금)은 자동 적립 대상 제외
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                근무 일자 <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={workDate}
                onChange={(e) => {
                  setWorkDate(e.target.value);
                  setErrorMessage('');
                }}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
              />
            </div>

            {/* Real-time Eligibility Badge */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                근무일 판별 결과
              </span>
              <div
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                  dateEligibility.eligible
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {dateEligibility.eligible ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{dateEligibility.label}</span>
              </div>
            </div>
          </div>

          {existingDuplicate && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                이미 {workDate}에 등록된 근무 내역(
                <strong>
                  {existingDuplicate.status === 'APPROVED' ? '승인 완료' : '결재 대기'}
                </strong>
                )이 존재합니다. 수정이 필요하면 [내 사용 내역]에서 수정해 주세요.
              </span>
            </div>
          )}

          {/* Auto-generated Leave Preview */}
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <div
              className={`rounded-xl p-4 border-2 ${
                dateEligibility.eligible
                  ? 'border-indigo-300 bg-indigo-50/70'
                  : 'border-slate-200 bg-slate-50 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-900">일반 대휴 자동 발생</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-200 text-indigo-900">
                  누적 적립
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-indigo-950">
                  +{HOLIDAY_WORK_GENERAL_HOURS}시간
                </span>
                <span className="text-sm font-bold text-indigo-700">
                  ({formatHoursAsDays(HOLIDAY_WORK_GENERAL_HOURS)})
                </span>
              </div>
            </div>

            <div
              className={`rounded-xl p-4 border-2 ${
                dateEligibility.eligible
                  ? 'border-amber-300 bg-amber-50/70'
                  : 'border-slate-200 bg-slate-50 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900">소진 대휴 자동 발생</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-900">
                  연말 소멸형
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-amber-950">
                  +{HOLIDAY_WORK_EXHAUST_HOURS}시간
                </span>
                <span className="text-sm font-bold text-amber-700">
                  ({formatHoursAsDays(HOLIDAY_WORK_EXHAUST_HOURS)})
                </span>
              </div>
            </div>
          </div>

          {/* Reason / Work description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              근무 내용 / 사유
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="예: 정기 점검 및 시스템 배포 대응, 주말 장애 지원 등"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="p-6 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            등록 후 팀장({TEAM_LEADER.name} 팀장) 승인 시 대휴가 누적 적립되며, <strong>승인 전에는 언제든 수정/취소</strong>할 수 있습니다.
          </p>
          <button
            type="submit"
            disabled={!selectedMember || !isUnlocked || !dateEligibility.eligible || Boolean(existingDuplicate)}
            className={`px-7 py-3 rounded-xl text-sm font-bold shadow-md transition flex items-center justify-center gap-2 shrink-0 ${
              !selectedMember || !isUnlocked || !dateEligibility.eligible || Boolean(existingDuplicate)
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>근무 등록 및 대휴 적립 요청</span>
          </button>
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

      <EmailPreviewModal
        isOpen={showNotifModal}
        onClose={() => setShowNotifModal(false)}
        payload={notifPayload}
        modeText="팀장 앞 휴일/토·일요일 근무 적립 요청 알림 등록 완료"
      />
    </div>
  );
};
