/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { EmployeeLeaveSummary, LeaveRequest } from '../types/leave';
import { getKoreanHoliday } from '../data/holidays';

// 법정공휴일 / 토·일요일 근무 자동 발생 기준
export const HOLIDAY_WORK_GENERAL_HOURS = 8; // 일반 대휴 1일 (8시간)
export const HOLIDAY_WORK_EXHAUST_HOURS = 4; // 소진 대휴 0.5일 (4시간)

export const NEGATIVE_BALANCE_WARNING_TEXT =
  '대체휴무, 소진 대체휴무가 부족합니다. 팀장님과 사전 협의 완료 사항이면 다음을 누르고 진행해주세요';

/**
 * 시간을 일(1일=8시간) 단위로 변환해 깔끔하게 포맷
 */
export function formatHoursAsDays(hours: number): string {
  const days = hours / 8;
  const rounded = Number.isInteger(days) ? `${days}` : days.toFixed(1).replace(/\.0$/, '');
  return `${rounded}일`;
}

/**
 * 예: "8시간 (1일)", "-4시간 (-0.5일)"
 */
export function formatHoursAndDays(hours: number): string {
  return `${hours}시간 (${formatHoursAsDays(hours)})`;
}

/**
 * 신청 건에서 소진/일반 대휴 시간 분해 (레거시 요청 호환)
 */
export function getRequestHourBreakdown(req: LeaveRequest): {
  exhaustHours: number;
  generalHours: number;
} {
  if (req.exhaustHours !== undefined || req.generalHours !== undefined) {
    return {
      exhaustHours: req.exhaustHours ?? 0,
      generalHours: req.generalHours ?? 0,
    };
  }
  if (req.leaveType === 'EXHAUST') {
    return { exhaustHours: req.hours, generalHours: 0 };
  }
  if (req.leaveType === 'GENERAL') {
    return { exhaustHours: 0, generalHours: req.hours };
  }
  return { exhaustHours: 0, generalHours: req.hours };
}

/**
 * 근무 시간 기준(08:30 ~ 17:30, 점심 12:30 ~ 13:30) 종료 시간 계산
 */
export function calculateLeaveEndTime(start: string, durationHours: number): string {
  if (!start) return '17:30';
  const [h, m] = start.split(':').map(Number);
  const startMinutes = h * 60 + m;
  const lunchStart = 12 * 60 + 30;
  const lunchEnd = 13 * 60 + 30;
  const workEndLimit = 17 * 60 + 30;

  let endMinutes = startMinutes + Math.max(1, durationHours) * 60;

  if (startMinutes < lunchEnd && endMinutes > lunchStart) {
    endMinutes += 60;
  }

  if (endMinutes > workEndLimit) {
    endMinutes = workEndLimit;
  }

  const endH = Math.floor(endMinutes / 60);
  const endM = endMinutes % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

export interface HolidayWorkEligibility {
  eligible: boolean;
  dayType?: 'HOLIDAY' | 'SATURDAY' | 'SUNDAY' | 'HOLIDAY_SATURDAY' | 'HOLIDAY_SUNDAY';
  label: string;
  holidayName?: string;
  weekdayName: string;
}

const WEEKDAY_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

/**
 * 대한민국 법정공휴일, 토요일 또는 일요일 근무 여부 판별
 */
export function checkHolidayWorkDate(dateStr: string): HolidayWorkEligibility {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { eligible: false, label: '날짜를 선택해 주세요', weekdayName: '' };
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const dayOfWeek = dateObj.getDay();
  const weekdayName = WEEKDAY_NAMES[dayOfWeek];
  const holiday = getKoreanHoliday(dateStr);
  const isSaturday = dayOfWeek === 6;
  const isSunday = dayOfWeek === 0;

  if (holiday && isSaturday) {
    return {
      eligible: true,
      dayType: 'HOLIDAY_SATURDAY',
      holidayName: holiday.name,
      weekdayName,
      label: `${holiday.name} (법정공휴일 · 토요일)`,
    };
  }
  if (holiday && isSunday) {
    return {
      eligible: true,
      dayType: 'HOLIDAY_SUNDAY',
      holidayName: holiday.name,
      weekdayName,
      label: `${holiday.name} (법정공휴일 · 일요일)`,
    };
  }
  if (holiday) {
    return {
      eligible: true,
      dayType: 'HOLIDAY',
      holidayName: holiday.name,
      weekdayName,
      label: `${holiday.name} (법정공휴일 · ${weekdayName})`,
    };
  }
  if (isSaturday) {
    return {
      eligible: true,
      dayType: 'SATURDAY',
      weekdayName,
      label: '토요일 근무',
    };
  }
  if (isSunday) {
    return {
      eligible: true,
      dayType: 'SUNDAY',
      weekdayName,
      label: '일요일 근무',
    };
  }

  return {
    eligible: false,
    weekdayName,
    label: `${weekdayName} (법정공휴일·토·일요일 아님)`,
  };
}

/**
 * 휴일 근무 구분 라벨 반환 (토요일/일요일/법정공휴일 통합)
 */
export function getHolidayWorkDayLabel(record: {
  dayType: 'HOLIDAY' | 'SATURDAY' | 'SUNDAY' | 'HOLIDAY_SATURDAY' | 'HOLIDAY_SUNDAY';
  holidayName?: string;
}): string {
  switch (record.dayType) {
    case 'HOLIDAY_SATURDAY':
      return `${record.holidayName || '법정공휴일'} · 토요일`;
    case 'HOLIDAY_SUNDAY':
      return `${record.holidayName || '법정공휴일'} · 일요일`;
    case 'HOLIDAY':
      return record.holidayName || '법정공휴일';
    case 'SUNDAY':
      return '일요일 근무';
    case 'SATURDAY':
    default:
      return '토요일 근무';
  }
}

/**
 * 사용 신청 시 잔여 시간 예측 및 마이너스 발생 여부 판별
 */
export function projectNegativeBalance(
  summary: EmployeeLeaveSummary,
  requestedGeneralHours: number,
  requestedExhaustHours: number
): {
  generalAfter: number;
  exhaustAfter: number;
  isGeneralNegative: boolean;
  isExhaustNegative: boolean;
  isNegative: boolean;
} {
  const generalAfter = summary.generalRemainingHours - requestedGeneralHours;
  const exhaustAfter = summary.exhaustRemainingHours - requestedExhaustHours;
  const isGeneralNegative = requestedGeneralHours > 0 && generalAfter < 0;
  const isExhaustNegative = requestedExhaustHours > 0 && exhaustAfter < 0;

  return {
    generalAfter,
    exhaustAfter,
    isGeneralNegative,
    isExhaustNegative,
    isNegative: isGeneralNegative || isExhaustNegative,
  };
}

/**
 * 로컬 기준 오늘 날짜 문자열 (YYYY-MM-DD)
 */
export function getLocalTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalTomorrowStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
