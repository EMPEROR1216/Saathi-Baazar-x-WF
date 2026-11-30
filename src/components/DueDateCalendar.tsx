import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

interface DueDateCalendarProps {
  selectedDateKey?: string | null;
  highlightedDateKeys?: Set<string>;
  onSelectDate: (dateKey: string) => void;
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DueDateCalendar({
  selectedDateKey,
  highlightedDateKeys,
  onSelectDate,
}: DueDateCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth]
  );

  const days = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push(new Date(viewYear, viewMonth, d));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="w-72 rounded-2xl bg-paper border border-paper-border shadow-xl p-3.5 animate-apple-sheet">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={prevMonth}
          aria-label="Previous month"
          className="h-8 w-8 rounded-full bg-paper-elevated border border-paper-border flex items-center justify-center text-on-paper hover:border-on-paper"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-bold text-on-paper">{monthLabel}</span>
        <button
          type="button"
          onClick={nextMonth}
          aria-label="Next month"
          className="h-8 w-8 rounded-full bg-paper-elevated border border-paper-border flex items-center justify-center text-on-paper hover:border-on-paper"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
          <span key={day} className="text-[11px] font-bold text-on-paper-muted py-1">
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {days.map((dateObj, idx) => {
          if (!dateObj) return <div key={`empty-${idx}`} className="h-8" />;
          const key = toDateKey(dateObj);
          const isSelected = selectedDateKey === key;
          const isToday = todayKey === key;
          const hasActivity = highlightedDateKeys?.has(key) ?? false;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDate(key)}
              className={`relative h-8 w-8 mx-auto rounded-full text-xs font-semibold flex items-center justify-center transition ${
                isSelected
                  ? 'bg-paper-accent text-white font-bold'
                  : isToday
                    ? 'bg-paper-elevated text-on-paper border border-on-paper font-bold'
                    : 'text-on-paper hover:bg-paper-elevated'
              }`}
            >
              {dateObj.getDate()}
              {hasActivity && !isSelected && (
                <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-amber-accent" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
