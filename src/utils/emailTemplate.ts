/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HolidayWorkRecord, LeaderAlert, LeaveRequest } from '../types/leave';
import { TEAM_LEADER } from '../data/team';
import { formatHoursAndDays } from './leaveHelpers';

export interface EmailPayload {
  to: string;
  from: string;
  recipientName: string;
  senderName: string;
  subject: string;
  bodyText: string;
  bodyHtml: string;
}

export function getLeaveTypeText(req: LeaveRequest): string {
  if (req.leaveType === 'COMBINED') {
    return `복합 대휴 (소진 ${req.exhaustHours || 0}시간 + 일반 ${req.generalHours || 0}시간)`;
  }
  return req.leaveType === 'EXHAUST' ? '소진 대휴' : '일반 대휴';
}

export function getLeaveTypeSubtext(req: LeaveRequest): string {
  if (req.leaveType === 'COMBINED') {
    return `※ 복합 대휴: 소진 대휴 ${req.exhaustHours || 0}시간(소멸형) 및 일반 대휴 ${req.generalHours || 0}시간(잔여관리형)을 함께 사용합니다.`;
  }
  return req.leaveType === 'EXHAUST'
    ? '※ 소진 대휴: 법정공휴일/토요일 근무 시 0.5일(4시간) 자동 적립, 연말(12/31) 미사용 시 소멸됩니다.'
    : '※ 일반 대휴: 법정공휴일/토요일 근무 시 1일(8시간) 자동 적립, 사용 시 차감 관리됩니다.';
}

export function generateRequestEmailToLeader(req: LeaveRequest): EmailPayload {
  const typeText = getLeaveTypeText(req);
  const typeSubtext = getLeaveTypeSubtext(req);

  const subject = `[대체휴무 신청] ${req.employeeName} ${req.employeeRole} (${typeText} 총 ${req.hours}시간 결재 요청)`;

  const bodyText = `
안녕하세요 강태경 팀장님,

${req.employeeName} ${req.employeeRole}(사번: ${req.employeeId})님의 대체 휴무 신청 내역입니다.
내용을 확인하시고 승인 또는 반려 처리를 부탁드립니다.

---------------------------------------------------------
[대체 휴무 신청 상세 정보]
1. 신 청 자 : ${req.employeeName} (${req.employeeRole} / 사번: ${req.employeeId})
2. 이 메 일 : ${req.employeeEmail}
3. 휴무 종류: ${typeText}
   ${typeSubtext}
4. 사용 일정: ${req.date} ${req.startTime ? `(${req.startTime} ~ ${req.endTime})` : ''}
5. 사용 시간: ${req.hours} 시간
${req.reason ? `6. 신청 사유: ${req.reason}` : ''}
${req.workEvidenceDate ? `7. 발생 근거일: ${req.workEvidenceDate}` : ''}
8. 신청 일시: ${new Date(req.appliedAt).toLocaleString('ko-KR')}
---------------------------------------------------------

* 본 메일은 KSDB 대체 휴무 관리 시스템에서 자동으로 발송되었습니다.
* 시스템 내 관리자 모드(팀장 전용)에서 승인/반려 처리가 가능합니다.
`.trim();

  const bodyHtml = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: #ffffff;">
  <div style="background: #1e3a8a; padding: 20px 24px; color: #ffffff;">
    <h2 style="margin: 0; font-size: 18px; font-weight: 700;">[KSDB] 대체 휴무 사용 신청서</h2>
    <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">팀장 결재 요청 메일입니다.</p>
  </div>
  <div style="padding: 24px; color: #334155; font-size: 14px; line-height: 1.6;">
    <p>안녕하세요 <strong>강태경 팀장님</strong>,</p>
    <p><strong>${req.employeeName} ${req.employeeRole}</strong>(사번: ${req.employeeId})님이 대체 휴무를 신청하였습니다.<br/>
    상세 내역을 확인하시고 결재를 진행해 주시기 바랍니다.</p>
    
    <div style="background: #f8fafc; border-left: 4px solid #3b82f6; padding: 16px; margin: 20px 0; border-radius: 4px;">
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="width: 100px; padding: 6px 0; color: #64748b; font-weight: 600;">신청 담당자</td>
          <td style="padding: 6px 0; font-weight: 700; color: #0f172a;">${req.employeeName} (${req.employeeRole} / 사번: ${req.employeeId})</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600;">휴무 종류</td>
          <td style="padding: 6px 0;">
            <span style="display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 12px; font-weight: 700; background: ${
              req.leaveType === 'EXHAUST' ? '#fef3c7; color: #b45309;' : '#e0e7ff; color: #3730a3;'
            }">
              ${typeText}
            </span>
            <div style="font-size: 12px; color: #64748b; margin-top: 4px;">${typeSubtext}</div>
          </td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600;">사용 일정</td>
          <td style="padding: 6px 0; font-weight: 700; color: #1e293b;">${req.date} ${req.startTime ? `(${req.startTime} ~ ${req.endTime})` : ''}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600;">사용 시간</td>
          <td style="padding: 6px 0; font-weight: 700; color: #2563eb; font-size: 15px;">${req.hours} 시간</td>
        </tr>
        ${
          req.reason
            ? `<tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600; vertical-align: top;">신청 사유</td>
          <td style="padding: 6px 0; color: #334155; line-height: 1.5;">${req.reason}</td>
        </tr>`
            : ''
        }
        ${
          req.workEvidenceDate
            ? `<tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600;">발생 원인일</td>
          <td style="padding: 6px 0; color: #475569;">${req.workEvidenceDate} (근무 근거)</td>
        </tr>`
            : ''
        }
      </table>
    </div>
    
    <p style="font-size: 13px; color: #64748b;">
      ※ 시스템 관리자 모드에서 [승인] 또는 [반려] 버튼을 통해 즉시 결재 처리할 수 있습니다.
    </p>
  </div>
  <div style="background: #f1f5f9; padding: 14px 24px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0;">
    KSDB IT 시스템팀 • 대체 휴무 관리 포털
  </div>
