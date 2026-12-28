/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Clock,
  Send,
  Users,
} from 'lucide-react';
import { StorageService } from '../services/storage';
import { formatHoursAsDays } from '../utils/leaveHelpers';

interface Props {
  currentYear: number;
  onOpenHolidayWork: () => void;
  onOpenApply: () => void;
}

export const TeamBalanceBoard: React.FC<Props> = ({
  currentYear,
  onOpenHolidayWork,
  onOpenApply,
}) => {
  const employees = StorageService.getEmployees();
  const summaries = StorageService.getTeamSummaries(currentYear);
  const summaryMap = new Map(summaries.map((s) => [s.employeeId, s]));

  // Team aggregates
  const totals = summaries.reduce(
    (acc, s) => ({
      generalGranted: acc.generalGranted + s.generalGrantedHours,
      generalUsed: acc.generalUsed + s.generalUsedHours,
      generalRemaining: acc.generalRemaining + s.generalRemainingHours,
      exhaustGranted: acc.exhaustGranted + s.exhaustGrantedHours,
      exhaustUsed: acc.exhaustUsed + s.exhaustUsedHours,
      exhaustRemaining: acc.exhaustRemaining + s.exhaustRemainingHours,
      totalRemaining: acc.totalRemaining + s.totalRemainingHours,
      negativeCount: acc.negativeCount + (s.hasNegativeBalance ? 1 : 0),
    }),
    {
      generalGranted: 0,
      generalUsed: 0,
      generalRemaining: 0,
      exhaustGranted: 0,
      exhaustUsed: 0,
      exhaustRemaining: 0,
      totalRemaining: 0,
      negativeCount: 0,
    }
  );

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-slate-50 to-white">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Users className="w-5 h-5 text-blue-600" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {currentYear}년 팀원별 대체휴무 누적 / 소진 현황
            </h2>
            {totals.negativeCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold">
                <AlertTriangle className="w-3 h-3" />
                마이너스 {totals.negativeCount}명
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            법정공휴일·토·일요일 근무 승인 시 <strong>일반 대휴 +8h(1일)</strong> ·{' '}
            <strong>소진 대휴 +4h(0.5일)</strong> 자동 적립, 사용 승인 시 자동 차감됩니다.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenHolidayWork}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>휴일/토·일요일 근무 등록</span>
          </button>
          <button
            type="button"
            onClick={onOpenApply}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition"
          >
            <Send className="w-3.5 h-3.5" />
            <span>대체 휴무 신청</span>
          </button>
        </div>
      </div>

      {/* Team Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border-b border-slate-200">
        <div className="bg-indigo-50/50 p-3.5">
          <div className="text-[11px] font-bold text-indigo-800 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-indigo-600" />
            <span>일반 대휴 합계</span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-lg font-black ${
                totals.generalRemaining < 0 ? 'text-rose-600' : 'text-indigo-950'
              }`}
            >
              {totals.generalRemaining}h
            </span>
            <span className="text-[11px] text-slate-600">
              적립 {totals.generalGranted}h / 사용 {totals.generalUsed}h
            </span>
          </div>
        </div>

        <div className="bg-amber-50/50 p-3.5">
          <div className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>소진 대휴 합계</span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-lg font-black ${
                totals.exhaustRemaining < 0 ? 'text-rose-600' : 'text-amber-950'
              }`}
            >
              {totals.exhaustRemaining}h
            </span>
            <span className="text-[11px] text-slate-600">
              적립 {totals.exhaustGranted}h / 사용 {totals.exhaustUsed}h
            </span>
          </div>
        </div>

        <div className="bg-blue-50/50 p-3.5">
          <div className="text-[11px] font-bold text-blue-800">총 잔여 대휴</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-lg font-black ${
                totals.totalRemaining < 0 ? 'text-rose-600' : 'text-blue-950'
              }`}
            >
              {totals.totalRemaining}h ({formatHoursAsDays(totals.totalRemaining)})
            </span>
          </div>
        </div>

        <div className="bg-white p-3.5">
          <div className="text-[11px] font-bold text-slate-600">전체 팀원 / 마이너스</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-lg font-black text-slate-900">{employees.length}명</span>
            <span
              className={`text-xs font-bold ${
                totals.negativeCount > 0 ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {totals.negativeCount > 0 ? `부족 경고 ${totals.negativeCount}명` : '정상'}
            </span>
          </div>
        </div>
      </div>

      {/* Member Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
              <th className="py-3 px-4">담당자</th>
              <th className="py-3 px-3 text-center bg-indigo-50/60 border-l border-slate-200" colSpan={3}>
                일반 대휴 (근무 1회 +8h / 1일)
              </th>
              <th className="py-3 px-3 text-center bg-amber-50/60 border-l border-slate-200" colSpan={3}>
                소진 대휴 (근무 1회 +4h / 0.5일)
              </th>
              <th className="py-3 px-4 text-center bg-blue-50/50 border-l border-slate-200">
                총 잔여
              </th>
              <th className="py-3 px-4 text-center border-l border-slate-200">대기 건수</th>
            </tr>
            <tr className="bg-slate-50/70 text-[11px] text-slate-500 font-semibold border-b border-slate-200">
              <th className="py-2 px-4">이름 / 직책</th>
              <th className="py-2 px-2.5 text-right border-l border-slate-200">적립</th>
              <th className="py-2 px-2.5 text-right">사용</th>
              <th className="py-2 px-2.5 text-right text-indigo-800">잔여</th>
              <th className="py-2 px-2.5 text-right border-l border-slate-200">적립</th>
              <th className="py-2 px-2.5 text-right">사용</th>
              <th className="py-2 px-2.5 text-right text-amber-800">잔여</th>
              <th className="py-2 px-4 text-right border-l border-slate-200">시간 (일)</th>
              <th className="py-2 px-4 text-center border-l border-slate-200">승인 대기</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {employees.map((m) => {
              const s = summaryMap.get(m.id) || StorageService.getEmployeeSummary(m.id, currentYear);
              const pendingTotal = s.pendingLeaveRequestCount + s.pendingHolidayWorkCount;
              return (
                <tr
                  key={m.id}
                  className={`hover:bg-slate-50/80 transition ${
                    s.hasNegativeBalance ? 'bg-rose-50/30' : ''
                  }`}
                >
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-[11px]">
                        {m.name.slice(0, 1)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">{m.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                            {m.role}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">사번 {m.id}</span>
                      </div>
                    </div>
                  </td>

                  {/* 일반 대휴 */}
                  <td className="py-3 px-2.5 text-right font-semibold text-slate-700 border-l border-slate-100 tabular-nums">
                    {s.generalGrantedHours}h
                  </td>
                  <td className="py-3 px-2.5 text-right font-semibold text-slate-600 tabular-nums">
                    {s.generalUsedHours}h
                  </td>
                  <td
                    className={`py-3 px-2.5 text-right font-black tabular-nums ${
                      s.generalRemainingHours < 0 ? 'text-rose-600' : 'text-indigo-900'
                    }`}
                  >
                    {s.generalRemainingHours}h
                    <span className="block text-[10px] font-medium opacity-75">
                      {formatHoursAsDays(s.generalRemainingHours)}
                    </span>
                  </td>

                  {/* 소진 대휴 */}
                  <td className="py-3 px-2.5 text-right font-semibold text-slate-700 border-l border-slate-100 tabular-nums">
                    {s.exhaustGrantedHours}h
                  </td>
                  <td className="py-3 px-2.5 text-right font-semibold text-slate-600 tabular-nums">
                    {s.exhaustUsedHours}h
                  </td>
                  <td
                    className={`py-3 px-2.5 text-right font-black tabular-nums ${
                      s.exhaustRemainingHours < 0 ? 'text-rose-600' : 'text-amber-900'
                    }`}
                  >
                    {s.exhaustRemainingHours}h
                    <span className="block text-[10px] font-medium opacity-75">
                      {formatHoursAsDays(s.exhaustRemainingHours)}
                    </span>
                  </td>

                  {/* 총 잔여 */}
                  <td className="py-3 px-4 text-right border-l border-slate-100 whitespace-nowrap tabular-nums">
                    <span
                      className={`font-black text-sm ${
                        s.totalRemainingHours < 0 ? 'text-rose-600' : 'text-blue-900'
                      }`}
                    >
                      {s.totalRemainingHours}h
                    </span>
                    <span
                      className={`block text-[10px] font-semibold ${
                        s.totalRemainingHours < 0 ? 'text-rose-500' : 'text-slate-500'
                      }`}
                    >
                      {formatHoursAsDays(s.totalRemainingHours)}
                    </span>
                  </td>

                  {/* 승인 대기 */}
                  <td className="py-3 px-4 text-center border-l border-slate-100 whitespace-nowrap">
                    {pendingTotal > 0 ? (
                      <div className="inline-flex flex-col items-center gap-0.5">
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                          대기 {pendingTotal}건
                        </span>
                        <span className="text-[10px] text-slate-400">
                          사용 {s.pendingLeaveRequestCount} · 근무 {s.pendingHolidayWorkCount}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-300">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
