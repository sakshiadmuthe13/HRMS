import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  format,
  parse,
  addMonths,
  subMonths,
  eachDayOfInterval,
  endOfMonth,
  startOfMonth,
  startOfDay,
  isAfter,
  getYear,
  getDay,
  isSameMonth,
} from "date-fns";
import { createPortal } from "react-dom";

const DatePicker = ({ value, onChange, placeholder = "dd/mm/yyyy", disabled = false, maxDate, inputClassName = "" }) => {
  const [showPicker, setShowPicker] = useState(false);
  const [displayDate, setDisplayDate] = useState(new Date());
  const [view, setView] = useState("days");
  const [pickerPos, setPickerPos] = useState({ top: 0, left: 0 });
  const pickerRef = useRef(null);
  const portalRef = useRef(null);
  const normalizedMaxDate = maxDate
    ? startOfDay(maxDate instanceof Date ? maxDate : new Date(maxDate))
    : null;

  const parseDate = (dateString) => {
    if (!dateString) return null;
    try {
      return parse(dateString, "dd/MM/yyyy", new Date());
    } catch {
      return null;
    }
  };

  const formatDate = (date) => {
    try {
      return format(date, "dd/MM/yyyy");
    } catch {
      return "";
    }
  };

  useLayoutEffect(() => {
    if (showPicker && pickerRef.current) {
      const rect = pickerRef.current.getBoundingClientRect();
      const calendarHeight = 350;
      const calendarWidth = 288;

      // Place 8px below the input field by default
      let top = rect.bottom + 8;
      let left = rect.left;

      // Flip above if not enough space below viewport
      if (top + calendarHeight > window.innerHeight - 8) {
        top = rect.top - calendarHeight - 8;
      }
      // Ensure minimum top
      if (top < 8) top = 8;

      // Clamp horizontally within viewport
      if (left + calendarWidth > window.innerWidth - 8) {
        left = window.innerWidth - calendarWidth - 8;
      }
      if (left < 8) left = 8;

      setPickerPos({ top, left });
    }
  }, [showPicker]);

  useEffect(() => {
    if (value) {
      const parsed = parseDate(value);
      if (parsed && !isNaN(parsed)) {
        setDisplayDate(parsed);
      }
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      const clickedInsidePicker = pickerRef.current?.contains(e.target);
      const clickedInsidePortal = portalRef.current?.contains(e.target);

      if (!clickedInsidePicker && !clickedInsidePortal) {
        setShowPicker(false);
      }
    };

    if (showPicker) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showPicker]);

  const days = eachDayOfInterval({
    start: startOfMonth(displayDate),
    end: endOfMonth(displayDate),
  });

  const firstDay = getDay(startOfMonth(displayDate));
  const emptyDays = Array(firstDay).fill(null);

  const handleDateSelect = (day) => {
    const formatted = formatDate(day);
    onChange(formatted);
    setDisplayDate(day);
    setShowPicker(false);
  };

  const handlePrevMonth = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDisplayDate(subMonths(displayDate, 1));
  };

  const handleNextMonth = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDisplayDate(addMonths(displayDate, 1));
  };

  const currentYear = normalizedMaxDate ? getYear(normalizedMaxDate) : getYear(new Date());
  const firstSelectableYear = Math.min(currentYear - 120, getYear(displayDate));
  const lastSelectableYear = normalizedMaxDate
    ? currentYear
    : Math.max(currentYear + 50, getYear(displayDate));
  const selectableYears = Array.from(
    { length: lastSelectableYear - firstSelectableYear + 1 },
    (_, index) => lastSelectableYear - index
  );

  return (
    <div className="relative w-full" ref={pickerRef}>
      <input
        type="text"
        value={value || ""}
        disabled={disabled}
        onChange={(e) => {
          if (disabled) return;
          const val = e.target.value;
          onChange(val);
          const parsed = parseDate(val);
          if (parsed && !isNaN(parsed)) {
            setDisplayDate(parsed);
          }
        }}
        onClick={() => {
          if (disabled) return;
          if (!showPicker) {
            const parsedValue = parseDate(value);
            setDisplayDate(parsedValue && !Number.isNaN(parsedValue.getTime()) ? parsedValue : new Date());
            setView("days");
          }
          setShowPicker(!showPicker);
        }}
        placeholder={placeholder}
        className={`w-full bg-[var(--color-bg-card)] border border-[var(--color-border)] text-[var(--color-text-primary)] focus:ring-2 focus:ring-[var(--color-primary)] outline-none transition-all ${inputClassName || "p-3 rounded-md"} ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      />

      {showPicker &&
        createPortal(
          <div
            ref={portalRef}
            className="fixed inset-0 z-[2147483647] pointer-events-none"
          >
            <div
              className="pointer-events-auto absolute bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl shadow-2xl shadow-primary/10 p-4 w-72 max-w-[calc(100vw-1rem)]"
              style={{
                top: pickerPos.top,
                left: pickerPos.left,
              }}
            >
              <div className="flex items-center justify-between mb-4">
                {view === "days" ? (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      className="p-1 hover:bg-[rgba(18,99,126,0.08)] rounded"
                      aria-label="Previous month"
                    >
                      <ChevronLeft size={20} className="text-[var(--color-primary)]" />
                    </button>
                    <div className="flex items-center gap-1 text-sm font-semibold text-[var(--color-primary)]">
                      <button type="button" onClick={() => setView("months")} className="hover:underline">
                        {format(displayDate, "MMMM")}
                      </button>
                      <button type="button" onClick={() => setView("years")} className="hover:underline">
                        {format(displayDate, "yyyy")}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      className="p-1 hover:bg-[rgba(18,99,126,0.08)] rounded"
                      aria-label="Next month"
                    >
                      <ChevronRight size={20} className="text-[var(--color-primary)]" />
                    </button>
                  </>
                ) : view === "months" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setView("years")}
                      className="text-sm font-semibold text-[var(--color-primary)] hover:underline"
                    >
                      {format(displayDate, "yyyy")}
                    </button>
                    <span className="text-xs font-medium text-[var(--color-text-secondary)]">Select month</span>
                    <button type="button" onClick={() => setView("days")} className="text-xs text-[var(--color-primary)]">
                      Back
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-sm font-semibold text-[var(--color-primary)]">Select year</span>
                    <button type="button" onClick={() => setView("days")} className="text-xs text-[var(--color-primary)]">
                      Back
                    </button>
                  </>
                )}
              </div>

              {view === "years" ? (
                <div className="grid grid-cols-4 gap-2 max-h-60 overflow-y-auto">
                  {selectableYears.map((year) => (
                    <button
                      type="button"
                      key={year}
                      onClick={() => {
                        setDisplayDate(new Date(year, displayDate.getMonth(), 1));
                        setView("months");
                      }}
                      className={`py-2 text-sm rounded-lg ${year === getYear(displayDate)
                          ? "bg-[var(--color-primary)] text-white font-semibold"
                          : "text-[var(--color-text-primary)] hover:bg-[rgba(18,99,126,0.08)]"
                        }`}
                    >
                      {year}
                    </button>
                  ))}
                </div>
              ) : view === "months" ? (
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 12 }, (_, month) => {
                    const monthDate = new Date(getYear(displayDate), month, 1);
                    const isFutureMonth = normalizedMaxDate && monthDate > new Date(
                      getYear(normalizedMaxDate),
                      normalizedMaxDate.getMonth(),
                      1
                    );
                    return (
                      <button
                        type="button"
                        key={month}
                        disabled={Boolean(isFutureMonth)}
                        onClick={() => {
                          setDisplayDate(monthDate);
                          setView("days");
                        }}
                        className={`py-2 text-sm rounded-lg ${isFutureMonth
                            ? "text-[var(--color-text-secondary)] opacity-40 cursor-not-allowed"
                            : month === displayDate.getMonth()
                              ? "bg-[var(--color-primary)] text-white font-semibold"
                              : "text-[var(--color-text-primary)] hover:bg-[rgba(18,99,126,0.08)]"
                          }`}
                      >
                        {format(monthDate, "MMM")}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                      <div
                        key={d}
                        className="text-xs text-center font-medium text-[var(--color-text-secondary)] py-2"
                      >
                        {d}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {emptyDays.map((_, i) => (
                      <div key={`empty-${i}`} />
                    ))}
                    {days.map((day) => {
                      const isSelected =
                        value && format(day, "dd/MM/yyyy") === value;
                      const isCurrentMonth = isSameMonth(day, displayDate);
                      const isFutureDate = normalizedMaxDate && isAfter(day, normalizedMaxDate);
                      return (
                        <button
                          type="button"
                          key={format(day, "yyyy-MM-dd")}
                          onClick={() => handleDateSelect(day)}
                          disabled={!isCurrentMonth || Boolean(isFutureDate)}
                          className={`p-2 text-xs rounded text-center transition-all ${isSelected
                              ? "bg-[var(--color-primary)] text-white font-semibold"
                              : isCurrentMonth && !isFutureDate
                                ? "text-[var(--color-text-primary)] hover:bg-[rgba(18,99,126,0.08)]"
                                : "text-[var(--color-text-secondary)] opacity-50 cursor-not-allowed"
                            }`}
                        >
                          {format(day, "d")}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="mt-4 w-full py-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-all"
              >
                Close
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default DatePicker;
