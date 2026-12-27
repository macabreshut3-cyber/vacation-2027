/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertTriangle, Bell, CheckCircle2, X } from 'lucide-react';
import { LeaderAlert } from '../types/leave';
import { TEAM_LEADER } from '../data/team';
import { formatHoursAndDays } from '../utils/leaveHelpers';

interface Props {
  isOpen: boolean;
  alerts: LeaderAlert[];
  mode?: 'LEADER_VIEW' | 'SENT_CONFIRM';
  onAcknowledgeOne?: (alertId: string) => void;
  onAcknowledgeAll?: () => void;
  onClose: () => void;
}

export const LeaderDeficitPopup: React.FC<Props> = ({
  isOpen,
  alerts,
  mode = 'LEADER_VIEW',
  onAcknowledgeOne,
  onAcknowledgeAll,
  onClose,
}) => {
  if (!isOpen || alerts.length === 0) return null;

  const isSentConfirm = mode === 'SENT_CONFIRM';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border-2 border-amber-400">
        {/* Header */}
        <div className="bg-gradient-to-r from-rose-700 to-amber-600 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/15 rounded-xl">
              <Bell className="w-5 h-5 text-amber-200 animate-bounce" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-amber-100 tracking-wide">
                {isSentConfirm
                  ? '팀장님 팝업 알림 전송 완료'
                  : `팀장(${TEAM_LEADER.name} 팀장) 긴급 확인 팝업`}
              </span>
              <h3 className="font-bold text-base">
                대체휴무 마이너스 발생 알림 ({alerts.length}건)
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-banner */}
        <div className="bg-amber-50 px-6 py-3 border-b border-amber-200 text-xs text-amber-950 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          {isSentConfirm ? (
            <span>
              <strong>{TEAM_LEADER.name} 팀장님</strong>께 마이너스 발생 사실이 팝업 알림으로 등록되었습니다. 관리자 모드 진입 시 즉시 확인창이 표시됩니다.
            </span>
          ) : (
            <span>
              사전 협의 완료 후 진행된 <strong>마이너스(잔여 부족) 대체휴무 신청</strong> 내역입니다. 확인 후 결재를 진행해 주세요.
            </span>
          )}
        </div>

        {/* Alert Cards */}
        <div className="p-5 max-h-[55vh] overflow-y-auto space-y-3 bg-slate-50">
          {alerts.map((alert) => {
            const genNeg = alert.generalRemainingAfter < 0;
            const exhNeg = alert.exhaustRemainingAfter < 0;

            return (
              <div
                key={alert.id}
                className="bg-white rounded-xl border border-rose-200 p-4 shadow-2xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900">
                        {alert.employeeName}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {alert.employeeRole} · {alert.employeeId}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                        마이너스 발생
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      사용일: <strong className="text-slate-800">{alert.leaveDate}</strong> · 총{' '}
                      <strong className="text-blue-700">{alert.leaveHours}시간</strong> 신청 (일반{' '}
                      {alert.requestedGeneralHours}h / 소진 {alert.requestedExhaustHours}h)
                    </p>
                  </div>

                  <span className="text-[10px] text-slate-400 whitespace-nowrap">
                    {new Date(alert.timestamp).toLocaleString('ko-KR', {
                      month: 'numeric',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {/* Predicted negative balances */}
                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div
                    className={`rounded-lg px-3 py-2 border ${
                      genNeg
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className="block text-[10px] font-semibold opacity-80">
                      일반 대휴 예상 잔여
                    </span>
                    <span className="font-black">
                      {formatHoursAndDays(alert.generalRemainingAfter)}
                    </span>
                  </div>
                  <div
                    className={`rounded-lg px-3 py-2 border ${
                      exhNeg
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className="block text-[10px] font-semibold opacity-80">
                      소진 대휴 예상 잔여
                    </span>
                    <span className="font-black">
                      {formatHoursAndDays(alert.exhaustRemainingAfter)}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                  {alert.message}
                </div>

                {!isSentConfirm && onAcknowledgeOne && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => onAcknowledgeOne(alert.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-bold transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>확인 처리</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-end gap-2.5">
          {!isSentConfirm && onAcknowledgeAll ? (
            <button
              type="button"
              onClick={onAcknowledgeAll}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>전체 확인 완료</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition"
            >
              확인 및 닫기
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
