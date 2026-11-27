"use client";

import type { ActivityDay } from "@/lib/data/profile";
import { cn } from "@/lib/utils";

const LEVEL_CLASSES = [
  "bg-white/[0.035]",
  "bg-accent/20",
  "bg-accent/40",
  "bg-accent/65",
  "bg-accent-bright/90",
];

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function Heatmap({ activity }: { activity: ActivityDay[] }) {
  const total = activity.reduce((sum, day) => sum + day.count, 0);
  const activeDays = activity.filter((day) => day.count > 0).length;
  const monthMarkers: { week: number; label: string }[] = [];
  let lastMonth = -1;
  activity.forEach((day, index) => {
    const date = new Date(`${day.date}T00:00:00Z`);
    const month = date.getUTCMonth();
    if (month === lastMonth) return;
    if (index === 0 || date.getUTCDate() <= 7) {
      monthMarkers.push({ week: Math.floor(index / 7), label: MONTH_LABELS[month] });
      lastMonth = month;
    }
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-ink">Activity</p>
          <p className="mt-0.5 font-mono text-[9px] text-faint">
            {total} submissions · {activeDays} active days · past year
          </p>
        </div>
        <div className="flex items-center gap-1 font-mono text-[8px] text-faint">
          <span>less</span>
          {LEVEL_CLASSES.map((className, index) => (
            <span key={index} className={cn("h-2 w-2 rounded-[2px]", className)} />
          ))}
          <span>more</span>
        </div>
      </div>
      <div className="mt-3 overflow-x-auto scrollbar-thin">
        <div className="inline-flex w-max flex-col gap-1">
          <div className="relative ml-7 h-3 w-[636px]">
            {monthMarkers.map((marker) => (
              <span
                key={`${marker.label}-${marker.week}`}
                className="absolute top-0 font-mono text-[7px] text-faint"
                style={{ left: marker.week * 12 }}
              >
                {marker.label}
              </span>
            ))}
          </div>
          <div className="flex gap-1">
            <div className="flex w-6 flex-col justify-between py-0.5 font-mono text-[6.5px] text-faint">
              <span>Mon</span>
              <span>Wed</span>
              <span>Fri</span>
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-[3px]">
              {activity.map((day) => (
                <span
                  key={day.date}
                  title={`${day.date} · ${day.count} submission${day.count === 1 ? "" : "s"}`}
                  className={cn(
                    "h-[9px] w-[9px] rounded-[2px] transition hover:ring-1 hover:ring-accent/60",
                    LEVEL_CLASSES[day.level],
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
