const VIETNAM_TIMEZONE = "Asia/Ho_Chi_Minh";
const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
    timeZone: VIETNAM_TIMEZONE,
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
};

const pad = (value: string | number) => String(value).padStart(2, "0");

const formatNaiveDateTime = (timeString: string) => {
    const match = timeString
        .trim()
        .match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);

    if (!match) {
        return null;
    }

    const [, year, month, day, hour, minute, second = "00"] = match;
    return `${pad(hour)}:${pad(minute)}:${pad(second)} - ${day}/${month}/${year}`;
};

export const formatTime = (timeString: string) => {
    if (!timeString) return "";

    const normalized = timeString.trim();
    const hasExplicitTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(normalized);

    // Current backend data often omits timezone information.
    // In that case, keep the clock time as provided instead of forcing UTC.
    if (!hasExplicitTimezone) {
        const formattedNaive = formatNaiveDateTime(normalized);
        if (formattedNaive) {
            return formattedNaive;
        }
    }

    const date = new Date(normalized);

    if (isNaN(date.getTime())) {
        return timeString;
    }

    return date.toLocaleString("vi-VN", DATE_TIME_OPTIONS).replace(" ", " - ");
};
