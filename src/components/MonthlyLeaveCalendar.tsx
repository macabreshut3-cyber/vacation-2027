/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Filter,
  Info,
  Layers,
  Search,
  Sparkles,
  User,
  Users,
  X,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Briefcase,
} from 'lucide-react';
import { LeaveRequest, Employee, HolidayWorkRecord } from '../types/leave';
import { StorageService } from '../services/storage';
import { getKoreanHoliday, getKoreanHolidaysForMonth, PublicHoliday } from '../data/holidays';
import { checkHolidayWorkDate, getHolidayWorkDayLabel } from '../utils/leaveHelpers';

interface Props {
  currentYear: number;
  onSelectEmployee?: (employeeId: string) => void;
  onRequestLeaveClick?: (dateString?: string) => void;
  onRegisterWorkClick?: (dateString?: string) => void;
}

export const MonthlyLeaveCalendar: React.FC<Props> = ({
  currentYear,
  onSelectEmployee,
  onRequestLeaveClick,
  onRegisterWorkClick,
}) => {
  // Default to current month if in selected year, otherwise January of selected year
  const [baseDate, setBaseDate] = useState(() => {
    const now = new Date();
    const initialMonth = now.getFullYear() === currentYear ? now.getMonth() : 0;
    return new Date(currentYear, initialMonth, 1);
  });

  useEffect(() => {
    setBaseDate((prev) =>
      prev.getFullYear() === currentYear ? prev : new Date(currentYear, prev.getMonth(), 1)
    );
  }, [currentYear]);

  const [viewMode, setViewMode] = useState<'DUAL' | 'CURRENT' | 'NEXT'>('DUAL');
  const [filterEmployeeId, setFilterEmployeeId] = useState<string>('ALL');
  const [filterLeaveType, setFilterLeaveType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL'); // 'ALL' | 'APPROVED' | 'PENDING'
  const [selectedDayDetails, setSelectedDayDetails] = useState<{
    dateStr: string;
    requests: LeaveRequest[];
    works: HolidayWorkRecord[];
    holiday?: PublicHoliday;
  } | null>(null);

  const employees = StorageService.getEmployees();
  const allRequests = StorageService.getRequests();
  const allHolidayWorks = StorageService.getHolidayWorks();

  // Next month date calculation
  const nextMonthDate = useMemo(() => {
    return new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 1);
  }, [baseDate]);

  // Navigate months
  const handleShiftMonths = (offset: number) => {
    setBaseDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
  };

  const handleResetToToday = () => {
    const now = new Date();
    const targetMonth = now.getFullYear() === currentYear ? now.getMonth() : 0;
    setBaseDate(new Date(currentYear, targetMonth, 1));
  };

  // Helper to format date YYYY-MM-DD
  const formatDateKey = (year: number, month: number, day: number) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
  };

  // Filter requests
  const filteredRequests = useMemo(() => {
    if (filterLeaveType === 'WORK') return [];
    return allRequests.filter((r) => {
      if ((r.status === 'CANCELLED' || r.status === 'REJECTED') && filterStatus !== 'ALL') return false;
      if (filterEmployeeId !== 'ALL' && r.employeeId !== filterEmployeeId) return false;
      if (filterLeaveType !== 'ALL' && filterLeaveType !== 'LEAVE_ALL' && r.leaveType !== filterLeaveType) {
        return false;
      }
      if (filterStatus === 'APPROVED' && r.status !== 'APPROVED') return false;
      if (filterStatus === 'PENDING' && r.status !== 'PENDING') return false;
      return true;
    });
  }, [allRequests, filterEmployeeId, filterLeaveType, filterStatus]);

  // Filter holiday/weekend work records
  const filteredHolidayWorks = useMemo(() => {
    if (filterLeaveType !== 'ALL' && filterLeaveType !== 'WORK') return [];
    return allHolidayWorks.filter((w) => {
      if ((w.status === 'CANCELLED' || w.status === 'REJECTED') && filterStatus !== 'ALL') return false;
      if (filterEmployeeId !== 'ALL' && w.employeeId !== filterEmployeeId) return false;
      if (filterStatus === 'APPROVED' && w.status !== 'APPROVED') return false;
      if (filterStatus === 'PENDING' && w.status !== 'PENDING') return false;
      return true;
    });
  }, [allHolidayWorks, filterEmployeeId, filterLeaveType, filterStatus]);

  // Group requests by date string
  const requestsByDate = useMemo(() => {
    const map: Record<string, LeaveRequest[]> = {};
    filteredRequests.forEach((req) => {
      if (!map[req.date]) {
        map[req.date] = [];
      }
      map[req.date].push(req);
    });
    return map;
  }, [filteredRequests]);

  // Group holiday/weekend works by date string
  const worksByDate = useMemo(() => {
    const map: Record<string, HolidayWorkRecord[]> = {};
    filteredHolidayWorks.forEach((work) => {
      if (!map[work.workDate]) {
        map[work.workDate] = [];
      }
      map[work.workDate].push(work);
    });
    return map;
  }, [filteredHolidayWorks]);

  // Statistics for Current & Next Month
  const currentMonthStats = useMemo(() => {
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const list = filteredRequests.filter(
      (r) => r.date.startsWith(prefix) && r.status !== 'CANCELLED' && r.status !== 'REJECTED'
    );
    const workList = filteredHolidayWorks.filter(
      (w) => w.workDate.startsWith(prefix) && w.status !== 'CANCELLED' && w.status !== 'REJECTED'
    );
    const totalHours = list.reduce((acc, r) => acc + r.hours, 0);
    const approvedCount = list.filter((r) => r.status === 'APPROVED').length;
    return { count: list.length, totalHours, approvedCount, workCount: workList.length };
  }, [baseDate, filteredRequests, filteredHolidayWorks]);

  const nextMonthStats = useMemo(() => {
    const year = nextMonthDate.getFullYear();
    const month = nextMonthDate.getMonth();
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const list = filteredRequests.filter(
      (r) => r.date.startsWith(prefix) && r.status !== 'CANCELLED' && r.status !== 'REJECTED'
    );
    const workList = filteredHolidayWorks.filter(
      (w) => w.workDate.startsWith(prefix) && w.status !== 'CANCELLED' && w.status !== 'REJECTED'
    );
    const totalHours = list.reduce((acc, r) => acc + r.hours, 0);
    const approvedCount = list.filter((r) => r.status === 'APPROVED').length;
    return { count: list.length, totalHours, approvedCount, workCount: workList.length };
  }, [nextMonthDate, filteredRequests, filteredHolidayWorks]);

  // Render Single Month Grid
  const renderMonthCalendar = (dateObj: Date, isNextMonth: boolean = false) => {
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth();
    const monthTitle = `${year}년 ${month + 1}월`;
    const tagLabel = isNextMonth ? '익월' : '당월';

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate();

    // Previous month filler days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    const prevDays = [];
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      prevDays.push(prevMonthLastDay - i);
    }

    const currentDays = [];
    for (let i = 1; i <= totalDaysInMonth; i++) {
      currentDays.push(i);
    }

    // Next month filler days to complete grid (multiples of 7)
    const totalSlots = prevDays.length + currentDays.length;
    const remainingSlots = (7 - (totalSlots % 7)) % 7;
    const nextDays = [];
    for (let i = 1; i <= remainingSlots; i++) {
      nextDays.push(i);
    }

    const now = new Date();
    const todayStr = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
    const monthHolidays = getKoreanHolidaysForMonth(year, month);

    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
        {/* Month Header Banner */}
        <div className={`px-5 py-3.5 flex items-center justify-between border-b ${
          isNextMonth ? 'bg-indigo-900/90 text-white border-indigo-800' : 'bg-slate-900 text-white border-slate-800'
        }`}>
          <div className="flex items-center gap-2.5">
            <CalendarIcon className="w-4 h-4 text-blue-400" />
            <h3 className="font-bold text-base tracking-tight">{monthTitle}</h3>
            <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${
              isNextMonth ? 'bg-indigo-700 text-indigo-100 border border-indigo-500' : 'bg-blue-600 text-white'
            }`}>
              {tagLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-300 font-medium">
              {filterLeaveType !== 'WORK' && (
                <>
                  휴무 <strong>{isNextMonth ? nextMonthStats.count : currentMonthStats.count}</strong>건
                  ({isNextMonth ? nextMonthStats.totalHours : currentMonthStats.totalHours}h)
                </>
              )}
              {filterLeaveType === 'ALL' && (isNextMonth ? nextMonthStats.workCount : currentMonthStats.workCount) > 0 && (
                <span className="mx-1.5 text-slate-500">·</span>
              )}
              {(filterLeaveType === 'WORK' ||
                (isNextMonth ? nextMonthStats.workCount : currentMonthStats.workCount) > 0) && (
                <span className="text-emerald-300 font-semibold">
                  근무 <strong>{isNextMonth ? nextMonthStats.workCount : currentMonthStats.workCount}</strong>건
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Days of Week Header */}
        <div className="grid grid-cols-7 text-center py-2 text-xs font-bold border-b border-slate-200 bg-slate-50 text-slate-600">
          <div className="text-rose-600">일</div>
          <div>월</div>
          <div>화</div>
          <div>수</div>
          <div>목</div>
          <div>금</div>
          <div className="text-blue-600">토</div>
        </div>

        {/* Calendar Day Grid */}
        <div className="grid grid-cols-7 flex-1 auto-rows-fr divide-x divide-y divide-slate-100 bg-slate-50/40 text-xs">
          {/* Previous Month Filler */}
          {prevDays.map((d, idx) => (
            <div key={`prev-${idx}`} className="p-2 min-h-[96px] bg-slate-100/50 text-slate-300 select-none">
              <span className="font-medium text-[11px]">{d}</span>
            </div>
          ))}

          {/* Current Month Active Days */}
          {currentDays.map((d) => {
            const dateKey = formatDateKey(year, month, d);
            const dayRequests = requestsByDate[dateKey] || [];
            const dayWorks = worksByDate[dateKey] || [];
            const holiday = getKoreanHoliday(dateKey);
            const dayOfWeek = new Date(year, month, d).getDay();
            const isSunday = dayOfWeek === 0;
            const isSaturday = dayOfWeek === 6;
            const isHoliday = Boolean(holiday);
            const isWorkEligible = isHoliday || isSaturday || isSunday;
            const isToday = dateKey === todayStr;

            return (
              <div
                key={dateKey}
                onClick={() => {
                  if (dayRequests.length > 0 || dayWorks.length > 0 || holiday) {
                    setSelectedDayDetails({
                      dateStr: dateKey,
                      requests: dayRequests,
                      works: dayWorks,
                      holiday,
                    });
                  } else if (isWorkEligible && onRegisterWorkClick) {
                    setSelectedDayDetails({
                      dateStr: dateKey,
                      requests: [],
                      works: [],
                      holiday,
                    });
                  } else if (onRequestLeaveClick) {
                    onRequestLeaveClick(dateKey);
                  }
                }}
                title={holiday ? `${holiday.name} (대한민국 법정공휴일)` : undefined}
                className={`p-1.5 sm:p-2 min-h-[105px] transition group relative flex flex-col justify-between cursor-pointer ${
                  isToday
                    ? 'bg-blue-50/70 border border-blue-400/80 shadow-2xs'
                    : isHoliday
                    ? 'bg-rose-50/60 hover:bg-rose-100/60'
                    : dayRequests.length > 0
                    ? 'bg-amber-50/20 hover:bg-amber-50/50'
                    : dayWorks.length > 0
                    ? 'bg-emerald-50/30 hover:bg-emerald-50/60'
                    : 'bg-white hover:bg-slate-50/90'
                }`}
              >
                {/* Day Top Bar */}
                <div className="space-y-0.5 mb-1">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <span
                        className={`inline-flex items-center justify-center font-bold text-xs shrink-0 ${
                          isToday
                            ? isHoliday
                              ? 'w-5 h-5 rounded-full bg-rose-600 text-white shadow-xs'
                              : 'w-5 h-5 rounded-full bg-blue-600 text-white shadow-xs'
                            : isHoliday || isSunday
                            ? 'text-rose-600 font-extrabold'
                            : isSaturday
                            ? 'text-blue-600 font-extrabold'
                            : 'text-slate-700'
                        }`}
                      >
                        {d}
                      </span>
                      {isToday && (
                        <span className={`text-[9px] font-black px-1 py-0.2 rounded shrink-0 ${
                          isHoliday ? 'text-rose-700 bg-rose-100' : 'text-blue-700 bg-blue-100'
                        }`}>
                          오늘
                        </span>
                      )}
                    </div>

                    {(dayRequests.length > 0 || dayWorks.length > 0) && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        {dayWorks.length > 0 && (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 px-1 py-0.2 rounded-full">
                            근{dayWorks.length}
                          </span>
                        )}
                        {dayRequests.length > 0 && (
                          <span className="text-[9px] font-bold text-slate-600 bg-slate-100 px-1 py-0.2 rounded-full">
                            {dayWorks.length > 0 ? `휴${dayRequests.length}` : `${dayRequests.length}명`}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {holiday && (
                    <div
                      className="text-[10px] font-bold text-rose-600 bg-rose-100/80 border border-rose-200/80 rounded px-1 py-0.2 leading-tight truncate"
                      title={holiday.name}
                    >
                      {holiday.name}
                    </div>
                  )}
                </div>

                {/* Day Leaves & Work Days Badges List */}
                <div className="space-y-1 flex-1 overflow-y-auto max-h-[85px] no-scrollbar">
                  {dayWorks.map((work) => {
                    const isApproved = work.status === 'APPROVED';
                    const isPending = work.status === 'PENDING';
                    const isInactive = work.status === 'CANCELLED' || work.status === 'REJECTED';
                    const dayLabel = getHolidayWorkDayLabel(work);

                    return (
                      <div
                        key={`work-${work.id}`}
                        title={`${work.employeeName} (${work.employeeRole}) - 근무일 [${dayLabel}] 적립: 일반 +${work.generalEarnedHours}h / 소진 +${work.exhaustEarnedHours}h${work.reason ? ` (${work.reason})` : ''} [${
                          isApproved ? '승인' : isPending ? '대기' : work.status === 'REJECTED' ? '반려' : '취소'
                        }]`}
                        className={`px-1.5 py-0.8 rounded text-[10px] border border-emerald-300 bg-emerald-50 text-emerald-900 font-medium flex items-center justify-between gap-1 transition ${
                          isInactive ? 'opacity-50 line-through' : ''
                        }`}
                      >
                        <div className="truncate flex items-center gap-0.5">
                          <span className="text-[8px] font-black px-0.5 rounded bg-emerald-600 text-white shrink-0">
                            근무
                          </span>
                          <span className="font-bold truncate">{work.employeeName}</span>
                        </div>
                        <div className="shrink-0">
                          {isApproved ? (
                            <span className="text-emerald-700 font-bold text-[9px]">승인</span>
                          ) : isPending ? (
                            <span className="text-amber-700 font-bold text-[9px]">대기</span>
                          ) : work.status === 'REJECTED' ? (
                            <span className="text-rose-600 font-bold text-[9px]">반려</span>
                          ) : (
                            <span className="text-slate-500 text-[9px]">취소</span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {dayRequests.map((req) => {
                    const isApproved = req.status === 'APPROVED';
                    const isPending = req.status === 'PENDING';
                    const isInactive = req.status === 'CANCELLED' || req.status === 'REJECTED';

                    const badgeColor =
                      req.leaveType === 'EXHAUST'
                        ? 'bg-amber-100 border-amber-300 text-amber-900'
                        : req.leaveType === 'COMBINED'
                        ? 'bg-purple-100 border-purple-300 text-purple-900'
                        : 'bg-indigo-100 border-indigo-300 text-indigo-900';

                    return (
                      <div
                        key={req.id}
                        title={`${req.employeeName} (${req.employeeRole}) - ${
                          req.leaveType === 'EXHAUST' ? '소진대휴' : req.leaveType === 'COMBINED' ? '복합대휴' : '일반대휴'
                        } ${req.hours}시간 [${
                          isApproved ? '승인' : isPending ? '대기' : req.status === 'REJECTED' ? '반려' : '취소'
                        }]`}
                        className={`px-1.5 py-0.8 rounded text-[10px] border font-medium flex items-center justify-between gap-1 transition ${badgeColor} ${
                          isInactive ? 'opacity-50 line-through' : ''
                        }`}
                      >
                        <div className="truncate flex items-center gap-1">
                          <span className="font-bold">{req.employeeName}</span>
                          <span className="text-[9px] opacity-80">{req.hours}h</span>
                        </div>

                        <div className="shrink-0">
                          {isApproved ? (
                            <span className="text-emerald-700 font-bold text-[9px]">승인</span>
                          ) : isPending ? (
                            <span className="text-amber-700 font-bold text-[9px]">대기</span>
                          ) : req.status === 'REJECTED' ? (
                            <span className="text-rose-600 font-bold text-[9px]">반려</span>
                          ) : (
                            <span className="text-slate-500 text-[9px]">취소</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Hover Add prompt when empty */}
                {dayRequests.length === 0 && dayWorks.length === 0 && !isHoliday && (
                  <div className="opacity-0 group-hover:opacity-100 text-[10px] text-slate-400 text-center py-1 transition">
                    {isWorkEligible && onRegisterWorkClick ? '+ 근무·휴무' : '+ 일정 신청'}
                  </div>
                )}
              </div>
            );
          })}

          {/* Next Month Filler */}
          {nextDays.map((d, idx) => (
            <div key={`next-${idx}`} className="p-2 min-h-[96px] bg-slate-100/50 text-slate-300 select-none">
              <span className="font-medium text-[11px]">{d}</span>
            </div>
          ))}
        </div>

        {/* Monthly Statutory Public Holidays Summary */}
        <div className="px-4 py-2.5 bg-rose-50/40 border-t border-rose-100 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold text-rose-700 shrink-0">
            법정공휴일 ({monthHolidays.length}일):
          </span>
          {monthHolidays.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {monthHolidays.map((h) => {
                const [, mm, dd] = h.date.split('-');
                return (
                  <span
                    key={h.date}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-rose-200 text-rose-600 font-semibold"
                  >
                    <span className="font-bold">{Number(mm)}/{Number(dd)}</span>
                    <span>{h.name}</span>
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="text-slate-400">해당 월 법정공휴일 없음</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Banner & Filter Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        {/* Title and Month Stepper */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-xs">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-lg text-slate-900 tracking-tight">
                  당월 + 익월 팀원 대체 휴무 · 근무일 현황 달력
                </span>
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
                  2개월 통합 보기
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                당월과 익월의 대체 휴무 사용 일정과 휴일·주말 근무일을 한눈에 확인하고 업무 공백을 조율하세요.
              </p>
            </div>
          </div>

          {/* Month Stepper & View Switcher */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            {/* View Mode Switcher */}
            <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs font-bold text-slate-600">
              <button
                onClick={() => setViewMode('DUAL')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'DUAL' ? 'bg-white text-blue-700 shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                당월 + 익월 (나란히)
              </button>
              <button
                onClick={() => setViewMode('CURRENT')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'CURRENT' ? 'bg-white text-blue-700 shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                당월만
              </button>
              <button
                onClick={() => setViewMode('NEXT')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'NEXT' ? 'bg-white text-blue-700 shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                익월만
              </button>
            </div>

            {/* Previous/Next Month Controls (1개월 & 2개월 이동) */}
            <div className="flex items-center gap-0.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => handleShiftMonths(-2)}
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg hover:bg-white text-slate-700 hover:text-blue-700 font-bold transition text-[11px]"
                title="2개월 이전으로 이동"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
                <span>2개월 전</span>
              </button>
              <button
                type="button"
                onClick={() => handleShiftMonths(-1)}
                className="p-1 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition"
                title="1개월 이전으로 이동"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetToToday}
                className="px-2 py-1 rounded-lg hover:bg-white text-slate-700 font-bold transition text-[11px]"
              >
                오늘
              </button>
              <button
                type="button"
                onClick={() => handleShiftMonths(1)}
                className="p-1 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition"
                title="1개월 이후로 이동"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleShiftMonths(2)}
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg hover:bg-white text-slate-700 hover:text-blue-700 font-bold transition text-[11px]"
                title="2개월 이후로 이동"
              >
                <span>2개월 후</span>
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Actions: Register Work Day & Apply for Leave */}
            {onRegisterWorkClick && (
              <button
                onClick={() => onRegisterWorkClick()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition"
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>근무일 등록</span>
              </button>
            )}
            {onRequestLeaveClick && (
              <button
                onClick={() => onRequestLeaveClick()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition"
              >
                <span>➕ 대체 휴무 신청하기</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
          {/* Employee Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterEmployeeId}
              onChange={(e) => setFilterEmployeeId(e.target.value)}
              className="bg-transparent w-full text-slate-800 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="ALL">전체 담당자 ({employees.length}명)</option>
              {employees.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role} / {m.id})
                </option>
              ))}
            </select>
          </div>

          {/* Leave Type Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterLeaveType}
              onChange={(e) => setFilterLeaveType(e.target.value)}
              className="bg-transparent w-full text-slate-800 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="ALL">전체 일정 (대휴+근무일)</option>
              <option value="WORK">근무일 (휴일·주말 근무)</option>
              <option value="LEAVE_ALL">대체휴무 전체</option>
              <option value="EXHAUST">소진 대휴 (연말 소멸형)</option>
              <option value="GENERAL">일반 대휴</option>
              <option value="COMBINED">복합 대휴 (소진+일반)</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-transparent w-full text-slate-800 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="ALL">결재 상태 전체</option>
              <option value="APPROVED">승인 완료만 보기</option>
              <option value="PENDING">결재 대기만 보기</option>
            </select>
          </div>

          {/* Legend and stats */}
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 text-[11px] px-1 text-slate-500 font-medium">
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
              <span className="text-rose-600 font-bold">법정공휴일</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
              <span className="text-emerald-700 font-bold">근무일</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
              <span>소진대휴</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 inline-block"></span>
              <span>일반대휴</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block"></span>
              <span>복합대휴</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Dual or Single Calendar View */}
      <div className={`grid gap-6 ${viewMode === 'DUAL' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
        {(viewMode === 'DUAL' || viewMode === 'CURRENT') && renderMonthCalendar(baseDate, false)}
        {(viewMode === 'DUAL' || viewMode === 'NEXT') && renderMonthCalendar(nextMonthDate, true)}
      </div>

      {/* Date Detail Popover/Modal when clicked */}
      {selectedDayDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className={`px-6 py-4 text-white flex items-center justify-between ${
              selectedDayDetails.holiday ? 'bg-rose-700' : 'bg-slate-900'
            }`}>
              <div className="flex items-center gap-2.5">
                <CalendarIcon className={`w-5 h-5 ${selectedDayDetails.holiday ? 'text-rose-200' : 'text-blue-400'}`} />
                <div>
                  <h3 className="font-bold text-base">
                    {selectedDayDetails.dateStr}{' '}
                    {selectedDayDetails.holiday ? `(${selectedDayDetails.holiday.name})` : '일정 상세'}
                  </h3>
                  <p className={`text-xs ${selectedDayDetails.holiday ? 'text-rose-100' : 'text-slate-300'}`}>
                    {selectedDayDetails.holiday ? '대한민국 법정공휴일 • ' : ''}
                    근무 등록 {selectedDayDetails.works.length}건 · 휴무 신청 {selectedDayDetails.requests.length}명
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDayDetails(null)}
                className={`p-1 rounded-lg transition ${
                  selectedDayDetails.holiday
                    ? 'text-rose-100 hover:text-white hover:bg-rose-800'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {selectedDayDetails.holiday && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2.5 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <div>
                    <strong className="font-bold text-rose-700">{selectedDayDetails.holiday.name}</strong>
                    <span className="ml-1.5">
                      {selectedDayDetails.holiday.isSubstitute
                        ? '(대한민국 대체공휴일)'
                        : '(대한민국 법정공휴일)'}
                    </span>
                  </div>
                </div>
              )}

              {/* Holiday / Weekend Work Records Section */}
              {selectedDayDetails.works.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                    <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                    <span>근무일 (휴일·주말 근무) 내역 ({selectedDayDetails.works.length}건)</span>
                  </div>
                  {selectedDayDetails.works.map((work) => (
                    <div
                      key={work.id}
                      className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between border-b border-emerald-200/70 pb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs">
                            {work.employeeName.slice(0, 1)}
                          </div>
                          <span className="font-bold text-slate-900 text-sm">{work.employeeName}</span>
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                            {work.employeeRole}
                          </span>
                          <span className="text-slate-500 font-mono text-[11px]">사번 {work.employeeId}</span>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            work.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : work.status === 'PENDING'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : work.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-700 border border-rose-200'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {work.status === 'APPROVED'
                            ? '승인 완료'
                            : work.status === 'PENDING'
                            ? '결재 대기'
                            : work.status === 'REJECTED'
                            ? '반려됨'
                            : '취소됨'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-slate-600">
                        <div>
                          <span className="text-slate-400 block text-[10px]">근무 구분</span>
                          <strong className="text-emerald-900">{getHolidayWorkDayLabel(work)}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">자동 적립 대휴</span>
                          <strong className="text-emerald-700 font-bold">
                            일반 +{work.generalEarnedHours}h / 소진 +{work.exhaustEarnedHours}h
                          </strong>
                        </div>
                        {work.reason && (
                          <div className="col-span-2 bg-white p-2.5 rounded-lg border border-emerald-200/80">
                            <span className="text-slate-400 block text-[10px] mb-0.5">근무 내용</span>
                            <p className="text-slate-700">{work.reason}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Leave Requests Section */}
              {selectedDayDetails.requests.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <CalendarIcon className="w-3.5 h-3.5 text-blue-600" />
                    <span>대체 휴무 사용 내역 ({selectedDayDetails.requests.length}명)</span>
                  </div>
                  {selectedDayDetails.requests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs">
                            {req.employeeName.slice(0, 1)}
                          </div>
                          <span className="font-bold text-slate-900 text-sm">{req.employeeName}</span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-semibold">
                            {req.employeeRole}
                          </span>
                          <span className="text-slate-400 font-mono text-[11px]">사번 {req.employeeId}</span>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            req.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : req.status === 'PENDING'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : req.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-700 border border-rose-200'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {req.status === 'APPROVED'
                            ? '승인 완료'
                            : req.status === 'PENDING'
                            ? '결재 대기'
                            : req.status === 'REJECTED'
                            ? '반려됨'
                            : '취소됨'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-slate-600">
                        <div>
                          <span className="text-slate-400 block text-[10px]">휴무 종류</span>
                          <strong className="text-slate-900">
                            {req.leaveType === 'EXHAUST'
                              ? '소진 대휴'
                              : req.leaveType === 'COMBINED'
                              ? `복합 대휴 (소진 ${req.exhaustHours}h + 일반 ${req.generalHours}h)`
                              : '일반 대휴'}
                          </strong>
                        </div>

                        <div>
                          <span className="text-slate-400 block text-[10px]">사용 시간</span>
                          <strong className="text-blue-700 font-bold">
                            {req.hours} 시간 {req.startTime && `(${req.startTime} ~ ${req.endTime})`}
                          </strong>
                        </div>

                        <div className="col-span-2">
                          <span className="text-slate-400 block text-[10px]">이메일 수신처</span>
                          <span className="text-slate-700">{req.employeeEmail}</span>
                        </div>

                        {req.reason && (
                          <div className="col-span-2 bg-white p-2.5 rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[10px] mb-0.5">신청 사유</span>
                            <p className="text-slate-700">{req.reason}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedDayDetails.requests.length === 0 && selectedDayDetails.works.length === 0 && (
                <div className="py-6 text-center text-xs text-slate-500">
                  해당 일자에 등록된 대체 휴무 및 근무 내역이 없습니다.
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {onRequestLeaveClick && (
                  <button
                    onClick={() => {
                      const targetDate = selectedDayDetails.dateStr;
                      setSelectedDayDetails(null);
                      onRequestLeaveClick(targetDate);
                    }}
                    className="px-3.5 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition shadow-xs"
                  >
                    이 날짜로 휴무 신청
                  </button>
                )}
                {onRegisterWorkClick && checkHolidayWorkDate(selectedDayDetails.dateStr).eligible && (
                  <button
                    onClick={() => {
                      const targetDate = selectedDayDetails.dateStr;
                      setSelectedDayDetails(null);
                      onRegisterWorkClick(targetDate);
                    }}
                    className="px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition shadow-xs inline-flex items-center gap-1"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>이 날짜로 근무 등록</span>
                  </button>
                )}
              </div>
              <button
                onClick={() => setSelectedDayDetails(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition shadow-xs"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
