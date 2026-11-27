"use client";

import type { PlantKind } from "@/lib/data/problems";
import { cn } from "@/lib/utils";

function bool(values: Record<string, boolean | number>, ...names: string[]): boolean {
  for (const name of names) {
    const value = values[name];
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
  }
  return false;
}

function num(values: Record<string, boolean | number>, fallback: number, ...names: string[]): number {
  for (const name of names) {
    const value = values[name];
    if (typeof value === "number") return value;
  }
  return fallback;
}

function Frame({
  title,
  subtitle,
  status,
  children,
  tone = "emerald",
}: {
  title: string;
  subtitle?: string;
  status?: { label: string; ok: boolean }[];
  children: React.ReactNode;
  tone?: "emerald" | "rose" | "cyan" | "amber" | "violet";
}) {
  const toneClass = {
    emerald: "text-accent-bright",
    rose: "text-rose",
    cyan: "text-cyan",
    amber: "text-amber",
    violet: "text-violet",
  }[tone];
  return (
    <div className="flex h-full min-h-[240px] flex-col overflow-hidden rounded-xl border border-line bg-[#0E0A16]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-3 py-2">
        <div>
          <p className={cn("font-mono text-[9px] uppercase tracking-[0.16em]", toneClass)}>
            {title}
          </p>
          {subtitle ? <p className="mt-0.5 text-[10px] text-faint">{subtitle}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {status?.map((item) => (
            <span
              key={item.label}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-mono text-[8px]",
                item.ok
                  ? "border-accent/25 bg-accent/10 text-accent-bright"
                  : "border-line bg-white/[0.03] text-faint",
              )}
            >
              <span className={cn("h-1 w-1 rounded-full", item.ok ? "bg-accent-bright" : "bg-faint")} />
              {item.label}
            </span>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 p-2 sm:p-3">{children}</div>
    </div>
  );
}

function Conveyor({ values }: { values: Record<string, boolean | number> }) {
  const motor = bool(values, "Conveyor_Motor", "Motor_Run");
  const photo = bool(values, "Photo_Eye", "Jam_Sensor");
  const alarm = bool(values, "Jam_Alarm", "Alarm_Stack", "Jam_Latched");
  const run = bool(values, "Run_Cmd");
  const estop = values["E_Stop_OK"] === undefined ? true : bool(values, "E_Stop_OK");
  const jammed = photo;

  return (
    <Frame
      title="Virtual plant · conveyor"
      subtitle="Belt speed follows the drive output. The photo-eye is live."
      tone={alarm ? "rose" : "emerald"}
      status={[
        { label: `MOTOR ${motor ? "ON" : "OFF"}`, ok: motor },
        { label: `EYE ${photo ? "BLOCKED" : "CLEAR"}`, ok: photo },
        { label: `ALARM ${alarm ? "ON" : "OFF"}`, ok: alarm },
        { label: `ESTOP ${estop ? "OK" : "TRIPPED"}`, ok: estop },
      ]}
    >
      <svg viewBox="0 0 640 260" className="h-full w-full" role="img" aria-label="Conveyor simulation">
        <defs>
          <linearGradient id="beltGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#2A2238" />
            <stop offset="100%" stopColor="#151020" />
          </linearGradient>
          <linearGradient id="boxGrad" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#8A72C0" />
            <stop offset="100%" stopColor="#4E3A7A" />
          </linearGradient>
          <radialGradient id="beaconGrad">
            <stop offset="0%" stopColor="#E39AAE" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#E39AAE" stopOpacity="0" />
          </radialGradient>
          <filter id="softGlow">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect x="0" y="0" width="640" height="260" fill="transparent" />
        <path d="M30 206h580" stroke="#251E32" strokeWidth="1" />
        {/* frame */}
        <rect x="52" y="164" width="536" height="12" rx="6" fill="#1E1828" stroke="#2D253C" />
        <rect x="66" y="176" width="508" height="18" rx="9" fill="url(#beltGrad)" stroke="#312943" />
        <path
          d="M76 185h488"
          stroke={motor ? "#9EAEE8" : "#3E3455"}
          strokeWidth="2"
          strokeDasharray="8 6"
          style={{ animation: motor ? "belt-dash .6s linear infinite" : "none" }}
          opacity={motor ? 0.9 : 0.5}
        />
        {[86, 166, 246, 326, 406, 486, 566].map((x) => (
          <g key={x}>
            <circle cx={x} cy={205} r="9" fill="#151020" stroke="#342C48" strokeWidth="1.5" />
            <circle
              cx={x}
              cy={205}
              r="3"
              fill={motor ? "#9EAEE8" : "#463D5F"}
              style={{ transition: "fill .2s" }}
            />
          </g>
        ))}

        {/* moving boxes */}
        <g style={{ animation: motor ? "conveyor-flow 5s linear infinite" : "none" }}>
          {[0, 1, 2].map((index) => (
            <g key={index} transform={`translate(${index * 210} 0)`}>
              <rect x="82" y="132" width="46" height="34" rx="3" fill="url(#boxGrad)" stroke="#7C60B2" />
              <path d="M82 143h46" stroke="#B8A1E3" strokeWidth="1" />
              <rect x="98" y="122" width="14" height="10" rx="1" fill="#664C98" />
            </g>
          ))}
        </g>

        {/* jam box */}
        {jammed ? (
          <g>
            <rect x="342" y="132" width="46" height="34" rx="3" fill="#4E3A7A" stroke="#E39AAE" strokeWidth="1.2" />
            <path d="M342 143h46" stroke="#B45F78" />
            <text x="365" y="122" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#E39AAE">
              JAM
            </text>
          </g>
        ) : null}

        {/* photo eye */}
        <g>
          <rect x="350" y="60" width="18" height="42" rx="4" fill="#181324" stroke="#382F4D" />
          <circle cx="359" cy="104" r="3" fill={photo ? "#E39AAE" : "#9EAEE8"} />
          <line
            x1="359"
            y1="108"
            x2="359"
            y2="164"
            stroke={photo ? "#E39AAE" : "#9EAEE8"}
            strokeWidth={photo ? 1.5 : 1}
            strokeDasharray={photo ? "0" : "3 5"}
            opacity={photo ? 0.9 : 0.55}
          />
          {photo ? <line x1="330" y1="136" x2="388" y2="136" stroke="#E39AAE" strokeWidth="1" opacity="0.35" /> : null}
          <text x="359" y="52" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#857B9C">
            PHOTO EYE
          </text>
        </g>

        {/* alarm beacon */}
        <g>
          <rect x="540" y="92" width="8" height="72" fill="#241D30" />
          <path d="M520 92h48l-8-22h-32z" fill={alarm ? "#E39AAE" : "#2B2339"} stroke="#473E62" />
          {alarm ? (
            <>
              <circle cx="544" cy="74" r="44" fill="url(#beaconGrad)" style={{ animation: "beacon-pulse 1s ease-in-out infinite" }} />
              <circle cx="544" cy="72" r="7" fill="#E39AAE" filter="url(#softGlow)" />
            </>
          ) : null}
          <text x="544" y="178" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#776D8A">
            ALARM
          </text>
        </g>

        {/* motor */}
        <g>
          <rect x="86" y="99" width="64" height="46" rx="7" fill="#1A162B" stroke={motor ? "#9EAEE8" : "#352D49"} />
          <circle cx="118" cy="122" r="13" fill="#110D1B" stroke={motor ? "#9EAEE8" : "#463D5F"} strokeWidth="2" />
          <text x="118" y="126" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill={motor ? "#9EAEE8" : "#796F8F"}>
            M
          </text>
          <text x="118" y="155" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#857B9C">
            {motor ? "RUNNING" : "STOPPED"}
          </text>
        </g>

        {/* run / estop panel */}
        <g transform="translate(470 190)">
          <circle cx="0" cy="0" r="10" fill={run ? "#9EAEE8" : "#2B2339"} stroke="#3B3252" />
          <text x="16" y="3" fontSize="8" fontFamily="var(--font-mono)" fill="#857B9C">
            RUN {run ? "CMD" : "OFF"}
          </text>
          <circle cx="0" cy="24" r="10" fill={estop ? "#9EAEE8" : "#E39AAE"} stroke="#3B3252" />
          <text x="16" y="27" fontSize="8" fontFamily="var(--font-mono)" fill="#857B9C">
            E-STOP {estop ? "OK" : "TRIP"}
          </text>
        </g>
      </svg>
    </Frame>
  );
}

function Tank({ values }: { values: Record<string, boolean | number> }) {
  const level = Math.min(100, Math.max(0, num(values, 50, "Tank_Level", "Level_Sensor", "Level")));
  const fill = bool(values, "Fill_Valve");
  const drain = bool(values, "Drain_Pump", "Drain_Valve");
  const levelHeight = (level / 100) * 168;
  const levelY = 56 + 168 - levelHeight;
  const overflow = level > 95;
  const dry = level < 5;

  return (
    <Frame
      title="Virtual plant · buffer tank"
      subtitle="Level, valve and pump outputs are shown live."
      tone={overflow ? "rose" : dry ? "amber" : "cyan"}
      status={[
        { label: `${level.toFixed(1)}%`, ok: !overflow && !dry },
        { label: `FILL ${fill ? "OPEN" : "SHUT"}`, ok: fill },
        { label: `DRAIN ${drain ? "ON" : "OFF"}`, ok: drain },
      ]}
    >
      <svg viewBox="0 0 640 260" className="h-full w-full" role="img" aria-label="Tank simulation">
        <defs>
          <linearGradient id="liquid" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#8FA7E8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#6577B3" stopOpacity="0.7" />
          </linearGradient>
          <clipPath id="tankClip">
            <rect x="190" y="56" width="260" height="168" rx="8" />
          </clipPath>
          <linearGradient id="steel" x1="0" x2="1">
            <stop offset="0%" stopColor="#2D253C" />
            <stop offset="50%" stopColor="#1A1424" />
            <stop offset="100%" stopColor="#2D253C" />
          </linearGradient>
        </defs>

        {/* pipes */}
        <path d="M120 40h54v72" stroke="#393050" strokeWidth="10" fill="none" strokeLinecap="round" />
        <path d="M120 40h54v72" stroke="#49406A" strokeWidth="4" fill="none" strokeLinecap="round" />
        {fill
          ? [0, 1, 2].map((index) => (
              <circle key={index} cx="174" cy={54 + index * 22} r="2.5" fill="#8FA7E8">
                <animate attributeName="cy" values="44;112" dur="0.9s" repeatCount="indefinite" begin={`${index * 0.25}s`} />
                <animate attributeName="opacity" values="0.2;1;0.2" dur="0.9s" repeatCount="indefinite" begin={`${index * 0.25}s`} />
              </circle>
            ))
          : null}
        <rect x="156" y="26" width="36" height="24" rx="4" fill={fill ? "#2A2238" : "#2A2238"} stroke={fill ? "#9EAEE8" : "#403759"} />
        <text x="174" y="42" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill={fill ? "#9EAEE8" : "#796F8F"}>
          FV
        </text>

        <path d="M450 224v20h80" stroke="#393050" strokeWidth="10" fill="none" />
        <path d="M450 224v20h80" stroke="#49406A" strokeWidth="4" fill="none" />
        {drain ? (
          <path d="M452 226v14h76" stroke="#8FA7E8" strokeWidth="3" strokeDasharray="6 5" opacity="0.8">
            <animate attributeName="stroke-dashoffset" values="0;-22" dur="0.6s" repeatCount="indefinite" />
          </path>
        ) : null}
        <circle cx="488" cy="236" r="12" fill={drain ? "#2A2238" : "#1D192F"} stroke={drain ? "#9EAEE8" : "#403759"} />
        <text x="488" y="239" textAnchor="middle" fontSize="7" fontFamily="var(--font-mono)" fill={drain ? "#9EAEE8" : "#796F8F"}>
          P1
        </text>

        {/* tank body */}
        <rect x="186" y="52" width="268" height="176" rx="10" fill="#110D1B" stroke="url(#steel)" strokeWidth="4" />
        <g clipPath="url(#tankClip)">
          <rect x="190" y="56" width="260" height="168" fill="#151122" />
          <rect x="190" y={levelY} width="260" height={levelHeight + 4} fill="url(#liquid)">
            <animate attributeName="y" values={`${levelY};${levelY}`} dur="0.4s" />
          </rect>
          <path
            d={`M190 ${levelY} Q 230 ${levelY - 3} 270 ${levelY} T 350 ${levelY} T 430 ${levelY} T 450 ${levelY}`}
            fill="none"
            stroke="#B9A4E8"
            strokeWidth="1.5"
            opacity="0.7"
            style={{ animation: "liquid-shimmer 3s ease-in-out infinite" }}
          />
          {fill
            ? [0, 1, 2, 3, 4].map((index) => (
                <circle
                  key={index}
                  cx={220 + index * 42}
                  cy={levelY - 10 - (index % 3) * 8}
                  r={2 + (index % 3)}
                  fill="#D8CCF0"
                  opacity="0.5"
                  style={{
                    animation: `tank-bubble ${1.8 + index * 0.3}s ease-in infinite`,
                    animationDelay: `${index * 0.2}s`,
                  }}
                />
              ))
            : null}
        </g>

        {/* level scale */}
        {[0, 30, 70, 100].map((mark) => {
          const y = 56 + 168 - (mark / 100) * 168;
          return (
            <g key={mark}>
              <line x1="186" y1={y} x2="454" y2={y} stroke={mark === 30 || mark === 70 ? "#9EAEE8" : "#2D253C"} strokeWidth="1" strokeDasharray={mark === 30 || mark === 70 ? "4 5" : "0"} opacity={mark === 30 || mark === 70 ? 0.35 : 1} />
              <text x="466" y={y + 3} fontSize="8" fontFamily="var(--font-mono)" fill={mark === 30 || mark === 70 ? "#8A72C0" : "#554B70"}>
                {mark}%
              </text>
            </g>
          );
        })}

        <text x="320" y="142" textAnchor="middle" fontSize="28" fontFamily="var(--font-mono)" fill="#F2F0FF" fontWeight="600">
          {level.toFixed(1)}%
        </text>
        <text x="320" y="160" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#B8A1E3" letterSpacing="2">
          TANK LEVEL
        </text>

        <g transform="translate(90 180)">
          <circle cx="0" cy="0" r="20" fill="#120E1F" stroke="#322A45" />
          <path d={`M -8 8 A 11 11 0 0 1 8 8`} fill="none" stroke="#8FA7E8" strokeWidth="2" />
          <line x1="0" y1="8" x2={Math.cos((level / 100) * Math.PI - Math.PI / 2) * 10} y2={8 + Math.sin((level / 100) * Math.PI - Math.PI / 2) * 10} stroke="#9EAEE8" strokeWidth="1.5" />
          <text x="0" y="32" textAnchor="middle" fontSize="7" fontFamily="var(--font-mono)" fill="#776D8A">
            LT-101
          </text>
        </g>

        {overflow ? (
          <g>
            <rect x="240" y="12" width="160" height="24" rx="5" fill="#E39AAE" fillOpacity="0.12" stroke="#E39AAE" strokeOpacity="0.5" />
            <text x="320" y="28" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#E39AAE">
              HIGH-HIGH LEVEL
            </text>
          </g>
        ) : null}
        {dry ? (
          <g>
            <rect x="250" y="12" width="140" height="24" rx="5" fill="#D4A7B5" fillOpacity="0.12" stroke="#D4A7B5" strokeOpacity="0.5" />
            <text x="320" y="28" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#D4A7B5">
              LOW LEVEL — DRY RUN RISK
            </text>
          </g>
        ) : null}
      </svg>
    </Frame>
  );
}

function Traffic({ values }: { values: Record<string, boolean | number> }) {
  const red = bool(values, "Red");
  const green = bool(values, "Green");
  const yellow = bool(values, "Yellow");
  const phase = red ? "RED" : green ? "GREEN" : yellow ? "YELLOW" : "DARK";
  return (
    <Frame
      title="Virtual plant · intersection"
      subtitle="Lamp outputs with conflict-free sequencing."
      tone={red ? "rose" : green ? "emerald" : "amber"}
      status={[{ label: phase, ok: red || green || yellow }]}
    >
      <svg viewBox="0 0 640 260" className="h-full w-full" role="img" aria-label="Traffic light simulation">
        <defs>
          <filter id="lampGlow">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect x="0" y="0" width="640" height="260" fill="transparent" />
        <path d="M0 206h640" stroke="#2A2238" />
        <path d="M80 206l120-150h240l120 150z" fill="#120E1C" stroke="#201A2A" />
        <path d="M320 206V56" stroke="#403759" strokeDasharray="10 8" strokeWidth="3" transform="rotate(0 320 206)" />
        <path d="M160 206l160-150 160 150" fill="none" stroke="#271F35" strokeWidth="2" />
        <rect x="270" y="16" width="100" height="220" rx="18" fill="#100C1A" stroke="#2F2740" strokeWidth="2" />
        <rect x="280" y="26" width="80" height="200" rx="12" fill="#0D0913" stroke="#221B2D" />
        {[
          { y: 58, on: red, color: "#E39AAE", label: "R" },
          { y: 118, on: yellow, color: "#D4A7B5", label: "Y" },
          { y: 178, on: green, color: "#9EAEE8", label: "G" },
        ].map((lamp) => (
          <g key={lamp.label}>
            {lamp.on ? <circle cx="320" cy={lamp.y} r="34" fill={lamp.color} opacity="0.18" filter="url(#lampGlow)" /> : null}
            <circle
              cx="320"
              cy={lamp.y}
              r="21"
              fill={lamp.on ? lamp.color : "#191425"}
              stroke={lamp.on ? lamp.color : "#2F2740"}
              strokeWidth="2"
              opacity={lamp.on ? 1 : 0.7}
            />
            <circle cx="314" cy={lamp.y - 6} r="5" fill="#FFFFFF" opacity={lamp.on ? 0.25 : 0.04} />
          </g>
        ))}
        <g transform="translate(410 92)">
          <rect x="0" y="0" width="150" height="82" rx="10" fill="#141020" stroke="#2C243A" />
          <text x="14" y="22" fontSize="8" fontFamily="var(--font-mono)" fill="#776D8A">
            CONTROLLER
          </text>
          <text x="14" y="44" fontSize="16" fontFamily="var(--font-mono)" fill={red ? "#E39AAE" : green ? "#9EAEE8" : "#D4A7B5"}>
            {phase}
          </text>
          <text x="14" y="62" fontSize="8" fontFamily="var(--font-mono)" fill="#5B5178">
            cycle 6000 ms
          </text>
          <circle cx="128" cy="24" r="4" fill={phase === "DARK" ? "#403759" : "#9EAEE8"} />
        </g>
        <text x="320" y="250" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#5B5178">
          ONE LAMP AT A TIME · 3s / 2s / 1s
        </text>
      </svg>
    </Frame>
  );
}

function Mixer({ values }: { values: Record<string, boolean | number> }) {
  const level = Math.min(100, Math.max(0, num(values, 0, "Level_Sensor")));
  const temp = num(values, 20, "Temp_Sensor");
  const fill = bool(values, "Fill_Valve");
  const heater = bool(values, "Heater");
  const mixer = bool(values, "Mixer");
  const drain = bool(values, "Drain_Valve");
  const levelHeight = (level / 100) * 130;
  const levelY = 72 + 130 - levelHeight;

  return (
    <Frame
      title="Virtual plant · batch mixer"
      subtitle="Four-state sequence: fill, heat + mix, timed mix, drain."
      tone={heater ? "amber" : "violet"}
      status={[
        { label: `LEVEL ${level.toFixed(0)}%`, ok: level > 5 },
        { label: `TEMP ${temp.toFixed(0)}°C`, ok: temp >= 60 },
        { label: `MIX ${mixer ? "ON" : "OFF"}`, ok: mixer },
        { label: `HEAT ${heater ? "ON" : "OFF"}`, ok: heater },
      ]}
    >
      <svg viewBox="0 0 640 260" className="h-full w-full" role="img" aria-label="Batch mixer simulation">
        <defs>
          <linearGradient id="mixLiquid" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.55" />
          </linearGradient>
          <clipPath id="mixClip">
            <rect x="220" y="72" width="200" height="130" rx="12" />
          </clipPath>
        </defs>
        <path d="M120 30h70v42" stroke="#393050" strokeWidth="9" fill="none" strokeLinecap="round" />
        <rect x="168" y="16" width="34" height="22" rx="4" fill={fill ? "#2A2238" : "#2A2238"} stroke={fill ? "#9EAEE8" : "#403759"} />
        <text x="185" y="31" textAnchor="middle" fontSize="7" fontFamily="var(--font-mono)" fill={fill ? "#9EAEE8" : "#796F8F"}>
          FV
        </text>
        {fill ? <path d="M190 40v34" stroke="#9EAEE8" strokeWidth="3" strokeDasharray="5 4" opacity="0.8" /> : null}

        <rect x="216" y="68" width="208" height="138" rx="14" fill="#110D1B" stroke="#362E4A" strokeWidth="3" />
        <g clipPath="url(#mixClip)">
          <rect x="220" y="72" width="200" height="130" fill="#141021" />
          <rect x="220" y={levelY} width="200" height={levelHeight + 3} fill="url(#mixLiquid)" />
        </g>

        {/* heater coils */}
        <g opacity={heater ? 1 : 0.35}>
          <path d="M225 220c10-10 20 10 30 0s20 10 30 0 20 10 30 0 20 10 30 0 20 10 30 0 20 10 30 0" fill="none" stroke={heater ? "#D4A7B5" : "#463D5F"} strokeWidth="3" strokeLinecap="round" style={{ filter: heater ? "drop-shadow(0 0 6px rgba(245,181,68,.5))" : "none" }} />
          <text x="410" y="224" fontSize="7" fontFamily="var(--font-mono)" fill={heater ? "#D4A7B5" : "#5B5178"}>
            {heater ? "HEATING" : "HEATER OFF"}
          </text>
        </g>

        {/* mixer shaft */}
        <g
          style={{
            animation: mixer ? "mixer-spin 1.6s linear infinite" : "none",
            transformOrigin: "320px 145px",
            transformBox: "view-box",
          }}
        >
          <line x1="320" y1="48" x2="320" y2="165" stroke="#9A90AC" strokeWidth="4" />
          <path d="M290 165h60M300 178h40" stroke="#9A90AC" strokeWidth="4" strokeLinecap="round" />
          <path d="M282 158h76M296 174h48" stroke={mixer ? "#C4B5FD" : "#4B5C72"} strokeWidth="2" strokeLinecap="round" />
        </g>
        <rect x="296" y="36" width="48" height="18" rx="5" fill="#1B1729" stroke="#342C48" />
        <text x="320" y="48" textAnchor="middle" fontSize="7" fontFamily="var(--font-mono)" fill={mixer ? "#C4B5FD" : "#776D8A"}>
          {mixer ? "MIXING" : "MOTOR"}
        </text>

        {/* level + temp */}
        <text x="320" y="136" textAnchor="middle" fontSize="22" fontFamily="var(--font-mono)" fill="#F2F0FF" fontWeight="600">
          {level.toFixed(0)}%
        </text>
        <g transform="translate(470 100)">
          <rect x="0" y="0" width="110" height="82" rx="9" fill="#141020" stroke="#2C243A" />
          <text x="10" y="18" fontSize="7" fontFamily="var(--font-mono)" fill="#776D8A">
            TEMPERATURE
          </text>
          <text x="10" y="44" fontSize="20" fontFamily="var(--font-mono)" fill={temp >= 60 ? "#D4A7B5" : "#9A90AC"}>
            {temp.toFixed(0)}°C
          </text>
          <line x1="10" y1="58" x2="100" y2="58" stroke="#2D253C" strokeWidth="4" strokeLinecap="round" />
          <line x1="10" y1="58" x2={10 + Math.min(90, (temp / 100) * 90)} y2="58" stroke="#D4A7B5" strokeWidth="4" strokeLinecap="round" />
          <text x="10" y="72" fontSize="6.5" fontFamily="var(--font-mono)" fill="#5B5178">
            target 60°C
          </text>
        </g>

        {/* drain */}
        <path d="M420 218v22h60" stroke="#393050" strokeWidth="8" fill="none" />
        <circle cx="456" cy="240" r="10" fill={drain ? "#2A2238" : "#1D192F"} stroke={drain ? "#9EAEE8" : "#403759"} />
        <path d="M456 232v16" stroke={drain ? "#9EAEE8" : "#4B5C72"} strokeWidth="2" />
        <text x="456" y="258" textAnchor="middle" fontSize="7" fontFamily="var(--font-mono)" fill={drain ? "#9EAEE8" : "#5B5178"}>
          {drain ? "DRAINING" : "DRAIN"}
        </text>
      </svg>
    </Frame>
  );
}

function Generic({ values }: { values: Record<string, boolean | number> }) {
  const entries = Object.entries(values).slice(0, 12);
  return (
    <Frame
      title="Virtual plant · I/O monitor"
      subtitle="This problem has no plant model. Live tags are shown instead."
      status={[{ label: "LIVE", ok: true }]}
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {entries.map(([name, value]) => {
          const active = value === true || (typeof value === "number" && value !== 0);
          return (
            <div
              key={name}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-2 py-2",
                active ? "border-accent/30 bg-accent/[0.06]" : "border-line bg-surface/40",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 shrink-0 rounded-full",
                  active ? "bg-accent-bright shadow-[0_0_8px_rgba(52,211,153,.8)]" : "bg-faint/40",
                )}
              />
              <span className="min-w-0 flex-1 truncate font-mono text-[9px] text-muted">{name}</span>
              <span className="font-mono text-[9px] text-ink/80">
                {typeof value === "boolean" ? (value ? "T" : "F") : Number.isInteger(value) ? value : value.toFixed(1)}
              </span>
            </div>
          );
        })}
        {entries.length === 0 ? (
          <div className="col-span-full flex h-40 items-center justify-center text-xs text-faint">
            Run the sandbox to see live I/O.
          </div>
        ) : null}
      </div>
    </Frame>
  );
}

export function PlantVisualizer({
  kind,
  values,
  className,
}: {
  kind: PlantKind;
  values: Record<string, boolean | number>;
  className?: string;
}) {
  const content =
    kind === "CONVEYOR" ? (
      <Conveyor values={values} />
    ) : kind === "TANK" ? (
      <Tank values={values} />
    ) : kind === "TRAFFIC" ? (
      <Traffic values={values} />
    ) : kind === "MIXER" ? (
      <Mixer values={values} />
    ) : (
      <Generic values={values} />
    );
  return <div className={className}>{content}</div>;
}
