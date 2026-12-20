export const DEFAULT_TIMEZONE = "America/Manaus";

export const TIMEZONE_OPTIONS = [
  { value: "America/Manaus", label: "Manaus (UTC-04:00)" },
  { value: "America/Sao_Paulo", label: "São Paulo (UTC-03:00)" },
  { value: "America/Rio_Branco", label: "Rio Branco (UTC-05:00)" },
  { value: "America/Fortaleza", label: "Fortaleza (UTC-03:00)" },
  { value: "America/New_York", label: "New York (UTC-05:00/UTC-04:00)" },
  { value: "Europe/Lisbon", label: "Lisboa (UTC+00:00/UTC+01:00)" },
] as const;

export const getTimezoneLabel = (timezone: string) => {
  const found = TIMEZONE_OPTIONS.find((option) => option.value === timezone);
  return found?.label ?? `${timezone} (personalizado)`;
};

const safeDate = (input: string | Date | number) => {
  const date = input instanceof Date ? input : new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDateInTimezone = (
  input: string | Date | number,
  timezone: string,
  locale = "pt-BR",
  options?: Intl.DateTimeFormatOptions
) => {
  const date = safeDate(input);
  if (!date) return "—";

  return new Intl.DateTimeFormat(locale, {
    timeZone: timezone,
    ...options,
  }).format(date);
};

export const getDatePartsInTimezone = (input: string | Date | number, timezone: string) => {
  const date = safeDate(input);
  if (!date) {
    return { year: "0000", month: "00", day: "00" };
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const parts = formatter.formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "0000";
  const month = parts.find((p) => p.type === "month")?.value ?? "00";
  const day = parts.find((p) => p.type === "day")?.value ?? "00";

  return { year, month, day };
};

export const getYearMonthKeyInTimezone = (input: string | Date | number, timezone: string) => {
  const { year, month } = getDatePartsInTimezone(input, timezone);
  return `${year}-${month}`;
};

export const getYearKeyInTimezone = (input: string | Date | number, timezone: string) => {
  const { year } = getDatePartsInTimezone(input, timezone);
  return year;
};
