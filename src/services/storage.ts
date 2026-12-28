/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  EmailNotification,
  Employee,
  EmployeeLeaveSummary,
  HolidayWorkRecord,
  LeaderAlert,
  LeaveBalance,
  LeaveRequest,
} from '../types/leave';
import { INITIAL_LEAVE_REQUESTS, TEAM_MEMBERS } from '../data/team';
import { getRequestHourBreakdown } from '../utils/leaveHelpers';

const STORAGE_KEYS = {
  MEMBERS: 'ksdb_team_members_v4',
  REQUESTS: 'ksdb_leave_requests_v4',
  HOLIDAY_WORKS: 'ksdb_holiday_works_v1',
  LEADER_ALERTS: 'ksdb_leader_alerts_v1',
  EMAILS: 'ksdb_leave_emails_v4',
  PASSWORDS: 'ksdb_employee_passwords_v4',
};

export class StorageService {
  // --- Employee Roster Management ---
  static getEmployees(): Employee[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.MEMBERS);
      if (!data) {
        localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(TEAM_MEMBERS));
        return TEAM_MEMBERS;
      }
      return JSON.parse(data);
    } catch {
      return TEAM_MEMBERS;
    }
  }

  static saveEmployees(employees: Employee[]): void {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(employees));
  }

  static addEmployee(newMember: Employee): boolean {
    const list = this.getEmployees();
    if (list.some((m) => m.id === newMember.id.trim())) {
      return false; // Duplicate 사번
    }
    list.push(newMember);
    this.saveEmployees(list);
    return true;
  }

  static deleteEmployee(employeeId: string): boolean {
    const list = this.getEmployees();
    const filtered = list.filter((m) => m.id !== employeeId);
    if (filtered.length === list.length) return false;
    this.saveEmployees(filtered);
    return true;
  }

  // --- Password Management per Employee (Initial PW is 사번) ---
  static getPassword(employeeId: string): string {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PASSWORDS);
      const passwords: Record<string, string> = data ? JSON.parse(data) : {};
      return passwords[employeeId] || employeeId; // Defaults to employeeId
    } catch {
      return employeeId;
    }
  }

  static setPassword(employeeId: string, newPassword: string): void {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PASSWORDS);
      const passwords: Record<string, string> = data ? JSON.parse(data) : {};
      passwords[employeeId] = newPassword.trim();
      localStorage.setItem(STORAGE_KEYS.PASSWORDS, JSON.stringify(passwords));
    } catch (e) {
      console.error('Failed to save password', e);
    }
  }

  static verifyPassword(employeeId: string, inputPassword: string): boolean {
    const current = this.getPassword(employeeId);
    return inputPassword.trim() === current.trim();
  }

  // --- Leave Usage Requests ---
  static getRequests(): LeaveRequest[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.REQUESTS);
      if (!data) {
        localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(INITIAL_LEAVE_REQUESTS));
        return INITIAL_LEAVE_REQUESTS;
      }
      return JSON.parse(data);
    } catch {
      return INITIAL_LEAVE_REQUESTS;
    }
  }

  static saveRequests(requests: LeaveRequest[]): void {
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
  }

  static addRequest(request: LeaveRequest): void {
    const list = this.getRequests();
    list.unshift(request);
    this.saveRequests(list);
  }

  /**
   * 승인 전(PENDING) 상태인 대체 휴무 신청 내역 수정
   */
  static updateRequest(
    requestId: string,
    patch: Partial<
      Pick<
        LeaveRequest,
        | 'date'
        | 'startTime'
        | 'endTime'
        | 'leaveType'
        | 'exhaustHours'
        | 'generalHours'
        | 'hours'
        | 'reason'
        | 'year'
        | 'isNegativeBalance'
        | 'negativeGeneralHours'
        | 'negativeExhaustHours'
        | 'deficitAcknowledged'
      >
    >
  ): LeaveRequest | null {
    const list = this.getRequests();
    const index = list.findIndex((r) => r.id === requestId);
    if (index === -1) return null;

    const current = list[index];
    if (current.status !== 'PENDING') {
      return null; // 승인 이후에는 일반 수정 불가
    }

    const updated: LeaveRequest = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    list[index] = updated;
    this.saveRequests(list);
    return updated;
  }

  static updateRequestStatus(
    requestId: string,
    status: 'APPROVED' | 'REJECTED',
    reviewerName: string,
    reviewComment?: string
  ): LeaveRequest | null {
    const list = this.getRequests();
    const index = list.findIndex((r) => r.id === requestId);
    if (index === -1) return null;

    const updated: LeaveRequest = {
      ...list[index],
      status,
      reviewedAt: new Date().toISOString(),
      reviewerName,
      reviewComment,
    };

    list[index] = updated;
    this.saveRequests(list);
    return updated;
  }

  static deleteRequest(requestId: string): boolean {
    const list = this.getRequests();
    const filtered = list.filter((r) => r.id !== requestId);
    if (filtered.length === list.length) return false;
    this.saveRequests(filtered);
    return true;
  }

  static cancelRequest(
    requestId: string,
    reviewerName: string,
    cancelReason?: string
  ): LeaveRequest | null {
    const list = this.getRequests();
    const index = list.findIndex((r) => r.id === requestId);
    if (index === -1) return null;

    const updated: LeaveRequest = {
      ...list[index],
      status: 'CANCELLED',
      reviewedAt: new Date().toISOString(),
      reviewerName,
      reviewComment: cancelReason || '관리자에 의해 사용 취소 (시간 원복됨)',
    };

    list[index] = updated;
    this.saveRequests(list);
    return updated;
  }

  // --- Holiday / Saturday Work Records (대체휴무 자동 발생 적립 내역) ---
  static getHolidayWorks(): HolidayWorkRecord[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.HOLIDAY_WORKS);
      if (!data) {
        return [];
      }
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static saveHolidayWorks(records: HolidayWorkRecord[]): void {
    localStorage.setItem(STORAGE_KEYS.HOLIDAY_WORKS, JSON.stringify(records));
  }

  static addHolidayWork(record: HolidayWorkRecord): void {
    const list = this.getHolidayWorks();
    list.unshift(record);
    this.saveHolidayWorks(list);
  }

  /**
   * 승인 전(PENDING) 상태인 휴일/주말(토·일) 근무 등록 내역 수정
   */
  static updateHolidayWork(
    recordId: string,
    patch: Partial<
      Pick<
        HolidayWorkRecord,
        | 'workDate'
        | 'year'
        | 'dayType'
        | 'holidayName'
        | 'generalEarnedHours'
        | 'exhaustEarnedHours'
        | 'reason'
      >
    >
  ): HolidayWorkRecord | null {
    const list = this.getHolidayWorks();
    const index = list.findIndex((r) => r.id === recordId);
    if (index === -1) return null;

    const current = list[index];
    if (current.status !== 'PENDING') return null;

    const updated: HolidayWorkRecord = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    list[index] = updated;
    this.saveHolidayWorks(list);
    return updated;
  }

  static updateHolidayWorkStatus(
    recordId: string,
    status: 'APPROVED' | 'REJECTED',
    reviewerName: string,
    reviewComment?: string
  ): HolidayWorkRecord | null {
    const list = this.getHolidayWorks();
    const index = list.findIndex((r) => r.id === recordId);
    if (index === -1) return null;

    const updated: HolidayWorkRecord = {
      ...list[index],
      status,
      reviewedAt: new Date().toISOString(),
      reviewerName,
      reviewComment,
    };

    list[index] = updated;
    this.saveHolidayWorks(list);
    return updated;
  }

  static cancelHolidayWork(
    recordId: string,
    reviewerName: string,
    cancelReason?: string
  ): HolidayWorkRecord | null {
    const list = this.getHolidayWorks();
    const index = list.findIndex((r) => r.id === recordId);
    if (index === -1) return null;

    const updated: HolidayWorkRecord = {
      ...list[index],
      status: 'CANCELLED',
      reviewedAt: new Date().toISOString(),
      reviewerName,
      reviewComment: cancelReason || '관리자에 의해 적립 취소 (발생 시간 원복됨)',
    };

    list[index] = updated;
    this.saveHolidayWorks(list);
    return updated;
  }

  static deleteHolidayWork(recordId: string): boolean {
    const list = this.getHolidayWorks();
    const filtered = list.filter((r) => r.id !== recordId);
    if (filtered.length === list.length) return false;
    this.saveHolidayWorks(filtered);
    return true;
  }

  // --- Derived Accumulated Balances (Single Source of Truth) ---
  // 적립 = 승인된 법정공휴일/토·일요일 근무 자동 발생분 (일반 8h + 소진 4h)
  // 사용 = 승인된 대체 휴무 사용 신청분
  // 잔여 = 적립 - 사용 (마이너스 허용!)
  static getEmployeeSummary(employeeId: string, year: number = 2027): EmployeeLeaveSummary {
    const holidayWorks = this.getHolidayWorks().filter(
      (w) => w.employeeId === employeeId && w.year === year
    );
    const requests = this.getRequests().filter(
      (r) => r.employeeId === employeeId && r.year === year
    );

    let generalGrantedHours = 0;
    let exhaustGrantedHours = 0;
    let pendingGeneralEarnHours = 0;
    let pendingExhaustEarnHours = 0;
    let approvedHolidayWorkCount = 0;
    let pendingHolidayWorkCount = 0;

    holidayWorks.forEach((w) => {
      if (w.status === 'APPROVED') {
        generalGrantedHours += w.generalEarnedHours;
        exhaustGrantedHours += w.exhaustEarnedHours;
        approvedHolidayWorkCount += 1;
      } else if (w.status === 'PENDING') {
        pendingGeneralEarnHours += w.generalEarnedHours;
        pendingExhaustEarnHours += w.exhaustEarnedHours;
        pendingHolidayWorkCount += 1;
      }
    });

    let generalUsedHours = 0;
    let exhaustUsedHours = 0;
    let pendingGeneralUseHours = 0;
    let pendingExhaustUseHours = 0;
    let pendingLeaveRequestCount = 0;

    requests.forEach((r) => {
      const { exhaustHours, generalHours } = getRequestHourBreakdown(r);
      if (r.status === 'APPROVED') {
        generalUsedHours += generalHours;
        exhaustUsedHours += exhaustHours;
      } else if (r.status === 'PENDING') {
        pendingGeneralUseHours += generalHours;
        pendingExhaustUseHours += exhaustHours;
        pendingLeaveRequestCount += 1;
      }
    });

    const generalRemainingHours = generalGrantedHours - generalUsedHours;
    const exhaustRemainingHours = exhaustGrantedHours - exhaustUsedHours;
    const totalGrantedHours = generalGrantedHours + exhaustGrantedHours;
    const totalUsedHours = generalUsedHours + exhaustUsedHours;
    const totalRemainingHours = generalRemainingHours + exhaustRemainingHours;

    return {
      employeeId,
      year,
      generalGrantedHours,
      generalUsedHours,
      exhaustGrantedHours,
      exhaustUsedHours,
      generalRemainingHours,
      exhaustRemainingHours,
      totalGrantedHours,
      totalUsedHours,
      totalRemainingHours,
      pendingGeneralEarnHours,
      pendingExhaustEarnHours,
      pendingGeneralUseHours,
      pendingExhaustUseHours,
      approvedHolidayWorkCount,
      pendingHolidayWorkCount,
      pendingLeaveRequestCount,
      hasNegativeBalance: generalRemainingHours < 0 || exhaustRemainingHours < 0,
    };
  }

  static getTeamSummaries(year: number = 2027): EmployeeLeaveSummary[] {
    return this.getEmployees().map((m) => this.getEmployeeSummary(m.id, year));
  }

  // Legacy-compatible balance methods
  static getBalances(year: number = 2027): LeaveBalance[] {
    return this.getTeamSummaries(year);
  }

  static getEmployeeBalance(employeeId: string, year: number = 2027): LeaveBalance {
    return this.getEmployeeSummary(employeeId, year);
  }

  // --- Team Leader Negative Balance Popup Alerts ---
  static getLeaderAlerts(): LeaderAlert[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.LEADER_ALERTS);
      if (!data) return [];
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static saveLeaderAlerts(alerts: LeaderAlert[]): void {
    localStorage.setItem(STORAGE_KEYS.LEADER_ALERTS, JSON.stringify(alerts));
  }

  static addLeaderAlert(alert: LeaderAlert): void {
    const list = this.getLeaderAlerts();
    list.unshift(alert);
    this.saveLeaderAlerts(list);
  }

  static acknowledgeLeaderAlert(alertId: string): void {
    const list = this.getLeaderAlerts().map((a) =>
      a.id === alertId ? { ...a, acknowledged: true } : a
    );
    this.saveLeaderAlerts(list);
  }

  static acknowledgeAllLeaderAlerts(): void {
    const list = this.getLeaderAlerts().map((a) => ({ ...a, acknowledged: true }));
    this.saveLeaderAlerts(list);
  }

  static getUnacknowledgedLeaderAlerts(): LeaderAlert[] {
    return this.getLeaderAlerts().filter((a) => !a.acknowledged);
  }

  // --- Web Notification Logs ---
  static getEmailLogs(): EmailNotification[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EMAILS);
      if (!data) return [];
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static addEmailLog(notification: EmailNotification): void {
    const list = this.getEmailLogs();
    list.unshift(notification);
    localStorage.setItem(STORAGE_KEYS.EMAILS, JSON.stringify(list));
  }

  static clearEmailLogs(): void {
    localStorage.removeItem(STORAGE_KEYS.EMAILS);
  }

  static resetToDefault(): void {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(TEAM_MEMBERS));
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(INITIAL_LEAVE_REQUESTS));
    localStorage.setItem(STORAGE_KEYS.HOLIDAY_WORKS, JSON.stringify([]));
    localStorage.removeItem(STORAGE_KEYS.LEADER_ALERTS);
    localStorage.removeItem(STORAGE_KEYS.EMAILS);
  }

  static resetAllUsageToZero(): void {
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.HOLIDAY_WORKS, JSON.stringify([]));
    localStorage.removeItem(STORAGE_KEYS.LEADER_ALERTS);
    localStorage.removeItem(STORAGE_KEYS.EMAILS);
  }
}
