"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Code2,
  Database,
  Factory,
  GitBranch,
  Layers,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Timer,
  TriangleAlert,
  Truck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SqlWorkbench } from "@/components/automation/SqlWorkbench";
import { MES_TABLES } from "@/lib/automation/sql";

type Tab = "overview" | "sql" | "rest" | "dotnet" | "erp";

type WorkOrder = {
  id: string;
  product: string;
  line: string;
  target: number;
  produced: number;
  due: string;
  status: "running" | "released" | "closed" | "held";
  oee: number;
};

const WORK_ORDERS: WorkOrder[] = [
  { id: "WO-1042", product: "Strawberry yogurt · 500 g", line: "Line 3", target: 12000, produced: 8420, due: "14:30", status: "running", oee: 84 },
  { id: "WO-1043", product: "Vanilla yogurt · 1 kg", line: "Line 2", target: 6000, produced: 0, due: "18:00", status: "released", oee: 0 },
  { id: "WO-1041", product: "Blueberry yogurt · 500 g", line: "Line 1", target: 9000, produced: 8970, due: "10:10", status: "closed", oee: 88 },
  { id: "WO-1044", product: "Plain yogurt · 2 kg", line: "Line 4", target: 4200, produced: 1180, due: "16:45", status: "held", oee: 61 },
];

const ENDPOINTS = [
  {
    method: "GET",
    path: "/api/v1/workorders",
    summary: "List released and running work orders for the plant.",
    response: `[
  {
    "id": "WO-1042",
    "product": "Strawberry yogurt · 500 g",
    "line": "Line 3",
    "target": 12000,
    "produced": 8420,
    "status": "running"
  },
  {
    "id": "WO-1043",
    "product": "Vanilla yogurt · 1 kg",
    "line": "Line 2",
    "target": 6000,
    "produced": 0,
    "status": "released"
  }
]`,
  },
  {
    method: "GET",
    path: "/api/v1/workorders/WO-1042",
    summary: "Read one work order and its current schedule state.",
    response: `{
  "id": "WO-1042",
  "product": "Strawberry yogurt · 500 g",
  "line": "Line 3",
  "target": 12000,
  "produced": 8420,
  "scrap": 0.7,
  "due": "2025-06-12T14:30:00Z",
  "status": "running"
}`,
  },
  {
    method: "POST",
    path: "/api/v1/production/confirm",
    summary: "Confirm a production quantity from the line.",
    response: `{
  "accepted": true,
  "workOrder": "WO-1042",
  "quantity": 240,
  "produced": 8420,
  "remaining": 3580,
  "idempotencyKey": "line3-8420"
}`,
  },
  {
    method: "GET",
    path: "/api/v1/oee?line=3&shift=A",
    summary: "Return availability, performance, quality, and OEE.",
    response: `{
  "line": "Line 3",
  "shift": "A",
  "availability": 0.91,
  "performance": 0.94,
  "quality": 0.963,
  "oee": 0.824
}`,
  },
  {
    method: "POST",
    path: "/api/v1/quality/results",
    summary: "Post a lab or inline quality result against a batch.",
    response: `{
  "accepted": true,
  "batch": "B-2025-0612-03",
  "result": "pass",
  "measurements": {
    "ph": 4.42,
    "temperatureC": 6.1
  }
}`,
  },
];

const CSHARP = `public sealed class WorkOrderService
{
    private readonly IWorkOrderRepository _repository;
    private readonly IProductionBus _bus;

    public WorkOrderService(IWorkOrderRepository repository, IProductionBus bus)
    {
        _repository = repository;
        _bus = bus;
    }

    public async Task<WorkOrder?> GetAsync(string id, CancellationToken ct)
        => await _repository.FindAsync(id, ct);

    public async Task<ProductionConfirmation> ConfirmAsync(
        string id, int quantity, string idempotencyKey, CancellationToken ct)
    {
        var order = await _repository.FindAsync(id, ct)
            ?? throw new WorkOrderNotFoundException(id);

        if (quantity <= 0)
            throw new ValidationException("Quantity must be positive.");

        var updated = order with { Produced = order.Produced + quantity };
        await _repository.SaveAsync(updated, ct);
        await _bus.PublishAsync(new ProductionConfirmed(updated.Id, quantity), ct);

        return new ProductionConfirmation(updated.Id, updated.Produced, idempotencyKey);
    }
}`;

const BUILD_OUTPUT = `$ dotnet restore
  Restored Rungly.Mes.Api.csproj (in 612 ms).

$ dotnet build -c Release --no-restore
  Rungly.Mes.Domain -> bin/Release/net8.0/Rungly.Mes.Domain.dll
  Rungly.Mes.Api -> bin/Release/net8.0/Rungly.Mes.Api.dll
  Build succeeded. 0 Warning(s). 0 Error(s).

$ dotnet test --no-build
  Passed! - Failed: 0, Passed: 14, Skipped: 0, Total: 14, Duration: 1.4 s`;

