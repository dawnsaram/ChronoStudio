export function formatYear(year: number): string {
  if (year < 0) {
    return `BC ${Math.abs(year)}년`;
  }
  if (year === 0) {
    return '0년';
  }
  return `${year}년`;
}

export function formatYearShort(year: number): string {
  if (year < 0) {
    return `BC ${Math.abs(year)}`;
  }
  return `${year}`;
}

export function formatYearRange(startYear: number, endYear?: number): string {
  if (endYear !== undefined && endYear !== startYear) {
    return `${formatYearShort(startYear)}–${formatYearShort(endYear)}년`;
  }
  return formatYear(startYear);
}

export function formatEventDate(event: {
  startYear: number;
  endYear?: number;
  isApproximate?: boolean;
  periodLabel?: string;
}): string {
  if (event.isApproximate) {
    if (event.periodLabel?.trim()) {
      return event.periodLabel.trim();
    }
    return `약 ${formatYearRange(event.startYear, event.endYear)}`;
  }
  return formatYearRange(event.startYear, event.endYear);
}