</div>
`.trim();

  return {
    to: TEAM_LEADER.email,
    from: req.employeeEmail,
    recipientName: `${TEAM_LEADER.name} 팀장`,
    senderName: `${req.employeeName} ${req.employeeRole}`,
    subject,
    bodyText,
    bodyHtml,
  };
}

export function generateApprovalEmailToEmployee(
  req: LeaveRequest,
  isApproved: boolean,
  comment?: string
): EmailPayload {
  const typeText = getLeaveTypeText(req);
  const statusKo = isApproved ? '승인' : '반려';
  const subject = `[대체휴무 ${statusKo}] ${req.employeeName}님, 신청하신 대체휴무(${req.date}, ${typeText} 총 ${req.hours}시간)가 ${statusKo}되었습니다.`;

  const bodyText = `
안녕하세요 ${req.employeeName} ${req.employeeRole}님,

신청하신 대체 휴무 건에 대해 팀장 결재 결과가 등록되었습니다.

---------------------------------------------------------
[결재 결과 안내]
* 결 재 상 태 : [${statusKo}]
* 대 휴 종 류 : ${typeText}
* 사 용 일 정 : ${req.date} ${req.startTime ? `(${req.startTime} ~ ${req.endTime})` : ''}
* 사 용 시 간 : ${req.hours} 시간
${req.reason ? `* 신 청 사 유 : ${req.reason}\n` : ''}* 결재자(팀장): ${TEAM_LEADER.name} 팀장
* 팀장 코멘트: ${comment || (isApproved ? '승인 완료되었습니다.' : '반려되었습니다.')}
---------------------------------------------------------

대체 휴무 잔여 시간 및 내역은 사내 [대체 휴무 관리 시스템] 내 [내 사용 내역]에서 사번(${req.employeeId})을 입력하여 확인하실 수 있습니다.