function statusTone(status: WorkOrder["status"]): "emerald" | "amber" | "violet" | "neutral" | "rose" {
  if (status === "running") return "emerald";
  if (status === "released") return "violet";
  if (status === "held") return "amber";
  if (status === "closed") return "neutral";
  return "rose";
}

export function MesWorkspace() {
  const [tab, setTab] = useState<Tab>("overview");
  const [selectedEndpoint, setSelectedEndpoint] = useState(0);
  const [restResponse, setRestResponse] = useState<string | null>(null);
  const [buildOutput, setBuildOutput] = useState<string | null>(null);
  const [erpLog, setErpLog] = useState<string[]>([]);

  const endpoint = ENDPOINTS[selectedEndpoint];
  const running = WORK_ORDERS.filter((order) => order.status === "running").length;
  const totalProduced = WORK_ORDERS.reduce((sum, order) => sum + order.produced, 0);
  const totalTarget = WORK_ORDERS.reduce((sum, order) => sum + order.target, 0);

  return (
    <div className="min-w-0 space-y-4">
      <section className="min-w-0 rounded-xl border border-line bg-panel p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
              <Factory className="h-3.5 w-3.5" /> Manufacturing execution
            </div>
            <h1 className="mt-1.5 font-display text-2xl text-ink">MES workbench</h1>
            <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted">
              Work orders, production confirmation, genealogy, SQL, REST APIs, C#/.NET services, and ERP integration.
              This is the layer between the line and the business.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="emerald">{running} running</Badge>
            <Badge tone="violet">4 work orders</Badge>
            <Badge tone="cyan">5 REST endpoints</Badge>
            <Badge tone="amber">1 integration warning</Badge>
          </div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Shift OEE", value: "82.4%", delta: "+2.1", icon: Timer, note: "availability × performance × quality" },
            { label: "First-pass yield", value: "97.8%", delta: "+0.4", icon: ShieldCheck, note: "quality holds at the filler" },
            { label: "Produced / target", value: `${totalProduced.toLocaleString()} / ${totalTarget.toLocaleString()}`, delta: "68%", icon: Boxes, note: "all active work orders" },
            { label: "OTIF", value: "96.1%", delta: "-0.6", icon: Truck, note: "on-time, in-full this week" },
          ].map((metric) => (
            <div key={metric.label} className="rounded-lg border border-line bg-surface p-3">
              <div className="flex items-center justify-between">
                <span className="text-[9.5px] text-faint">{metric.label}</span>
                <metric.icon className="h-3.5 w-3.5 text-accent" />
              </div>
              <p className="mt-1 text-xl font-semibold text-ink">{metric.value}</p>
              <p className="text-[9px] text-muted">{metric.delta} · {metric.note}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex min-w-0 gap-0.5 overflow-x-auto border-b border-line">
        {([
          ["overview", "Overview", ClipboardList],
          ["sql", "SQL", Database],
          ["rest", "REST API", Server],
          ["dotnet", "C# / .NET", Code2],
          ["erp", "ERP integration", GitBranch],
        ] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-[10px] font-medium transition-colors",
              tab === id ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,.7fr)]">
          <section className="min-w-0 rounded-xl border border-line bg-panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Work order queue</p>
              <span className="text-[9px] text-faint">Line 1–4 · shift A</span>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[10px]">
                <thead className="text-[8.5px] uppercase tracking-wide text-faint">
                  <tr className="border-b border-line">
                    <th className="pb-2 font-medium">Work order</th>
                    <th className="pb-2 font-medium">Line</th>
                    <th className="pb-2 font-medium">Progress</th>
                    <th className="pb-2 font-medium">OEE</th>
                    <th className="pb-2 font-medium">Due</th>
                    <th className="pb-2 font-medium">State</th>
                  </tr>
                </thead>
                <tbody>
                  {WORK_ORDERS.map((order) => {
                    const percent = Math.round((order.produced / order.target) * 100);
                    return (
                      <tr key={order.id} className="border-b border-line/70 last:border-0">
                        <td className="py-2.5">
                          <p className="font-mono text-[9.5px] text-accent-bright">{order.id}</p>
                          <p className="text-ink">{order.product}</p>
                        </td>
                        <td className="py-2.5 text-muted">{order.line}</td>
                        <td className="py-2.5">
                          <div className="flex items-center gap-2">
                            <Progress value={percent} className="h-1.5 w-20" />
                            <span className="tabular-nums text-[9px] text-muted">{percent}%</span>
                          </div>
                        </td>
                        <td className="py-2.5 tabular-nums text-muted">{order.oee ? `${order.oee}%` : "—"}</td>
                        <td className="py-2.5 text-muted">{order.due}</td>
                        <td className="py-2.5"><Badge tone={statusTone(order.status)}>{order.status}</Badge></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[9px] text-faint">
              <span>Released work orders come from ERP.</span>
              <span>·</span>
              <span>Production confirmations flow back to ERP and SCADA.</span>
            </div>
          </section>

          <section className="min-w-0 rounded-xl border border-line bg-panel p-4">
            <p className="text-sm font-semibold text-ink">Integration health</p>
            <div className="mt-3 space-y-2">
              {[
                { name: "ERP → MES", detail: "work orders + BOM", status: "healthy", latency: "42 ms" },
                { name: "MES → SCADA", detail: "production confirmation", status: "healthy", latency: "18 ms" },
                { name: "MES → historian", detail: "quality results", status: "warning", latency: "18 s backlog" },
                { name: "MES → ERP", detail: "inventory posting", status: "healthy", latency: "61 ms" },
              ].map((flow) => (
                <div key={flow.name} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-2.5 py-2">
                  <div>
                    <p className="text-[9.5px] font-medium text-ink">{flow.name}</p>
                    <p className="text-[8px] text-faint">{flow.detail}</p>
                  </div>
                  <div className="text-right">
                    <Badge tone={flow.status === "healthy" ? "emerald" : "amber"}>{flow.status}</Badge>
                    <p className="mt-0.5 font-mono text-[8px] text-faint">{flow.latency}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-lg border border-amber/40 bg-amber/10 p-2.5">
              <p className="flex items-center gap-1.5 text-[9.5px] font-medium text-ink"><TriangleAlert className="h-3.5 w-3.5 text-amber" /> History writer backlog</p>
              <p className="mt-1 text-[9px] leading-relaxed text-muted">
                Quality records are buffered on the MES gateway. Production is safe; reporting is delayed. Check the historian
                queue and retry with the same idempotency key.
              </p>
            </div>
          </section>
        </div>
      ) : null}

      {tab === "sql" ? (
        <SqlWorkbench
          tables={MES_TABLES}
          title="MES database"
          description="Query work orders, production runs, quality results, and inventory postings."
          initialQuery="SELECT work_order, product, line, produced, target, status FROM workorders ORDER BY status DESC"
          samples={[
            { label: "Open work orders", query: "SELECT work_order, product, line, produced, target, status FROM workorders ORDER BY status DESC" },
            { label: "OEE by line", query: "SELECT line, shift, availability, performance, quality, oee FROM oee ORDER BY line ASC" },
            { label: "Quality results", query: "SELECT time, batch, work_order, result, ph, temperature FROM quality ORDER BY time DESC" },
            { label: "Inventory postings", query: "SELECT time, item, quantity, direction, status FROM inventory ORDER BY time DESC" },
          ]}
        />
      ) : null}

      {tab === "rest" ? (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section className="min-w-0 rounded-xl border border-line bg-panel p-4">
            <p className="text-sm font-semibold text-ink">Endpoint explorer</p>
            <p className="mt-0.5 text-[10px] text-faint">Contract-first integration with the line and the ERP.</p>
            <div className="mt-3 space-y-1.5">
              {ENDPOINTS.map((item, index) => (
                <button
                  key={`${item.method}-${item.path}`}
                  onClick={() => {
                    setSelectedEndpoint(index);
                    setRestResponse(null);
                  }}
                  className={cn(
                    "w-full rounded-lg border px-2.5 py-2 text-left transition-colors",
                    selectedEndpoint === index ? "border-accent/50 bg-accent-soft/50" : "border-line bg-surface hover:border-line-strong",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className={cn("rounded px-1.5 py-0.5 font-mono text-[8px] font-semibold", item.method === "GET" ? "bg-cyan/15 text-cyan" : "bg-emerald/15 text-emerald")}>
                      {item.method}
                    </span>
                    <span className="font-mono text-[9.5px] text-ink">{item.path}</span>
                  </div>
                  <p className="mt-1 text-[9px] text-muted">{item.summary}</p>
                </button>
              ))}
            </div>
            <Button className="mt-3" size="sm" onClick={() => setRestResponse(endpoint.response)}>
              <Play className="h-3.5 w-3.5" /> Send request
            </Button>
          </section>
          <section className="min-w-0 rounded-xl border border-line bg-panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Response</p>
              <span className="font-mono text-[8px] text-faint">200 OK · application/json</span>
            </div>
            <pre className="mt-3 min-h-[280px] overflow-x-auto rounded-lg border border-line bg-surface p-3 font-mono text-[9px] leading-relaxed text-muted">
              {restResponse ?? "// Select an endpoint and send a request."}
            </pre>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-line bg-surface p-2.5">
                <p className="text-[9px] font-medium text-ink">Idempotency</p>
                <p className="mt-0.5 font-mono text-[8px] text-faint">Idempotency-Key: line3-8420</p>
              </div>
              <div className="rounded-lg border border-line bg-surface p-2.5">
                <p className="text-[9px] font-medium text-ink">Errors</p>
                <p className="mt-0.5 font-mono text-[8px] text-faint">409 duplicate · 422 validation</p>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {tab === "dotnet" ? (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
          <section className="min-w-0 rounded-xl border border-line bg-panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">WorkOrderService.cs</p>
              <Badge tone="violet">.NET 8</Badge>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-lg border border-line bg-surface p-3 font-mono text-[9px] leading-relaxed text-muted">
              {CSHARP}
            </pre>
          </section>
          <div className="space-y-3">
            <section className="min-w-0 rounded-xl border border-line bg-panel p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">Build & test</p>
                <Button variant="outline" size="sm" onClick={() => setBuildOutput(BUILD_OUTPUT)}>
                  <RefreshCw className="h-3.5 w-3.5" /> Run
                </Button>
              </div>
              <pre className="mt-3 min-h-[160px] overflow-x-auto rounded-lg border border-line bg-surface p-3 font-mono text-[8.5px] leading-relaxed text-muted">
                {buildOutput ?? "$ dotnet test\n// Run the service test suite."}
              </pre>
            </section>
            <section className="min-w-0 rounded-xl border border-line bg-panel p-4">
              <p className="text-sm font-semibold text-ink">Service boundaries</p>
              <ul className="mt-2 space-y-1.5 text-[9.5px] leading-relaxed text-muted">
                {[
                  "Domain model owns work order state and quantity rules.",
                  "Repository wraps SQL with explicit transactions.",
                  "REST controller validates input and returns problem details.",
                  "Outbox publishes ProductionConfirmed after commit.",
                  "ERP adapter maps external IDs without leaking them inward.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" /> {item}</li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      ) : null}

      {tab === "erp" ? (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section className="min-w-0 rounded-xl border border-line bg-panel p-4">
            <p className="text-sm font-semibold text-ink">Source-of-truth map</p>
            <p className="mt-0.5 text-[10px] text-faint">Do not let two systems own the same field.</p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-[9.5px]">
                <thead className="text-[8px] uppercase tracking-wide text-faint">
                  <tr className="border-b border-line">
                    <th className="pb-2 font-medium">Entity</th>
                    <th className="pb-2 font-medium">Owner</th>
                    <th className="pb-2 font-medium">MES role</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Work order", "ERP", "schedule and confirm"],
                    ["BOM / recipe", "ERP", "enforce revision"],
                    ["Production quantity", "MES", "report to ERP"],
                    ["Quality result", "MES / LIMS", "hold and release"],
                    ["Inventory lot", "ERP", "consume and post"],
                    ["Equipment state", "SCADA", "expose OEE inputs"],
                  ].map(([entity, owner, role]) => (
                    <tr key={entity} className="border-b border-line/70 last:border-0">
                      <td className="py-2 text-ink">{entity}</td>
                      <td className="py-2 font-mono text-[8.5px] text-accent-bright">{owner}</td>
                      <td className="py-2 text-muted">{role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="min-w-0 rounded-xl border border-line bg-panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Sync run</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setErpLog([
                    "pull work orders · 4 received · 2 updated",
                    "map BOM revisions · 4 matched · 0 conflicts",
                    "post production confirmations · 3 sent · 3 accepted",
                    "post inventory consumption · 2 sent · 1 retry scheduled",
                    "sync complete · idempotency keys retained for 24 h",
                  ])
                }
              >
                <RefreshCw className="h-3.5 w-3.5" /> Run sync
              </Button>
            </div>
            <div className="mt-3 space-y-2">
              {[
                { label: "Work orders", value: "4 open", tone: "emerald" as const },
                { label: "BOM conflicts", value: "0", tone: "emerald" as const },
                { label: "Inventory retries", value: "1 queued", tone: "amber" as const },
                { label: "Last successful run", value: "42 s ago", tone: "neutral" as const },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-lg border border-line bg-surface px-2.5 py-2">
                  <span className="text-[9.5px] text-muted">{item.label}</span>
                  <Badge tone={item.tone}>{item.value}</Badge>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-lg border border-line bg-surface p-2 font-mono text-[8.5px] leading-relaxed text-muted">
              {erpLog.length ? erpLog.map((line) => <p key={line}>{line}</p>) : <p>// Run sync to inspect the integration trace.</p>}
            </div>
          </section>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-[10px] text-muted">
        <span className="inline-flex items-center gap-1.5"><Layers className="h-3.5 w-3.5 text-accent" /> ERP → MES → SCADA → PLC</span>
        <Link href="/automation" className="inline-flex items-center gap-1.5 text-accent-bright hover:underline">
          Automation overview <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
