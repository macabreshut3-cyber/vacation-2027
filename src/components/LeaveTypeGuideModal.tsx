/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertTriangle, CalendarPlus, CheckCircle2, Clock, Info, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const LeaveTypeGuideModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200">
        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Info className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h2 className="text-lg font-bold">대체 휴무 규정 및 운영 안내</h2>
              <p className="text-xs text-blue-200 mt-0.5">매년 1월 1일 ~ 12월 31일 기준 누적·차감 관리</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Auto-grant rule */}
          <div className="border-2 border-emerald-200 bg-emerald-50/70 rounded-xl p-4 flex items-start gap-3">
            <CalendarPlus className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-950 space-y-1">
              <p className="font-bold text-sm">법정공휴일 · 토요일 · 일요일 근무 자동 발생 기준</p>
              <p>
                개별 담당자가 로그인 후 대한민국 법정공휴일, 토요일 또는 일요일 근무를 등록하고 팀장 승인을 받으면{' '}
                <strong>일반 대휴 1일(8시간)</strong>과 <strong>소진 대휴 0.5일(4시간)</strong>이 자동 적립됩니다.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {/* 소진 대휴 */}
            <div className="border-2 border-amber-200 bg-amber-50/60 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="px-2.5 py-0.5 bg-amber-600 text-white font-bold text-xs rounded">
                  근무 1회 +4h (0.5일)
                </span>
                <span className="text-amber-800 text-xs font-semibold">연말 소멸형</span>
              </div>
              <h3 className="text-base font-bold text-amber-950 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                소진 대휴
              </h3>
              <p className="text-xs text-amber-900 mt-2 leading-relaxed">
                법정공휴일·토·일요일 근무 시 <strong>0.5일(4시간)</strong>씩 적립되며, 매년 연말(12/31) 기준 미사용 시 소멸되는 대휴입니다.
              </p>
            </div>

            {/* 일반 대휴 */}
            <div className="border-2 border-indigo-200 bg-indigo-50/60 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="px-2.5 py-0.5 bg-indigo-600 text-white font-bold text-xs rounded">
                  근무 1회 +8h (1일)
                </span>
                <span className="text-indigo-800 text-xs font-semibold">누적 관리형</span>
              </div>
              <h3 className="text-base font-bold text-indigo-950 flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                일반 대휴
              </h3>
              <p className="text-xs text-indigo-900 mt-2 leading-relaxed">
                법정공휴일·토·일요일 근무 시 <strong>1일(8시간)</strong>씩 적립되며, 대체휴무 사용 시 차감 방식으로 누적 관리됩니다.
              </p>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2.5">
            <h4 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              핵심 운영 규칙
            </h4>
            <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
              <li>
                <strong>1. 근무 시간 기준:</strong> 08:30 ~ 17:30 (점심 12:30 ~ 13:30 / 1일 8시간 기준)이며 1시간 단위로 신청 가능합니다.
              </li>
              <li>
                <strong>2. 마이너스 발생 경고 및 팀장 알림:</strong> 잔여 시간보다 많이 신청하여 마이너스가 발생하면 사전 협의 경고창이 표시되며, <strong>[다음으로 넘김]</strong>을 누르면 팀장님께 팝업으로 알림이 전달됩니다.
              </li>
              <li>
                <strong>3. 승인 전 수정 가능:</strong> 잘못 입력한 휴일 근무 등록 또는 대체휴무 사용 신청 건은 결재 승인 전(대기 상태)에 <strong>[내 내역 / 승인전 수정]</strong> 탭에서 언제든 수정·취소할 수 있습니다.
              </li>
              <li>
                <strong>4. 사내 웹 실시간 알림:</strong> 외부 이메일 발송 없이 모든 신청·수정·승인·반려 및 마이너스 경고는 사내 웹 알림 센터와 팝업으로만 처리됩니다.
              </li>
              <li>
                <strong>5. 메인 현황판 공개:</strong> 메인 화면에서 당월+익월 휴무 달력과 팀원별 대휴 누적/사용/잔여 현황을 한눈에 확인할 수 있습니다.
              </li>
            </ul>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-sm font-semibold transition shadow-xs"
          >
            확인했습니다
          </button>
        </div>
      </div>
    </div>
  );
};