감사합니다.
KSDB IT 운영팀
`.trim();

  const bodyHtml = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: #ffffff;">
  <div style="background: ${isApproved ? '#059669' : '#dc2626'}; padding: 20px 24px; color: #ffffff;">
    <h2 style="margin: 0; font-size: 18px; font-weight: 700;">[KSDB] 대체 휴무 결재 완료 (${statusKo})</h2>
    <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">신청하신 대체 휴무 결과 안내 메일입니다.</p>
  </div>
  <div style="padding: 24px; color: #334155; font-size: 14px; line-height: 1.6;">
    <p>안녕하세요 <strong>${req.employeeName} ${req.employeeRole}님</strong>,</p>
    <p>신청하신 대체 휴무가 아래와 같이 
      <strong style="color: ${isApproved ? '#059669' : '#dc2626'}; font-size: 15px;">[${statusKo}]</strong> 
      처리되었습니다.
    </p>
    
    <div style="background: #f8fafc; border-left: 4px solid ${isApproved ? '#10b981' : '#ef4444'}; padding: 16px; margin: 20px 0; border-radius: 4px;">
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="width: 100px; padding: 6px 0; color: #64748b; font-weight: 600;">결재 상태</td>
          <td style="padding: 6px 0; font-weight: 700; color: ${isApproved ? '#059669' : '#dc2626'};">
            ${isApproved ? '✓ 승인 완료' : '✕ 반려 (재신청 필요)'}
          </td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600;">대휴 종류</td>
          <td style="padding: 6px 0; font-weight: 600;">${typeText}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600;">사용 일정</td>
          <td style="padding: 6px 0; font-weight: 700; color: #1e293b;">${req.date} ${req.startTime ? `(${req.startTime} ~ ${req.endTime})` : ''}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600;">사용 시간</td>
          <td style="padding: 6px 0; font-weight: 700; color: #2563eb;">${req.hours} 시간</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600; vertical-align: top;">팀장 의견</td>
          <td style="padding: 6px 0; color: #0f172a; font-weight: 500;">${comment || (isApproved ? '승인 처리되었습니다. 좋은 휴식 되세요.' : '사유 보완 후 재신청 바랍니다.')}</td>
        </tr>
      </table>
    </div>

    <p style="font-size: 13px; color: #64748b;">
      ※ 개별 잔여 대휴 시간 및 누적 내역은 본인 사번(${req.employeeId})으로 [내 사용 내역]에서 안전하게 확인하실 수 있습니다.
    </p>
  </div>
  <div style="background: #f1f5f9; padding: 14px 24px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0;">
    KSDB IT 시스템팀 • 결재자: ${TEAM_LEADER.name} 팀장 (${TEAM_LEADER.email})
  </div>
</div>
`.trim();

  return {
    to: req.employeeEmail,
    from: TEAM_LEADER.email,
    recipientName: `${req.employeeName} ${req.employeeRole}`,
    senderName: `${TEAM_LEADER.name} 팀장`,
    subject,
    bodyText,
    bodyHtml,
  };
}

