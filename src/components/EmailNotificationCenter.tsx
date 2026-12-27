/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { EmailNotification } from '../types/leave';
import { Bell, CheckCircle2, Clock, Eye, RotateCcw, Search, Send, Trash2, XCircle } from 'lucide-react';
import { EmailPreviewModal } from './EmailPreviewModal';
import { EmailPayload } from '../utils/emailTemplate';

interface Props {
  emails: EmailNotification[];
  onClearAll?: () => void;
}

export const EmailNotificationCenter: React.FC<Props> = ({ emails, onClearAll }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmail, setSelectedEmail] = useState<EmailNotification | null>(null);

  const filtered = emails.filter((item) => {
    const q = searchTerm.toLowerCase();
    return (
      item.subject.toLowerCase().includes(q) ||
      item.to.toLowerCase().includes(q) ||
      item.recipientName.toLowerCase().includes(q) ||
      item.bodyText.toLowerCase().includes(q)
    );
  });

  const previewPayload: EmailPayload | null = selectedEmail
    ? {
        to: selectedEmail.to,
        from: selectedEmail.from,
        recipientName: selectedEmail.recipientName,
        senderName: selectedEmail.from.includes('taekyung') ? '강태경 팀장' : '신청 담당자',
        subject: selectedEmail.subject,
        bodyText: selectedEmail.bodyText,
        bodyHtml: selectedEmail.bodyHtml,
      }
    : null;

  return (
    <div className="space-y-4">
      {/* Search and control bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl border border-blue-200">
            <Bell className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              사내 웹 실시간 알림 수신함
              <span className="text-xs bg-blue-100 text-blue-800 font-semibold px-2.5 py-0.5 rounded-full">
                총 {emails.length}건 등록
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              외부 메일 발송 없이 <strong>사내 웹에서 실시간으로 등록 및 수신된 결재 요청, 승인, 반려, 취소 알람</strong> 내역입니다.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="수신자, 알림 내용 검색..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {emails.length > 0 && onClearAll && (
            <button
              onClick={onClearAll}
              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
              title="알림 기록 모두 비우기"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-xs">
          <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400 mb-3">
            <Bell className="w-6 h-6 text-slate-400" />
          </div>
          <p className="text-sm font-semibold text-slate-700">등록된 웹 알림이 없습니다.</p>
          <p className="text-xs text-slate-400 mt-1">
            대체 휴무를 신청하거나 관리자가 승인/취소하면 실시간 웹 알람이 여기에 기록됩니다.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const isToLeader = item.trigger === 'REQUEST_SUBMITTED';
              const isApproved = item.trigger === 'APPROVED';
              const isCancelled = item.trigger === 'CANCELLED';

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedEmail(item)}
                  className="p-4 hover:bg-blue-50/50 cursor-pointer transition flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`p-2.5 rounded-xl mt-0.5 shrink-0 ${
                        isToLeader
                          ? 'bg-amber-100 text-amber-800'
                          : isApproved
                          ? 'bg-emerald-100 text-emerald-800'
                          : isCancelled
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {isToLeader ? (
                        <Bell className="w-4 h-4" />
                      ) : isApproved ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : isCancelled ? (
                        <RotateCcw className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                            isToLeader
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : isApproved
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : isCancelled
                              ? 'bg-slate-100 text-slate-700 border border-slate-300'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {isToLeader
                            ? '🔔 팀장 결재 요청 알림'
                            : isApproved
                            ? '✓ 승인 완료 알림'
                            : isCancelled
                            ? '↩️ 사용 취소 알림'
                            : '✕ 반려 알림'}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(item.timestamp).toLocaleString('ko-KR')}
                        </span>
                        <span className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded font-medium">
                          웹 알람
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 mt-1 line-clamp-1">
                        {item.subject}
                      </h4>

                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                        <span>
                          수신 담당자: <strong className="text-slate-700">{item.recipientName}</strong>
                        </span>
                        <span className="text-slate-300">•</span>
                        <span>
                          발신: {item.from}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEmail(item);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      알림 내용 보기
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      <EmailPreviewModal
        isOpen={!!selectedEmail}
        onClose={() => setSelectedEmail(null)}
        payload={previewPayload}
        modeText="사내 웹 실시간 알림 전문"
      />
    </div>
  );
};
