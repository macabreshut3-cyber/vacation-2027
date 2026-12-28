/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Employee, LeaveBalance, LeaveRequest } from '../types/leave';

export const TEAM_MEMBERS: Employee[] = [
  {
    id: '1815',
    name: '강태경',
    email: 'taekyung.kang@ksdb.co.kr',
    role: '팀장',
    isTeamLeader: true,
  },
  {
    id: '1699',
    name: '우현서',
    email: 'hyunseo.woo@ksdb.co.kr',
    role: '팀원',
  },
  {
    id: '2565',
    name: '송창민',
    email: 'changmin.song@ksdb.co.kr',
    role: '팀원',
  },
  {
    id: '2601',
    name: '장재욱',
    email: 'jaewook.jang@ksdv.co.kr',
    role: '팀원',
  },
  {
    id: '2488',
    name: '전홍만',
    email: 'hongman.jeon@ksdb.co.kr',
    role: '팀원',
  },
  {
    id: '2690',
    name: '김희재',
    email: 'heejae.kim@ksdb.co.kr',
    role: '팀원',
  },
];

export const TEAM_LEADER = TEAM_MEMBERS.find((m) => m.isTeamLeader) || TEAM_MEMBERS[0];

// 최초 적립/사용량은 0으로 시작하며, 법정공휴일·토·일요일 근무 승인 시 일반 8h(1일) + 소진 4h(0.5일) 자동 누적됩니다.
export const DEFAULT_BALANCES_2027: LeaveBalance[] = TEAM_MEMBERS.map((m) => ({
  employeeId: m.id,
  year: 2027,
  exhaustGrantedHours: 0,
  exhaustUsedHours: 0,
  generalGrantedHours: 0,
  generalUsedHours: 0,
}));

export const INITIAL_LEAVE_REQUESTS: LeaveRequest[] = [];