export function generateCancellationEmailToEmployee(
  req: LeaveRequest,
  cancelReason?: string
): EmailPayload {
  const typeText = getLeaveTypeText(req);
  const subject = `[대체휴무 사용 취소] ${req.employeeName}님, 대체휴무(${req.date}, ${typeText} 총 ${req.hours}시간) 사용이 취소(원복)되었습니다.`;

  const bodyText = `
안녕하세요 ${req.employeeName} ${req.employeeRole}님,

신청 및 승인되었던 대체 휴무 건이 관리자(팀장)에 의해 사용 취소 및 시간 복원(원복) 처리되었습니다.

---------------------------------------------------------
[사용 취소 상세 내역]
* 상 태 : [사용 취소 (승인 취소 / 시간 원복)]
* 대 휴 종 류 : ${typeText}
* 사 용 일 정 : ${req.date} ${req.startTime ? `(${req.startTime} ~ ${req.endTime})` : ''}
* 환 원 시 간 : ${req.hours} 시간 (사용량에서 차감 복구됨)
* 취 소 사 유 : ${cancelReason || '관리자 요청에 의한 사용 취소'}
* 처 리 자 : ${TEAM_LEADER.name} 팀장
---------------------------------------------------------

차감되었던 대체 휴무 시간은 정상적으로 원복되었으며, 사내 [내 사용 내역]에서 사번(${req.employeeId})을 입력하여 확인하실 수 있습니다.

감사합니다.
KSDB IT 운영팀
`.trim();

  const bodyHtml = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: #ffffff;">
  <div style="background: #475569; padding: 20px 24px; color: #ffffff;">
    <h2 style="margin: 0; font-size: 18px; font-weight: 700;">[KSDB] 대체 휴무 사용 취소 안내</h2>
    <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">신청/승인되었던 대체 휴무가 취소되었습니다.</p>
  </div>
  <div style="padding: 24px; color: #334155; font-size: 14px; line-height: 1.6;">
    <p>안녕하세요 <strong>${req.employeeName} ${req.employeeRole}님</strong>,</p>
    <p>아래 대체 휴무 건이 관리자에 의해 <strong style="color: #e11d48; font-size: 15px;">[사용 취소 및 시간 원복]</strong> 처리되었습니다.</p>
    
    <div style="background: #f8fafc; border-left: 4px solid #64748b; padding: 16px; margin: 20px 0; border-radius: 4px;">
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="width: 100px; padding: 6px 0; color: #64748b; font-weight: 600;">상태</td>
          <td style="padding: 6px 0; font-weight: 700; color: #e11d48;">사용 취소 (시간 원복)</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600;">대휴 종류</td>
          <td style="padding: 6px 0; font-weight: 600;">${typeText}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600;">사용 일정</td>
          <td style="padding: 6px 0; font-weight: 700; color: #1e293b;">${req.date} ${req.startTime ? `(${req.startTime} ~ ${req.endTime})` : ''}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600;">환원 시간</td>
          <td style="padding: 6px 0; font-weight: 700; color: #059669; font-size: 15px;">+${req.hours} 시간 원복</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b; font-weight: 600; vertical-align: top;">취소 사유</td>
          <td style="padding: 6px 0; color: #0f172a; font-weight: 500;">${cancelReason || '관리자 요청에 의한 사용 취소'}</td>
        </tr>
      </table>
    </div>

    <p style="font-size: 13px; color: #64748b;">
      ※ 복구된 대체 휴무 시간은 [내 사용 내역]에서 사번(${req.employeeId})으로 바로 확인하실 수 있습니다.
    </p>
  </div>
  <div style="background: #f1f5f9; padding: 14px 24px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0;">
    KSDB IT 시스템팀 • 처리자: ${TEAM_LEADER.name} 팀장 (${TEAM_LEADER.email})
  </div>
</div>
`.trim();

  return {
    to: req.employeeEmail,
    from: TEAM_LEADER.email,
    recipientName: `${req.employeeName} ${req.employeeRole}`,
    senderName: `${TEAM_LEADER.name} 팀장`,
    subject,
    bodyText,
    bodyHtml,
  };
}

export function generateHolidayWorkEmailToLeader(record: HolidayWorkRecord): EmailPayload {
  const dayLabel =
    record.dayType === 'HOLIDAY_SATURDAY'
      ? `${record.holidayName || '법정공휴일'} (토요일)`
      : record.dayType === 'HOLIDAY'
      ? `${record.holidayName || '법정공휴일'}`
      : '토요일 근무';

  const subject = `[휴일근무 적립 요청] ${record.employeeName} ${record.employeeRole} - ${record.workDate} (${dayLabel})`;

  const bodyText = `
안녕하세요 ${TEAM_LEADER.name} 팀장님,

${record.employeeName} ${record.employeeRole}(사번: ${record.employeeId})님의 휴일/토요일 근무 적립 요청이 등록되었습니다.

[휴일/토요일 근무 상세 정보]
- 담당자: ${record.employeeName} (${record.employeeRole} / 사번: ${record.employeeId})
- 근무일: ${record.workDate} (${dayLabel})
- 자동 발생 예정: 일반 대휴 +${formatHoursAndDays(record.generalEarnedHours)}, 소진 대휴 +${formatHoursAndDays(record.exhaustEarnedHours)}
- 근무 내용: ${record.reason || '-'}

* 관리자 모드에서 승인 시 위 대휴 시간이 즉시 누적 적립됩니다. (사내 웹 알림)
`.trim();

  const bodyHtml = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: #ffffff;">
  <div style="background: #065f46; padding: 18px 22px; color: #ffffff;">
    <h2 style="margin: 0; font-size: 17px; font-weight: 700;">[KSDB] 휴일/토요일 근무 적립 요청</h2>
    <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.9;">팀장 승인 시 일반 대휴 1일 + 소진 대휴 0.5일이 자동 적립됩니다.</p>
  </div>
  <div style="padding: 20px 22px; color: #334155; font-size: 13px; line-height: 1.6;">
    <p><strong>${record.employeeName} ${record.employeeRole}</strong>(사번: ${record.employeeId})님이 휴일/토요일 근무를 등록했습니다.</p>
    <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 14px; margin: 14px 0; border-radius: 4px;">
      <div><strong>근무일:</strong> ${record.workDate} (${dayLabel})</div>
      <div><strong>일반 대휴 적립:</strong> +${formatHoursAndDays(record.generalEarnedHours)}</div>
      <div><strong>소진 대휴 적립:</strong> +${formatHoursAndDays(record.exhaustEarnedHours)}</div>
      <div><strong>근무 내용:</strong> ${record.reason || '-'}</div>
    </div>
    <p style="font-size: 12px; color: #64748b;">※ 관리자 모드 [결재 대기 승인함]에서 승인/반려 처리가 가능합니다.</p>
  </div>
</div>
`.trim();

  return {
    to: TEAM_LEADER.email,
    from: record.employeeEmail,
    recipientName: `${TEAM_LEADER.name} 팀장`,
    senderName: `${record.employeeName} ${record.employeeRole}`,
    subject,
    bodyText,
    bodyHtml,
  };
}

