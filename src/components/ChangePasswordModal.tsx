/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Lock, X } from 'lucide-react';
import { Employee } from '../types/leave';
import { StorageService } from '../services/storage';

interface Props {
  isOpen: boolean;
  employee: Employee | null;
  onClose: () => void;
  onChanged: () => void;
}

export const ChangePasswordModal: React.FC<Props> = ({
  isOpen,
  employee,
  onClose,
  onChanged,
}) => {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen || !employee) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Verify current password
    if (!StorageService.verifyPassword(employee.id, currentPw)) {
      setError('현재 비밀번호가 일치하지 않습니다.');
      return;
    }

    if (!newPw.trim()) {
      setError('새로운 비밀번호를 입력해 주세요.');
      return;
    }

    if (newPw.length < 2) {
      setError('비밀번호는 최소 2자리 이상이어야 합니다.');
      return;
    }

    if (newPw !== confirmPw) {
      setError('새 비밀번호와 확인 입력이 일치하지 않습니다.');
      return;
    }

    StorageService.setPassword(employee.id, newPw);
    setSuccess(true);

    setTimeout(() => {
      setSuccess(false);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      onChanged();
      onClose();
    }, 1200);
  };

  const handleClose = () => {
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setError('');
    setSuccess(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-500/20 text-blue-300 rounded-xl">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">비밀번호 변경</h3>
              <p className="text-xs text-slate-300">{employee.name} (사번: {employee.id})</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="p-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
            <h4 className="text-base font-bold text-slate-900">비밀번호가 성공적으로 변경되었습니다!</h4>
            <p className="text-xs text-slate-500">다음 확인 시 새 비밀번호를 사용하세요.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-3.5">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                현재 비밀번호
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                placeholder="현재 비밀번호 (최초: 사번)"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                새로운 비밀번호
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="새로운 비밀번호 입력"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                새로운 비밀번호 확인
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                placeholder="새로운 비밀번호 재입력"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
              >
                {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPw ? '비밀번호 숨기기' : '비밀번호 보기'}</span>
              </button>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 px-4 py-2.5 border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl"
              >
                취소
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                변경 저장
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
