import type { RatingPoint } from "@/lib/data/profile";

export function RatingChart({ points }: { points: RatingPoint[] }) {
  const width = 620;
  const height = 190;
  const padX = 38;
  const padY = 18;
  const min = Math.min(...points.map((point) => point.rating), 1000) - 40;
  const max = Math.max(...points.map((point) => point.rating), 1500) + 40;
  const xFor = (index: number) =>
    padX + (index / Math.max(1, points.length - 1)) * (width - padX * 2);
  const yFor = (rating: number) =>
    height - padY - ((rating - min) / Math.max(1, max - min)) * (height - padY * 2);
  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${xFor(index).toFixed(1)} ${yFor(point.rating).toFixed(1)}`)
    .join(" ");
  const area = `${line} L ${xFor(points.length - 1)} ${height - padY} L ${padX} ${height - padY} Z`;
  const thresholds = [1200, 1500, 1800, 2100].filter((rating) => rating >= min && rating <= max);

  return (
    <div>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-ink">Rating history</p>
          <p className="mt-0.5 font-mono text-[9px] text-faint">Glicko-2 · last 12 checkpoints</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-lg text-accent-bright">{points[points.length - 1]?.rating}</p>
          <p className="font-mono text-[8px] text-faint">current</p>
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="mt-2 w-full" role="img" aria-label="Rating history chart">
        <defs>
          <linearGradient id="ratingFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#7C60B2" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#7C60B2" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ratingStroke" x1="0" x2="1">
            <stop offset="0%" stopColor="#B8A1E3" />
            <stop offset="100%" stopColor="#8FA7E8" />
          </linearGradient>
        </defs>
        {thresholds.map((rating) => (
          <g key={rating}>
            <line
              x1={padX}
              x2={width - padX}
              y1={yFor(rating)}
              y2={yFor(rating)}
              stroke="#1A2432"
              strokeDasharray="3 5"
            />
            <text x={8} y={yFor(rating) + 3} fontSize="7" fontFamily="monospace" fill="#4E5E74">
              {rating}
            </text>
          </g>
        ))}
        {[0, 0.5, 1].map((ratio) => (
          <line
            key={ratio}
            x1={padX}
            x2={width - padX}
            y1={padY + ratio * (height - padY * 2)}
            y2={padY + ratio * (height - padY * 2)}
            stroke="#111A26"
          />
        ))}
        <path d={area} fill="url(#ratingFill)" />
        <path d={line} fill="none" stroke="url(#ratingStroke)" strokeWidth="2" strokeLinejoin="round" />
        {points.map((point, index) => (
          <g key={`${point.label}-${index}`}>
            <circle cx={xFor(index)} cy={yFor(point.rating)} r="2.6" fill="#141020" stroke="#B8A1E3" strokeWidth="1.5" />
            {index === points.length - 1 ? (
              <text x={xFor(index) - 4} y={yFor(point.rating) - 8} fontSize="8" fontFamily="monospace" fill="#B8A1E3" textAnchor="end">
                {point.rating}
              </text>
            ) : null}
          </g>
        ))}
        {points.map((point, index) =>
          index % 2 === 0 || index === points.length - 1 ? (
            <text
              key={`label-${index}`}
              x={xFor(index)}
              y={height - 4}
              fontSize="7"
              textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}
              fontFamily="monospace"
              fill="#4E5E74"
            >
              {point.label}
            </text>
          ) : null,
        )}
      </svg>
    </div>
  );
}
