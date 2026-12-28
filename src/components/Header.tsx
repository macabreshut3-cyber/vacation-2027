/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CalendarPlus,
  HelpCircle,
  Lock,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { TEAM_LEADER } from '../data/team';

export type AppTab = 'CALENDAR' | 'HOLIDAY_WORK' | 'APPLY' | 'MY_LEAVES' | 'ADMIN' | 'EMAILS';

interface Props {
  currentTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  onOpenGuide: () => void;
  onResetData: () => void;
  currentYear: number;
  onChangeYear: (year: number) => void;
  emailCount: number;
  pendingCount: number;
  unackAlertCount?: number;
  isAdminAuthenticated?: boolean;
}

export const Header: React.FC<Props> = ({
  currentTab,
  onChangeTab,
  onOpenGuide,
  onResetData,
  currentYear,
  onChangeYear,
  emailCount,
  pendingCount,
  unackAlertCount = 0,
  isAdminAuthenticated = false,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      {/* Top corporate notice bar */}
      <div className="bg-slate-900 text-slate-300 px-4 py-1.5 text-xs flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
          <span className="font-medium text-slate-200">
            KSDB IT 시스템팀 인트라넷 • 결재권자: {TEAM_LEADER.name} 팀장
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-1.5 text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-blue-400" />
            <span>기준 주기: 1월 1일 ~ 12월 31일</span>
          </div>
          <button
            type="button"
            onClick={onResetData}
            className="hover:text-white transition flex items-center gap-1 text-[11px] text-slate-400 hover:underline"
            title="테스트용 초기 데이터로 리셋"
          >
            <RotateCcw className="w-3 h-3" />
            <span>데이터 초기화</span>
          </button>
        </div>
      </div>

      {/* Main navigation bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center text-white font-black text-lg shadow-sm">
              K
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base tracking-tight text-slate-900">
                  KSDB 대체 휴무 관리 포털
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {currentYear} 회계연도
                </span>
              </div>
              <p className="text-xs text-slate-400">
                법정공휴일·토·일요일 근무 자동 적립(일반 1일+소진 0.5일) · 사용 차감 관리
              </p>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={currentYear}
                onChange={(e) => onChangeYear(Number(e.target.value))}
                className="bg-transparent text-slate-900 font-bold focus:outline-none cursor-pointer"
              >
                <option value={2026}>2026년도</option>
                <option value={2025}>2025년도</option>
                <option value={2027}>2027년도</option>
              </select>
            </div>

            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold transition"
            >
              <HelpCircle className="w-4 h-4 text-amber-600" />
              <span className="hidden sm:inline">대휴 규정 안내</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('ADMIN')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-xs ${
                currentTab === 'ADMIN'
                  ? 'bg-indigo-950 text-white ring-2 ring-indigo-400'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {isAdminAuthenticated ? (
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-indigo-200" />
              )}
              <span>관리자 모드</span>
              {unackAlertCount > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-rose-500 text-white font-black rounded text-[10px] animate-pulse">
                  <AlertTriangle className="w-3 h-3" />
                  {unackAlertCount}
                </span>
              )}
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.5 bg-amber-400 text-slate-950 font-black rounded text-[10px]">
                  {pendingCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center space-x-1 sm:space-x-2 border-t border-slate-100 py-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => onChangeTab('CALENDAR')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              currentTab === 'CALENDAR'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>당월+익월 달력 · 팀원 현황 (메인)</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('HOLIDAY_WORK')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              currentTab === 'HOLIDAY_WORK'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>휴일/토·일요일 근무 등록</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('APPLY')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              currentTab === 'APPLY'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>대체 휴무 신청</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('MY_LEAVES')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              currentTab === 'MY_LEAVES'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>내 내역 / 승인전 수정</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('ADMIN')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              currentTab === 'ADMIN'
                ? 'bg-indigo-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {isAdminAuthenticated ? (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>관리자 모드</span>
            {unackAlertCount > 0 && (
              <span className="px-1.5 py-0.5 bg-rose-500 text-white font-black rounded text-[10px]">
                경고 {unackAlertCount}
              </span>
            )}
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 bg-amber-400 text-slate-950 font-black rounded text-[10px]">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('EMAILS')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              currentTab === 'EMAILS'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>웹 알림 센터</span>
            {emailCount > 0 && (
              <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 font-bold rounded text-[10px]">
                {emailCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