export function generateHolidayWorkApprovalEmailToEmployee(
  record: HolidayWorkRecord,
  isApproved: boolean,
  comment?: string
): EmailPayload {
  const statusKo = isApproved ? '승인' : '반려';
  const subject = `[휴일근무 적립 ${statusKo}] ${record.employeeName}님, ${record.workDate} 근무 건이 ${statusKo}되었습니다.`;

  const bodyText = `
안녕하세요 ${record.employeeName} ${record.employeeRole}님,

등록하신 ${record.workDate} 휴일/토요일 근무 건이 [${statusKo}] 처리되었습니다.
${
  isApproved
    ? `- 적립 완료: 일반 대휴 +${formatHoursAndDays(record.generalEarnedHours)}, 소진 대휴 +${formatHoursAndDays(record.exhaustEarnedHours)}`
    : '- 반려되어 대휴 시간이 적립되지 않았습니다.'
}
- 팀장 의견: ${comment || (isApproved ? '승인 완료되었습니다.' : '반려되었습니다.')}
`.trim();

  const bodyHtml = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: #ffffff;">
  <div style="background: ${isApproved ? '#059669' : '#dc2626'}; padding: 18px 22px; color: #ffffff;">
    <h2 style="margin: 0; font-size: 17px; font-weight: 700;">[KSDB] 휴일/토요일 근무 적립 ${statusKo}</h2>
  </div>
  <div style="padding: 20px 22px; color: #334155; font-size: 13px; line-height: 1.6;">
    <p><strong>${record.employeeName} ${record.employeeRole}</strong>님의 <strong>${record.workDate}</strong> 근무 등록 건이 <strong>[${statusKo}]</strong> 되었습니다.</p>
    <div style="background: #f8fafc; border-left: 4px solid ${isApproved ? '#10b981' : '#ef4444'}; padding: 14px; margin: 14px 0; border-radius: 4px;">
      ${
        isApproved
          ? `<div><strong>적립 내역:</strong> 일반 +${formatHoursAndDays(record.generalEarnedHours)} / 소진 +${formatHoursAndDays(record.exhaustEarnedHours)}</div>`
          : `<div><strong>처리 안내:</strong> 반려 처리되어 대휴가 적립되지 않았습니다.</div>`
      }
      <div><strong>팀장 의견:</strong> ${comment || (isApproved ? '승인 완료되었습니다.' : '반려되었습니다.')}</div>
    </div>
  </div>
</div>
`.trim();

  return {
    to: record.employeeEmail,
    from: TEAM_LEADER.email,
    recipientName: `${record.employeeName} ${record.employeeRole}`,
    senderName: `${TEAM_LEADER.name} 팀장`,
    subject,
    bodyText,
    bodyHtml,
  };
}

export function generateDeficitAlertToLeader(alert: LeaderAlert): EmailPayload {
  const subject = `[마이너스 발생 경고] ${alert.employeeName} ${alert.employeeRole} - ${alert.leaveDate} (${alert.leaveHours}시간 신청)`;
  const bodyText = `
[팀장 긴급 알림 - 대체휴무 마이너스 발생]
- 담당자: ${alert.employeeName} (${alert.employeeRole} / 사번: ${alert.employeeId})
- 사용일: ${alert.leaveDate} (총 ${alert.leaveHours}시간: 일반 ${alert.requestedGeneralHours}h / 소진 ${alert.requestedExhaustHours}h)
- 신청 후 일반 대휴 잔여: ${formatHoursAndDays(alert.generalRemainingAfter)}
- 신청 후 소진 대휴 잔여: ${formatHoursAndDays(alert.exhaustRemainingAfter)}
- 안내: ${alert.message}
`.trim();

  const bodyHtml = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #fecdd3; border-radius: 8px; overflow: hidden; background: #ffffff;">
  <div style="background: #be123c; padding: 18px 22px; color: #ffffff;">
    <h2 style="margin: 0; font-size: 17px; font-weight: 700;">[KSDB] 대체휴무 마이너스 발생 경고</h2>
    <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.9;">사전 협의 확인 후 '다음으로 넘김'이 선택되었습니다.</p>
  </div>
  <div style="padding: 20px 22px; color: #334155; font-size: 13px; line-height: 1.6;">
    <p><strong>${alert.employeeName} ${alert.employeeRole}</strong>(사번: ${alert.employeeId})님의 대체휴무 신청으로 잔여 시간이 마이너스가 됩니다.</p>
    <div style="background: #fff1f2; border-left: 4px solid #e11d48; padding: 14px; margin: 14px 0; border-radius: 4px;">
      <div><strong>사용일 / 시간:</strong> ${alert.leaveDate} / 총 ${alert.leaveHours}시간 (일반 ${alert.requestedGeneralHours}h + 소진 ${alert.requestedExhaustHours}h)</div>
      <div><strong>신청 후 일반 대휴 잔여:</strong> <span style="color: ${alert.generalRemainingAfter < 0 ? '#be123c' : '#334155'}; font-weight: 700;">${formatHoursAndDays(alert.generalRemainingAfter)}</span></div>
      <div><strong>신청 후 소진 대휴 잔여:</strong> <span style="color: ${alert.exhaustRemainingAfter < 0 ? '#be123c' : '#334155'}; font-weight: 700;">${formatHoursAndDays(alert.exhaustRemainingAfter)}</span></div>
    </div>
  </div>
</div>
`.trim();

  return {
    to: TEAM_LEADER.email,
    from: `${alert.employeeName} (${alert.employeeId})`,
    recipientName: `${TEAM_LEADER.name} 팀장`,
    senderName: `${alert.employeeName} ${alert.employeeRole}`,
    subject,
    bodyText,
    bodyHtml,
  };
}

export function buildMailtoUrl(payload: EmailPayload): string {
  const query = new URLSearchParams({
    subject: payload.subject,
    body: payload.bodyText,
  });
  return `mailto:${encodeURIComponent(payload.to)}?${query.toString()}`;
}
