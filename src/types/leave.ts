/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LeaveType = 'EXHAUST' | 'GENERAL' | 'COMBINED';

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface Employee {
  id: string; // 사번
  name: string;
  email: string;
  role: '팀장' | '팀원';
  isTeamLeader?: boolean;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  employeeRole: string;
  year: number;
  leaveType: LeaveType;
  exhaustHours?: number; // 소진 대휴 사용 시간
  generalHours?: number; // 일반 대휴 사용 시간
  date: string; // YYYY-MM-DD
  startTime?: string; // e.g. "08:30"
  endTime?: string; // e.g. "17:30"
  hours: number; // 1시간 단위 총 사용 시간
  reason?: string;
  workEvidenceDate?: string; // 대체휴무 발생 원인 근무일 (선택)
  status: LeaveStatus;
  appliedAt: string; // ISO String
  updatedAt?: string; // 승인 전 수정 일시
  reviewedAt?: string;
  reviewerName?: string;
  reviewComment?: string;
  // 마이너스(잔여 부족) 사전 협의 관련
  isNegativeBalance?: boolean;
  negativeGeneralHours?: number; // 신청 후 예상 일반 대휴 잔여 (음수일 때 기록)
  negativeExhaustHours?: number; // 신청 후 예상 소진 대휴 잔여 (음수일 때 기록)
  deficitAcknowledged?: boolean;
}

export interface HolidayWorkRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  employeeRole: string;
  year: number;
  workDate: string; // YYYY-MM-DD (법정공휴일, 토요일 또는 일요일)
  dayType: 'HOLIDAY' | 'SATURDAY' | 'SUNDAY' | 'HOLIDAY_SATURDAY' | 'HOLIDAY_SUNDAY';
  holidayName?: string;
  generalEarnedHours: number; // 일반 대휴 자동 발생 (기본 8시간 = 1일)
  exhaustEarnedHours: number; // 소진 대휴 자동 발생 (기본 4시간 = 0.5일)
  reason?: string; // 근무 내용 / 사유
  status: LeaveStatus;
  appliedAt: string;
  updatedAt?: string;
  reviewedAt?: string;
  reviewerName?: string;
  reviewComment?: string;
}

export interface LeaveBalance {
  employeeId: string;
  year: number;
  // 소진 대휴 (연말 미사용 시 소멸, 법정공휴일/주말(토·일) 근무 시 0.5일=4시간 자동 적립)
  exhaustGrantedHours: number;
  exhaustUsedHours: number;
  // 일반 대휴 (법정공휴일/주말(토·일) 근무 시 1일=8시간 자동 적립)
  generalGrantedHours: number;
  generalUsedHours: number;
  // 시간당 예상 정산 단가 (레거시 호환용)
  hourlyRate?: number;
}

export interface EmployeeLeaveSummary extends LeaveBalance {
  generalRemainingHours: number;
  exhaustRemainingHours: number;
  totalGrantedHours: number;
  totalUsedHours: number;
  totalRemainingHours: number;
  pendingGeneralEarnHours: number;
  pendingExhaustEarnHours: number;
  pendingGeneralUseHours: number;
  pendingExhaustUseHours: number;
  approvedHolidayWorkCount: number;
  pendingHolidayWorkCount: number;
  pendingLeaveRequestCount: number;
  hasNegativeBalance: boolean;
}

export interface LeaderAlert {
  id: string;
  timestamp: string;
  employeeId: string;
  employeeName: string;
  employeeRole: string;
  requestId: string;
  leaveDate: string;
  leaveHours: number;
  requestedGeneralHours: number;
  requestedExhaustHours: number;
  generalRemainingAfter: number;
  exhaustRemainingAfter: number;
  message: string;
  acknowledged: boolean;
}

export interface EmailNotification {
  id: string;
  timestamp: string;
  trigger:
    | 'REQUEST_SUBMITTED'
    | 'REQUEST_UPDATED'
    | 'APPROVED'
    | 'REJECTED'
    | 'CANCELLED'
    | 'DEFICIT_ALERT'
    | 'HOLIDAY_WORK_SUBMITTED'
    | 'HOLIDAY_WORK_APPROVED'
    | 'HOLIDAY_WORK_REJECTED';
  from: string;
  to: string;
  recipientName: string;
  subject: string;
  bodyText: string;
  bodyHtml: string;
  requestId: string;
  isRead?: boolean;
}
