/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Bell, Check, CheckCircle2, Copy, Send, X } from 'lucide-react';
import { EmailPayload } from '../utils/emailTemplate';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  payload: EmailPayload | null;
  modeText?: string;
}

export const EmailPreviewModal: React.FC<Props> = ({
  isOpen,
  onClose,
  payload,
  modeText = '사내 웹 알림 안내',
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !payload) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(`${payload.subject}\n\n${payload.bodyText}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/20 text-blue-400 rounded-xl border border-blue-400/30">
              <Bell className="w-5 h-5 text-blue-300 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
                <span className="text-xs font-semibold text-emerald-400 tracking-wide">
                  웹 실시간 알림 등록 완료 (메일 미발송 • 웹 알람)
                </span>
              </div>
              <h2 className="text-base font-bold text-white mt-0.5">{modeText}</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Web Alert Notice bar */}
        <div className="bg-blue-50 px-6 py-3 border-b border-blue-100 flex items-center justify-between text-xs text-blue-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              외부 이메일 발송 없이 <strong>사내 웹 알림 센터 및 대시보드</strong>로 실시간 알람이 즉시 등록되었습니다.
            </span>
          </div>
          <span className="bg-blue-200/80 text-blue-950 px-2 py-0.5 rounded-full font-bold text-[11px]">
            웹 알람 완료
          </span>
        </div>

        {/* Notification Metadata */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 text-xs space-y-2">
          <div className="grid grid-cols-[70px_1fr] items-center">
            <span className="text-slate-500 font-semibold">발신 담당:</span>
            <span className="text-slate-900 font-medium">
              {payload.senderName} ({payload.from})
            </span>
          </div>
          <div className="grid grid-cols-[70px_1fr] items-center">
            <span className="text-slate-500 font-semibold">알림 수신:</span>
            <span className="text-slate-900 font-bold text-blue-700">
              {payload.recipientName} ({payload.to})
            </span>
          </div>
          <div className="grid grid-cols-[70px_1fr] items-start pt-1">
            <span className="text-slate-500 font-semibold">알림 제목:</span>
            <span className="text-slate-900 font-bold">{payload.subject}</span>
          </div>
        </div>

        {/* Notification Preview Content */}
        <div className="p-6 max-h-[380px] overflow-y-auto">
          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div
              className="p-2 bg-white"
              dangerouslySetInnerHTML={{ __html: payload.bodyHtml }}
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:border-slate-400 text-slate-700 text-xs font-semibold rounded-lg shadow-xs hover:bg-slate-100 transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700 font-bold">알림 내용 복사됨!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>알림 텍스트 복사</span>
              </>
            )}
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
          >
            확인 및 닫기
          </button>
        </div>
      </div>
    </div>
  );
};
