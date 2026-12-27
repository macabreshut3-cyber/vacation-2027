/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PublicHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  isSubstitute?: boolean;
}

/**
 * 대한민국 법정공휴일·대체공휴일·선거일 목록 (2025 ~ 2027)
 * - 2026년 7월 17일 제헌절 공휴일 재지정 반영
 * - 2026년 6월 3일 제9회 전국동시지방선거 반영
 * - 2025년 6월 3일 제21대 대통령선거 및 1월 27일 임시공휴일 반영
 * - 2027년 우주항공청 월력요항 대체공휴일(설날, 노동절, 제헌절, 광복절, 개천절, 한글날, 성탄절) 반영
 */
const KOREAN_HOLIDAYS_BY_YEAR: Record<number, PublicHoliday[]> = {
  2025: [
    { date: '2025-01-01', name: '신정' },
    { date: '2025-01-27', name: '임시공휴일' },
    { date: '2025-01-28', name: '설날 연휴' },
    { date: '2025-01-29', name: '설날' },
    { date: '2025-01-30', name: '설날 연휴' },
    { date: '2025-03-01', name: '삼일절' },
    { date: '2025-03-03', name: '대체공휴일(삼일절)', isSubstitute: true },
    { date: '2025-05-01', name: '근로자의 날' },
    { date: '2025-05-05', name: '어린이날·부처님오신날' },
    { date: '2025-05-06', name: '대체공휴일(어린이날)', isSubstitute: true },
    { date: '2025-06-03', name: '대통령선거일' },
    { date: '2025-06-06', name: '현충일' },
    { date: '2025-08-15', name: '광복절' },
    { date: '2025-10-03', name: '개천절' },
    { date: '2025-10-05', name: '추석 연휴' },
    { date: '2025-10-06', name: '추석' },
    { date: '2025-10-07', name: '추석 연휴' },
    { date: '2025-10-08', name: '대체공휴일(추석)', isSubstitute: true },
    { date: '2025-10-09', name: '한글날' },
    { date: '2025-12-25', name: '성탄절' },
  ],
  2026: [
    { date: '2026-01-01', name: '신정' },
    { date: '2026-02-16', name: '설날 연휴' },
    { date: '2026-02-17', name: '설날' },
    { date: '2026-02-18', name: '설날 연휴' },
    { date: '2026-03-01', name: '삼일절' },
    { date: '2026-03-02', name: '대체공휴일(삼일절)', isSubstitute: true },
    { date: '2026-05-01', name: '노동절' },
    { date: '2026-05-05', name: '어린이날' },
    { date: '2026-05-24', name: '부처님오신날' },
    { date: '2026-05-25', name: '대체공휴일(부처님오신날)', isSubstitute: true },
    { date: '2026-06-03', name: '지방선거일' },
    { date: '2026-06-06', name: '현충일' },
    { date: '2026-07-17', name: '제헌절' },
    { date: '2026-08-15', name: '광복절' },
    { date: '2026-08-17', name: '대체공휴일(광복절)', isSubstitute: true },
    { date: '2026-09-24', name: '추석 연휴' },
    { date: '2026-09-25', name: '추석' },
    { date: '2026-09-26', name: '추석 연휴' },
    { date: '2026-10-03', name: '개천절' },
    { date: '2026-10-05', name: '대체공휴일(개천절)', isSubstitute: true },
    { date: '2026-10-09', name: '한글날' },
    { date: '2026-12-25', name: '성탄절' },
  ],
  2027: [
    { date: '2027-01-01', name: '신정' },
    { date: '2027-02-06', name: '설날 연휴' },
    { date: '2027-02-07', name: '설날' },
    { date: '2027-02-08', name: '설날 연휴' },
    { date: '2027-02-09', name: '대체공휴일(설날)', isSubstitute: true },
    { date: '2027-03-01', name: '삼일절' },
    { date: '2027-05-01', name: '노동절' },
    { date: '2027-05-03', name: '대체공휴일(노동절)', isSubstitute: true },
    { date: '2027-05-05', name: '어린이날' },
    { date: '2027-05-13', name: '부처님오신날' },
    { date: '2027-06-06', name: '현충일' },
    { date: '2027-07-17', name: '제헌절' },
    { date: '2027-07-19', name: '대체공휴일(제헌절)', isSubstitute: true },
    { date: '2027-08-15', name: '광복절' },
    { date: '2027-08-16', name: '대체공휴일(광복절)', isSubstitute: true },
    { date: '2027-09-14', name: '추석 연휴' },
    { date: '2027-09-15', name: '추석' },
    { date: '2027-09-16', name: '추석 연휴' },
    { date: '2027-10-03', name: '개천절' },
    { date: '2027-10-04', name: '대체공휴일(개천절)', isSubstitute: true },
    { date: '2027-10-09', name: '한글날' },
    { date: '2027-10-11', name: '대체공휴일(한글날)', isSubstitute: true },
    { date: '2027-12-25', name: '성탄절' },
    { date: '2027-12-27', name: '대체공휴일(성탄절)', isSubstitute: true },
  ],
};

// 미정의 연도용 양력 고정 법정공휴일 기본값
const FIXED_SOLAR_HOLIDAYS: Array<{ monthDay: string; name: string }> = [
  { monthDay: '01-01', name: '신정' },
  { monthDay: '03-01', name: '삼일절' },
  { monthDay: '05-01', name: '노동절' },
  { monthDay: '05-05', name: '어린이날' },
  { monthDay: '06-06', name: '현충일' },
  { monthDay: '07-17', name: '제헌절' },
  { monthDay: '08-15', name: '광복절' },
  { monthDay: '10-03', name: '개천절' },
  { monthDay: '10-09', name: '한글날' },
  { monthDay: '12-25', name: '성탄절' },
];

const HOLIDAY_MAP_CACHE = new Map<number, Map<string, PublicHoliday>>();

function getYearHolidayMap(year: number): Map<string, PublicHoliday> {
  const cached = HOLIDAY_MAP_CACHE.get(year);
  if (cached) return cached;

  const list: PublicHoliday[] =
    KOREAN_HOLIDAYS_BY_YEAR[year] ??
    FIXED_SOLAR_HOLIDAYS.map((h) => ({
      date: `${year}-${h.monthDay}`,
      name: h.name,
    }));

  const map = new Map<string, PublicHoliday>();
  list.forEach((item) => map.set(item.date, item));
  HOLIDAY_MAP_CACHE.set(year, map);
  return map;
}

/**
 * YYYY-MM-DD 형식 날짜에 해당하는 대한민국 법정공휴일 반환
 */
export function getKoreanHoliday(dateStr: string): PublicHoliday | undefined {
  const year = Number(dateStr.slice(0, 4));
  if (!Number.isFinite(year)) return undefined;
  return getYearHolidayMap(year).get(dateStr);
}

/**
 * 특정 연·월(month: 0-indexed)의 대한민국 법정공휴일 목록 반환
 */
export function getKoreanHolidaysForMonth(year: number, month: number): PublicHoliday[] {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
  const list: PublicHoliday[] = [];
  getYearHolidayMap(year).forEach((holiday) => {
    if (holiday.date.startsWith(prefix)) {
      list.push(holiday);
    }
  });
  return list.sort((a, b) => a.date.localeCompare(b.date));
}
