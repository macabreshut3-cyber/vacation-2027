/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { Employee } from '../types/leave';
import { StorageService } from '../services/storage';

interface Props {
  isOpen: boolean;
  employee: Employee | null;
  onClose: () => void;
  onSuccess: (employee: Employee) => void;
}

export const EmployeeAuthModal: React.FC<Props> = ({
  isOpen,
  employee,
  onClose,
  onSuccess,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !employee) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!password.trim()) {
      setError('비밀번호를 입력해 주세요.');
      return;
    }

    const isValid = StorageService.verifyPassword(employee.id, password);
    if (isValid) {
      setPassword('');
      setError('');
      onSuccess(employee);
    } else {
      setError('비밀번호가 일치하지 않습니다. (최초 비밀번호는 사번과 동일)');
    }
  };

  const handleClose = () => {
    setPassword('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-gradient-to-r from-blue-900 to-indigo-950 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-500/20 text-blue-300 rounded-xl">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">본인 확인 (비밀번호 입력)</h3>
              <p className="text-xs text-blue-200">누적 사용량 조회 보안 인증</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-semibold">담당자:</span>
              <span className="font-bold text-slate-900 text-sm">
                {employee.name} ({employee.role})
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-semibold">사번:</span>
              <span className="font-mono font-bold text-blue-700">{employee.id}</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700">비밀번호 입력</label>
              <span className="text-[11px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded font-medium">
                최초 비밀번호: {employee.id}
              </span>
            </div>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoFocus
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="비밀번호를 입력하세요"
                className={`w-full px-4 py-2.5 pl-10 pr-10 text-sm rounded-xl border bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 transition ${
                  error
                    ? 'border-rose-400 focus:ring-rose-400 text-rose-900'
                    : 'border-slate-300 focus:ring-blue-500 text-slate-900'
                }`}
              />
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1 text-slate-400 hover:text-slate-600 absolute right-3 top-2.5 transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <p className="flex items-center gap-1.5 text-xs text-rose-600 font-medium mt-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {error}
              </p>
            )}
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            ※ 개인 프라이버시 보호를 위해 본인 비밀번호를 입력해야 누적 사용량 및 상세 내역이 잠금 해제됩니다.
          </p>

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2.5 border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl transition"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition"
            >
              확인 및 잠금 해제
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
