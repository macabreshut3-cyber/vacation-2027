/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertTriangle, ArrowRight, X } from 'lucide-react';
import {
  NEGATIVE_BALANCE_WARNING_TEXT,
  formatHoursAndDays,
} from '../utils/leaveHelpers';

interface Props {
  isOpen: boolean;
  onCancel: () => void;
  onProceed: () => void;
  employeeName: string;
  leaveDate: string;
  currentGeneralRemaining: number;
  requestedGeneralHours: number;
  generalAfter: number;
  currentExhaustRemaining: number;
  requestedExhaustHours: number;
  exhaustAfter: number;
  actionLabel?: string;
}

export const NegativeBalanceWarningModal: React.FC<Props> = ({
  isOpen,
  onCancel,
  onProceed,
  employeeName,
  leaveDate,
  currentGeneralRemaining,
  requestedGeneralHours,
  generalAfter,
  currentExhaustRemaining,
  requestedExhaustHours,
  exhaustAfter,
  actionLabel = '다음으로 넘김',
}) => {
  if (!isOpen) return null;

  const isGeneralNegative = requestedGeneralHours > 0 && generalAfter < 0;
  const isExhaustNegative = requestedExhaustHours > 0 && exhaustAfter < 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border-2 border-rose-300">
        {/* Header */}
        <div className="bg-rose-600 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/15 rounded-xl">
              <AlertTriangle className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <h3 className="font-bold text-base">대체휴무 잔여 부족 경고</h3>
              <p className="text-xs text-rose-100 mt-0.5">
                {employeeName}님 · 사용일 {leaveDate}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Required Exact Warning Message */}
          <div className="bg-rose-50 border-2 border-rose-200 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <p className="text-sm font-bold text-rose-950 leading-relaxed">
              {NEGATIVE_BALANCE_WARNING_TEXT}
            </p>
          </div>

          {/* Detailed Projection Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="py-2.5 px-3">구분</th>
                  <th className="py-2.5 px-3 text-right">현재 잔여</th>
                  <th className="py-2.5 px-3 text-right">신청 시간</th>
                  <th className="py-2.5 px-3 text-right">신청 후 잔여</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className={isGeneralNegative ? 'bg-rose-50/70' : 'bg-white'}>
                  <td className="py-3 px-3 font-bold text-indigo-900">일반 대휴</td>
                  <td
                    className={`py-3 px-3 text-right font-semibold ${
                      currentGeneralRemaining < 0 ? 'text-rose-600' : 'text-slate-700'
                    }`}
                  >
                    {formatHoursAndDays(currentGeneralRemaining)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-slate-700">
                    -{requestedGeneralHours}시간
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-black ${
                      generalAfter < 0 ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {formatHoursAndDays(generalAfter)}
                    {isGeneralNegative && (
                      <span className="ml-1 inline-block px-1.5 py-0.5 text-[10px] rounded bg-rose-600 text-white font-bold">
                        부족
                      </span>
                    )}
                  </td>
                </tr>
                <tr className={isExhaustNegative ? 'bg-rose-50/70' : 'bg-white'}>
                  <td className="py-3 px-3 font-bold text-amber-900">소진 대휴</td>
                  <td
                    className={`py-3 px-3 text-right font-semibold ${
                      currentExhaustRemaining < 0 ? 'text-rose-600' : 'text-slate-700'
                    }`}
                  >
                    {formatHoursAndDays(currentExhaustRemaining)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-slate-700">
                    -{requestedExhaustHours}시간
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-black ${
                      exhaustAfter < 0 ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {formatHoursAndDays(exhaustAfter)}
                    {isExhaustNegative && (
                      <span className="ml-1 inline-block px-1.5 py-0.5 text-[10px] rounded bg-rose-600 text-white font-bold">
                        부족
                      </span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            ※ <strong>[{actionLabel}]</strong> 버튼을 누르시면 마이너스 발생 내역이 신청서에 표시되며, 팀장님 화면에 즉시 경고 팝업으로 전달됩니다.
          </p>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold rounded-xl transition"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onProceed}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
