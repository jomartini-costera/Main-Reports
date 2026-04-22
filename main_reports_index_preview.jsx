"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  UploadCloud,
  FileSpreadsheet,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Search,
  ChevronDown,
  Zap,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  FileBarChart2,
  Calendar,
  Database,
  Upload,
  BarChart2,
  Layers,
  Eye,
  Printer,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

type FileStatus = "uploading" | "processed" | "error";
type Platform = "Meta" | "Google" | "TikTok" | "GA4" | "Unknown";

type MetricCategory =
  | "Meta"
  | "Google"
  | "TikTok"
  | "Web Metrics"
  | "Social Media"
  | "Calculated";

interface UploadedFile {
  id: string;
  name: string;
  extension: "csv" | "xlsx";
  platform: Platform;
  status: FileStatus;
  size: number;
  uploadedAt: Date;
}

interface Metric {
  key: string;
  label: string;
  category: MetricCategory;
  source: string;
  computed?: boolean;
  description?: string;
}

interface SelectedMetric extends Metric {
  selectedAt: Date;
}

interface KPIData {
  key: string;
  label: string;
  value: string | number;
  formatted: string;
  change: number;
  trend: "up" | "down" | "neutral";
}

interface TrendDataPoint {
  date: string;
  meta: number;
  google: number;
  tiktok: number;
  total: number;
}

interface ChannelBreakdown {
  channel: string;
  spend: number;
  revenue: number;
  roas: number;
  ctr: number;
  color: string;
}

interface Insight {
  id: string;
  type: "positive" | "negative" | "neutral";
  source: string;
  message: string;
}

interface GeneratedReport {
  id: string;
  name: string;
  createdAt: Date;
  dateRange: { from: string; to: string };
  sources: string[];
  metrics: SelectedMetric[];
  kpis: KPIData[];
  trendData: TrendDataPoint[];
  channelBreakdown: ChannelBreakdown[];
  insights: Insight[];
}

// ─── Mock data ───────────────────────────────────────────────────────────────

const METRICS_CATALOG: Metric[] = [
  { key: "meta_clicks", label: "Clicks", category: "Meta", source: "Meta Ads", description: "Total link clicks from Meta campaigns" },
  { key: "meta_impressions", label: "Impressions", category: "Meta", source: "Meta Ads", description: "Total ad impressions on Meta" },
  { key: "meta_ctr", label: "CTR", category: "Meta", source: "Meta Ads", computed: true, description: "Click-through rate on Meta" },
  { key: "meta_cpc", label: "CPC", category: "Meta", source: "Meta Ads", computed: true, description: "Cost per click on Meta" },
  { key: "meta_cpa", label: "CPA", category: "Meta", source: "Meta Ads", computed: true, description: "Cost per acquisition on Meta" },
  { key: "meta_spend", label: "Spend", category: "Meta", source: "Meta Ads", description: "Total spend on Meta Ads" },
  { key: "meta_roas", label: "ROAS", category: "Meta", source: "Meta Ads", computed: true, description: "Return on ad spend from Meta" },
  { key: "meta_revenue", label: "Revenue", category: "Meta", source: "Meta Ads", description: "Revenue attributed to Meta" },
  { key: "meta_purchases", label: "Purchases", category: "Meta", source: "Meta Ads", description: "Total purchases from Meta campaigns" },

  { key: "google_clicks", label: "Clicks", category: "Google", source: "Google Ads", description: "Total clicks from Google campaigns" },
  { key: "google_impressions", label: "Impressions", category: "Google", source: "Google Ads", description: "Total impressions on Google" },
  { key: "google_ctr", label: "CTR", category: "Google", source: "Google Ads", computed: true, description: "Click-through rate on Google" },
  { key: "google_cpc", label: "CPC", category: "Google", source: "Google Ads", computed: true, description: "Cost per click on Google" },
  { key: "google_cpa", label: "CPA", category: "Google", source: "Google Ads", computed: true, description: "Cost per acquisition on Google" },
  { key: "google_spend", label: "Spend", category: "Google", source: "Google Ads", description: "Total spend on Google Ads" },
  { key: "google_roas", label: "ROAS", category: "Google", source: "Google Ads", computed: true, description: "Return on ad spend from Google" },
  { key: "google_revenue", label: "Revenue", category: "Google", source: "Google Ads", description: "Revenue attributed to Google" },

  { key: "tiktok_clicks", label: "Clicks", category: "TikTok", source: "TikTok Ads", description: "Total clicks from TikTok campaigns" },
  { key: "tiktok_impressions", label: "Impressions", category: "TikTok", source: "TikTok Ads", description: "Total impressions on TikTok" },
  { key: "tiktok_spend", label: "Spend", category: "TikTok", source: "TikTok Ads", description: "Total spend on TikTok Ads" },
  { key: "tiktok_cpa", label: "CPA", category: "TikTok", source: "TikTok Ads", computed: true, description: "Cost per acquisition on TikTok" },

  { key: "ga4_sessions", label: "Sessions", category: "Web Metrics", source: "GA4", description: "Total sessions from GA4" },
  { key: "ga4_users", label: "Users", category: "Web Metrics", source: "GA4", description: "Unique users from GA4" },
  { key: "ga4_transactions", label: "Transactions", category: "Web Metrics", source: "GA4", description: "E-commerce transactions in GA4" },
  { key: "ga4_conversion_rate", label: "Conversion Rate", category: "Web Metrics", source: "GA4", computed: true, description: "Session conversion rate from GA4" },
  { key: "ga4_event_count", label: "Event Count", category: "Web Metrics", source: "GA4", description: "Total events tracked in GA4" },

  { key: "calc_total_roas", label: "Total ROAS", category: "Calculated", source: "Calculated", computed: true, description: "Blended ROAS across all channels" },
  { key: "calc_total_spend", label: "Total Spend", category: "Calculated", source: "Calculated", computed: true, description: "Total spend across all channels" },
  { key: "calc_total_revenue", label: "Total Revenue", category: "Calculated", source: "Calculated", computed: true, description: "Total revenue across all channels" },
  { key: "calc_avg_cpc", label: "Avg CPC", category: "Calculated", source: "Calculated", computed: true, description: "Average CPC across all channels" },
];

const MOCK_FILES: UploadedFile[] = [
  {
    id: "f1",
    name: "meta_ads_export_nov2024.csv",
    extension: "csv",
    platform: "Meta",
    status: "processed",
    size: 245120,
    uploadedAt: new Date(),
  },
  {
    id: "f2",
    name: "google_ads_nov2024.xlsx",
    extension: "xlsx",
    platform: "Google",
    status: "processed",
    size: 182400,
    uploadedAt: new Date(),
  },
];

const MOCK_KPIS: KPIData[] = [
  { key: "total_spend", label: "Total Spend", value: 48320, formatted: "$48,320", change: 12.4, trend: "up" },
  { key: "total_revenue", label: "Revenue", value: 187450, formatted: "$187,450", change: 23.1, trend: "up" },
  { key: "roas", label: "ROAS", value: 3.88, formatted: "3.88x", change: 9.6, trend: "up" },
  { key: "ctr", label: "CTR", value: 2.34, formatted: "2.34%", change: -4.2, trend: "down" },
  { key: "sessions", label: "Sessions", value: 94210, formatted: "94,210", change: 7.8, trend: "up" },
  { key: "transactions", label: "Transactions", value: 2341, formatted: "2,341", change: 18.3, trend: "up" },
];

const MOCK_TREND_DATA: TrendDataPoint[] = [
  { date: "Nov 1", meta: 4200, google: 3100, tiktok: 1800, total: 9100 },
  { date: "Nov 4", meta: 5100, google: 3400, tiktok: 2100, total: 10600 },
  { date: "Nov 7", meta: 4800, google: 3800, tiktok: 1950, total: 10550 },
  { date: "Nov 10", meta: 6200, google: 4100, tiktok: 2300, total: 12600 },
  { date: "Nov 13", meta: 5900, google: 3700, tiktok: 2100, total: 11700 },
  { date: "Nov 16", meta: 7100, google: 4500, tiktok: 2600, total: 14200 },
  { date: "Nov 19", meta: 6800, google: 4200, tiktok: 2400, total: 13400 },
  { date: "Nov 22", meta: 8200, google: 5100, tiktok: 2900, total: 16200 },
  { date: "Nov 25", meta: 7600, google: 4800, tiktok: 2700, total: 15100 },
  { date: "Nov 28", meta: 9100, google: 5600, tiktok: 3200, total: 17900 },
];

const MOCK_CHANNEL_BREAKDOWN: ChannelBreakdown[] = [
  { channel: "Meta Ads", spend: 22400, revenue: 91200, roas: 4.07, ctr: 2.81, color: "#1877F2" },
  { channel: "Google Ads", spend: 18900, revenue: 73800, roas: 3.9, ctr: 3.12, color: "#EA4335" },
  { channel: "TikTok Ads", spend: 7020, revenue: 22450, roas: 3.2, ctr: 1.44, color: "#010101" },
];

const MOCK_INSIGHTS: Insight[] = [
  { id: "i1", type: "positive", source: "Meta", message: "Meta mostró un aumento de CTR del 12% respecto al período anterior, impulsado por creatividades en formato Reels." },
  { id: "i2", type: "neutral", source: "Google", message: "Google concentró el mayor spend del período con $18,900, representando un 39% del presupuesto total." },
  { id: "i3", type: "negative", source: "GA4", message: "GA4 registró una caída de sesiones en la segunda mitad del rango, posiblemente relacionada con cambios en la landing page." },
  { id: "i4", type: "positive", source: "General", message: "El ROAS blended de 3.88x supera el benchmark del sector, indicando una campaña eficiente." },
  { id: "i5", type: "positive", source: "TikTok", message: "TikTok Ads registró el mayor crecimiento porcentual de conversiones a pesar del menor presupuesto asignado." },
];

const BASE_REPORT: GeneratedReport = {
  id: "demo-report",
  name: "Main Report — Noviembre 2024",
  createdAt: new Date(),
  dateRange: { from: "Nov 1, 2024", to: "Nov 30, 2024" },
  sources: ["Meta Ads", "Google Ads", "TikTok Ads", "GA4"],
  metrics: [],
  kpis: MOCK_KPIS,
  trendData: MOCK_TREND_DATA,
  channelBreakdown: MOCK_CHANNEL_BREAKDOWN,
  insights: MOCK_INSIGHTS,
};

// ─── Shared styles ───────────────────────────────────────────────────────────

const PLATFORM_COLORS: Record<Platform, string> = {
  Meta: "bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:ring-blue-800",
  Google: "bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-900/30 dark:text-red-300 dark:ring-red-800",
  TikTok: "bg-slate-100 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-600",
  GA4: "bg-orange-50 text-orange-700 ring-1 ring-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:ring-orange-800",
  Unknown: "bg-slate-100 text-slate-500 ring-1 ring-slate-200 dark:bg-slate-700 dark:text-slate-400",
};

const CATEGORY_COLORS: Record<MetricCategory, string> = {
  Meta: "bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:ring-blue-800",
  Google: "bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-900/30 dark:text-red-300 dark:ring-red-800",
  TikTok: "bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-600",
  "Web Metrics": "bg-orange-50 text-orange-700 ring-1 ring-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:ring-orange-800",
  "Social Media": "bg-purple-50 text-purple-700 ring-1 ring-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:ring-purple-800",
  Calculated: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:ring-indigo-800",
};

const TYPE_CONFIG = {
  positive: {
    bg: "bg-emerald-50 dark:bg-emerald-900/20",
    border: "border-emerald-200 dark:border-emerald-800/60",
    icon: TrendingUp,
    iconColor: "text-emerald-600 dark:text-emerald-400",
    badge: "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300",
    badgeLabel: "Positivo",
  },
  negative: {
    bg: "bg-red-50 dark:bg-red-900/20",
    border: "border-red-200 dark:border-red-800/60",
    icon: TrendingDown,
    iconColor: "text-red-500 dark:text-red-400",
    badge: "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300",
    badgeLabel: "Alerta",
  },
  neutral: {
    bg: "bg-blue-50 dark:bg-blue-900/20",
    border: "border-blue-200 dark:border-blue-800/60",
    icon: Info,
    iconColor: "text-blue-500 dark:text-blue-400",
    badge: "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300",
    badgeLabel: "Info",
  },
} as const;

// ─── Utils ───────────────────────────────────────────────────────────────────

const PLATFORM_DETECT: Record<string, Platform> = {
  meta: "Meta",
  facebook: "Meta",
  google: "Google",
  tiktok: "TikTok",
  ga4: "GA4",
  analytics: "GA4",
};

function detectPlatform(name: string): Platform {
  const lower = name.toLowerCase();
  for (const [keyword, platform] of Object.entries(PLATFORM_DETECT)) {
    if (lower.includes(keyword)) return platform;
  }
  return "Unknown";
}

function buildMockFile(file: File): UploadedFile {
  const ext = file.name.endsWith(".xlsx") ? "xlsx" : "csv";
  return {
    id: `file-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name: file.name,
    extension: ext,
    platform: detectPlatform(file.name),
    status: "uploading",
    size: file.size,
    uploadedAt: new Date(),
  };
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function normalize(values: number[], max: number) {
  return values.map((v) => (v / max) * 100);
}

// ─── Small components ────────────────────────────────────────────────────────

function Section({
  icon: Icon,
  title,
  subtitle,
  children,
  step,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  step: number;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-3 border-b border-slate-100 bg-slate-50/80 px-6 py-5 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white shadow-sm">
          {step}
        </div>
        <div className="flex items-center gap-2.5">
          <Icon className="h-5 w-5 flex-shrink-0 text-indigo-500" />
          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-white">{title}</p>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{subtitle}</p>
          </div>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: UploadedFile["status"] }) {
  if (status === "uploading") {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
        <Loader2 className="h-3 w-3 animate-spin" />
        Procesando...
      </span>
    );
  }
  if (status === "processed") {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Procesado
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
      <AlertCircle className="h-3.5 w-3.5" />
      Error
    </span>
  );
}

function Uploader({ onFilesAdded }: { onFilesAdded: (files: UploadedFile[]) => void }) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      const accepted = Array.from(fileList).filter((f) => f.name.endsWith(".csv") || f.name.endsWith(".xlsx"));
      if (accepted.length === 0) return;
      const mocks = accepted.map(buildMockFile);
      onFilesAdded(mocks);
      setTimeout(() => {
        onFilesAdded(
          mocks.map((f) => ({
            ...f,
            status: Math.random() > 0.1 ? "processed" : "error",
          }))
        );
      }, 1500);
    },
    [onFilesAdded]
  );

  return (
    <div
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        processFiles(e.dataTransfer.files);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onClick={() => inputRef.current?.click()}
      className={`relative flex cursor-pointer select-none flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 transition-all duration-200 ${
        isDragging
          ? "scale-[1.01] border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20"
          : "border-slate-200 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/60 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:bg-indigo-950/10"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx"
        multiple
        className="hidden"
        onChange={(e) => {
          processFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className={`flex h-14 w-14 items-center justify-center rounded-full transition-colors duration-200 ${isDragging ? "bg-indigo-100 dark:bg-indigo-900/40" : "bg-white shadow-sm dark:bg-slate-800"}`}>
        {isDragging ? (
          <UploadCloud className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
        ) : (
          <FileSpreadsheet className="h-7 w-7 text-slate-400 dark:text-slate-500" />
        )}
      </div>

      <div className="text-center">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          {isDragging ? "Suelta los archivos aquí" : "Carga tus archivos de reporte"}
        </p>
        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
          Arrastra o haz clic · .csv y .xlsx · múltiples archivos permitidos
        </p>
      </div>

      <div className="mt-1 flex gap-2">
        {["Meta Ads", "Google Ads", "TikTok", "GA4"].map((src) => (
          <span
            key={src}
            className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-700 dark:text-slate-400"
          >
            {src}
          </span>
        ))}
      </div>
    </div>
  );
}

function UploadedFilesList({ files, onRemove }: { files: UploadedFile[]; onRemove: (id: string) => void }) {
  if (files.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {files.length} archivo{files.length !== 1 ? "s" : ""} cargado{files.length !== 1 ? "s" : ""}
      </p>
      {files.map((file) => (
        <div
          key={file.id}
          className="group flex items-center gap-3 rounded-lg border border-slate-100 bg-white p-3 transition-colors hover:border-slate-200 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-slate-600"
        >
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-700">
            {file.extension === "xlsx" ? (
              <FileSpreadsheet className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" size={18} />
            ) : (
              <FileText className="h-4.5 w-4.5 text-sky-600 dark:text-sky-400" size={18} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{file.name}</p>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="text-[11px] text-slate-400 dark:text-slate-500">{formatBytes(file.size)}</span>
              <span className="text-slate-200 dark:text-slate-600">·</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${PLATFORM_COLORS[file.platform]}`}>
                {file.platform}
              </span>
            </div>
          </div>

          <StatusBadge status={file.status} />

          <button
            onClick={() => onRemove(file.id)}
            className="ml-1 flex-shrink-0 rounded-md p-1 text-slate-300 opacity-0 transition-colors group-hover:opacity-100 hover:bg-slate-100 hover:text-slate-500 dark:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-400"
            aria-label="Eliminar archivo"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function MetricSelector({ selectedKeys, onSelect }: { selectedKeys: string[]; onSelect: (metric: Metric) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return METRICS_CATALOG.filter(
      (m) =>
        !selectedKeys.includes(m.key) &&
        (q === "" ||
          m.label.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.source.toLowerCase().includes(q))
    );
  }, [query, selectedKeys]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [filtered]);

  React.useEffect(() => {
    function handle(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const handleSelect = useCallback(
    (metric: Metric) => {
      onSelect(metric);
      setQuery("");
      setOpen(false);
      inputRef.current?.focus();
    },
    [onSelect]
  );

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex items-center gap-2 rounded-lg border bg-white px-3 py-2.5 transition-all duration-150 dark:bg-slate-800 ${
          open
            ? "border-indigo-400 ring-2 ring-indigo-100 dark:border-indigo-500 dark:ring-indigo-900/50"
            : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"
        }`}
        onClick={() => {
          setOpen(true);
          inputRef.current?.focus();
        }}
      >
        <Search className="h-4 w-4 flex-shrink-0 text-slate-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
              setOpen(true);
              return;
            }
            if (e.key === "Escape") {
              setOpen(false);
              return;
            }
            if (e.key === "ArrowDown") {
              setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
            } else if (e.key === "ArrowUp") {
              setActiveIndex((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter" && filtered[activeIndex]) {
              handleSelect(filtered[activeIndex]);
            }
          }}
          placeholder="Buscar métrica por nombre, canal o categoría..."
          className="flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200 dark:placeholder:text-slate-500"
        />
        {query && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setQuery("");
              inputRef.current?.focus();
            }}
            className="text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <ChevronDown className={`h-4 w-4 flex-shrink-0 text-slate-400 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </div>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 dark:border-slate-700 dark:bg-slate-800 dark:shadow-black/40">
          {filtered.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-400 dark:text-slate-500">No se encontraron métricas</div>
          ) : (
            <ul className="max-h-64 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-700/60">
              {filtered.map((metric, i) => (
                <li
                  key={metric.key}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(metric);
                  }}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5 transition-colors ${
                    i === activeIndex ? "bg-indigo-50 dark:bg-indigo-900/20" : "hover:bg-slate-50 dark:hover:bg-slate-700/40"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{metric.label}</span>
                    {metric.description && (
                      <p className="truncate text-xs text-slate-400 dark:text-slate-500">{metric.description}</p>
                    )}
                  </div>
                  <div className="flex flex-shrink-0 items-center gap-1.5">
                    {metric.computed && (
                      <span className="flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
                        <Zap className="h-2.5 w-2.5" />
                        Calc
                      </span>
                    )}
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${CATEGORY_COLORS[metric.category]}`}>
                      {metric.category}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center gap-1.5 border-t border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/80">
            <span className="text-[10px] text-slate-400 dark:text-slate-500">{filtered.length} disponible{filtered.length !== 1 ? "s" : ""}</span>
            <span className="ml-auto text-[10px] text-slate-300 dark:text-slate-600">↑↓ navegar · ↵ seleccionar · Esc cerrar</span>
          </div>
        </div>
      )}
    </div>
  );
}

function SelectedMetricsList({ metrics, onRemove }: { metrics: SelectedMetric[]; onRemove: (key: string) => void }) {
  if (metrics.length === 0) {
    return (
      <div className="flex h-16 items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
        <p className="text-sm text-slate-400 dark:text-slate-500">Agrega métricas usando el selector de arriba</p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {metrics.map((m) => (
        <div
          key={m.key}
          className="group flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1.5 pl-3 pr-2 shadow-sm transition-all duration-150 hover:border-slate-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600"
        >
          {m.computed && <Zap className="h-3 w-3 flex-shrink-0 text-amber-500" />}
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{m.label}</span>
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${CATEGORY_COLORS[m.category]}`}>{m.category}</span>
          <button
            onClick={() => onRemove(m.key)}
            className="ml-0.5 flex-shrink-0 rounded-full p-0.5 text-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-500 dark:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-400"
            aria-label={`Eliminar ${m.label}`}
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

function ReportBuilderActions({
  hasFiles,
  hasMetrics,
  onGenerate,
  isLoading = false,
}: {
  hasFiles: boolean;
  hasMetrics: boolean;
  onGenerate: () => void;
  isLoading?: boolean;
}) {
  const canGenerate = hasFiles && hasMetrics && !isLoading;

  const missing: string[] = [];
  if (!hasFiles) missing.push("al menos un archivo cargado");
  if (!hasMetrics) missing.push("al menos una métrica seleccionada");

  return (
    <div className="flex flex-col gap-3">
      {missing.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-700 dark:border-amber-800/60 dark:bg-amber-900/20 dark:text-amber-300">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <p className="text-sm">Para continuar, necesitas {missing.join(" y ")}.</p>
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500">
          {hasFiles && (
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
              Archivos listos
            </span>
          )}
          {hasMetrics && (
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-indigo-400"></span>
              Métricas configuradas
            </span>
          )}
        </div>

        <button
          onClick={onGenerate}
          disabled={!canGenerate}
          className={`flex items-center gap-2.5 rounded-xl px-6 py-2.5 text-sm font-semibold shadow-sm transition-all duration-200 ${
            canGenerate
              ? "bg-indigo-600 text-white shadow-indigo-200 hover:bg-indigo-700 hover:shadow-md active:scale-[0.98] dark:shadow-indigo-900/50"
              : "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
          }`}
        >
          <Sparkles className={`h-4 w-4 ${isLoading ? "animate-pulse" : ""}`} />
          {isLoading ? "Generando reporte..." : "Generar Main Report"}
        </button>
      </div>
    </div>
  );
}

function ReportPreviewCard({
  reportName = "Main Report",
  dateRange = { from: "Nov 1, 2024", to: "Nov 30, 2024" },
  sources = [],
  metricsCount = 0,
  filesCount = 0,
}: {
  reportName?: string;
  dateRange?: { from: string; to: string };
  sources?: string[];
  metricsCount?: number;
  filesCount?: number;
}) {
  return (
    <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-5 shadow-sm dark:border-indigo-900/40 dark:from-indigo-950/30 dark:to-slate-800">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-600 shadow-sm shadow-indigo-300 dark:shadow-indigo-900">
          <FileBarChart2 className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-800 dark:text-white">{reportName}</p>
          <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">Vista previa de configuración</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-white/80 bg-white/70 p-3 dark:border-slate-700/60 dark:bg-slate-800/60">
          <div className="mb-1 flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-indigo-500" />
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Rango</p>
          </div>
          <p className="text-xs font-medium leading-tight text-slate-700 dark:text-slate-200">{dateRange.from} – {dateRange.to}</p>
        </div>

        <div className="rounded-lg border border-white/80 bg-white/70 p-3 dark:border-slate-700/60 dark:bg-slate-800/60">
          <div className="mb-1 flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5 text-indigo-500" />
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Archivos</p>
          </div>
          <p className="text-2xl font-bold text-slate-700 dark:text-slate-200">{filesCount}</p>
        </div>

        <div className="rounded-lg border border-white/80 bg-white/70 p-3 dark:border-slate-700/60 dark:bg-slate-800/60">
          <div className="mb-1 flex items-center gap-1.5">
            <span className="flex h-3.5 w-3.5 items-center text-xs font-bold text-indigo-500">KPI</span>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Métricas</p>
          </div>
          <p className="text-2xl font-bold text-slate-700 dark:text-slate-200">{metricsCount}</p>
        </div>

        <div className="rounded-lg border border-white/80 bg-white/70 p-3 dark:border-slate-700/60 dark:bg-slate-800/60">
          <div className="mb-1 flex items-center gap-1.5">
            <span className="h-2 w-2 flex-shrink-0 rounded-full bg-emerald-400"></span>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Fuentes</p>
          </div>
          <div className="mt-0.5 flex flex-wrap gap-1">
            {sources.length === 0 ? (
              <p className="text-xs text-slate-400">—</p>
            ) : (
              sources.slice(0, 3).map((s) => (
                <span key={s} className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                  {s}
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function KPICards({ kpis }: { kpis: KPIData[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      {kpis.map((kpi) => {
        const isUp = kpi.trend === "up";
        const isDown = kpi.trend === "down";
        const changeAbs = Math.abs(kpi.change);

        return (
          <div
            key={kpi.key}
            className="group relative flex flex-col gap-1 overflow-hidden rounded-xl border border-slate-100 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
          >
            <div
              className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${
                isUp ? "bg-gradient-to-br from-emerald-50/60 to-transparent dark:from-emerald-900/10" : ""
              } ${isDown ? "bg-gradient-to-br from-red-50/60 to-transparent dark:from-red-900/10" : ""}`}
            />

            <p className="relative text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{kpi.label}</p>
            <p className="relative text-2xl font-bold tracking-tight text-slate-800 dark:text-white">{kpi.formatted}</p>

            <div
              className={`relative flex items-center gap-1 text-xs font-medium ${
                isUp ? "text-emerald-600 dark:text-emerald-400" : ""
              } ${isDown ? "text-red-500 dark:text-red-400" : ""} ${kpi.trend === "neutral" ? "text-slate-400 dark:text-slate-500" : ""}`}
            >
              {isUp && <TrendingUp className="h-3.5 w-3.5" />}
              {isDown && <TrendingDown className="h-3.5 w-3.5" />}
              {kpi.trend === "neutral" && <Minus className="h-3.5 w-3.5" />}
              <span>
                {isUp ? "+" : isDown ? "-" : ""}
                {changeAbs}% vs período anterior
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TrendChartPlaceholder({ data }: { data: TrendDataPoint[] }) {
  const maxTotal = Math.max(...data.map((d) => d.total));
  const metaNorm = normalize(data.map((d) => d.meta), maxTotal);
  const googleNorm = normalize(data.map((d) => d.google), maxTotal);
  const tiktokNorm = normalize(data.map((d) => d.tiktok), maxTotal);

  const width = 560;
  const height = 160;
  const padX = 8;
  const padY = 8;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  function getPath(normalized: number[]) {
    const pts = normalized.map((v, i) => {
      const x = padX + (i / (normalized.length - 1)) * plotW;
      const y = padY + plotH - (v / 100) * plotH;
      return `${x},${y}`;
    });
    return `M${pts.join(" L")}`;
  }

  function getArea(normalized: number[]) {
    const pts = normalized.map((v, i) => {
      const x = padX + (i / (normalized.length - 1)) * plotW;
      const y = padY + plotH - (v / 100) * plotH;
      return `${x},${y}`;
    });
    const first = pts[0].split(",");
    const last = pts[pts.length - 1].split(",");
    return `M${first[0]},${padY + plotH} L${pts.join(" L")} L${last[0]},${padY + plotH} Z`;
  }

  return (
    <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Tendencia de Revenue</p>
          <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">Noviembre 2024 · por canal</p>
        </div>
        <div className="flex items-center gap-3">
          {[
            { label: "Meta", color: "#6366F1" },
            { label: "Google", color: "#F59E0B" },
            { label: "TikTok", color: "#10B981" },
          ].map((l) => (
            <div key={l.label} className="flex items-center gap-1.5">
              <span className="block h-2 w-2 rounded-full" style={{ background: l.color }} />
              <span className="text-[11px] text-slate-400 dark:text-slate-500">{l.label}</span>
            </div>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="h-40 w-full overflow-visible" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="metaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="googleGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="tiktokGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((pct) => {
          const y = padY + plotH - (pct / 100) * plotH;
          return (
            <line
              key={pct}
              x1={padX}
              y1={y}
              x2={padX + plotW}
              y2={y}
              stroke="#E2E8F0"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          );
        })}

        <path d={getArea(tiktokNorm)} fill="url(#tiktokGrad)" />
        <path d={getArea(googleNorm)} fill="url(#googleGrad)" />
        <path d={getArea(metaNorm)} fill="url(#metaGrad)" />

        <path d={getPath(tiktokNorm)} fill="none" stroke="#10B981" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d={getPath(googleNorm)} fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d={getPath(metaNorm)} fill="none" stroke="#6366F1" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

        {data.filter((_, i) => i % 2 === 0).map((d, i) => {
          const fullIndex = i * 2;
          const x = padX + (fullIndex / (data.length - 1)) * plotW;
          return (
            <text key={d.date} x={x} y={height} fontSize="9" fill="#94A3B8" textAnchor="middle" className="select-none">
              {d.date}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function ChannelBreakdownChart({ data }: { data: ChannelBreakdown[] }) {
  const totalSpend = data.reduce((s, d) => s + d.spend, 0);

  return (
    <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="mb-4">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Spend por Canal</p>
        <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">Distribución del presupuesto</p>
      </div>

      <div className="space-y-4">
        {data.map((ch) => {
          const pct = Math.round((ch.spend / totalSpend) * 100);
          return (
            <div key={ch.channel} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ background: ch.color }} />
                  <span className="font-medium text-slate-600 dark:text-slate-300">{ch.channel}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-400 dark:text-slate-500">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">${ch.spend.toLocaleString()}</span>
                  <span>{pct}%</span>
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: ch.color }} />
              </div>
              <div className="flex items-center gap-4 text-[10px] text-slate-400 dark:text-slate-500">
                <span>
                  ROAS: <strong className="text-slate-600 dark:text-slate-300">{ch.roas}x</strong>
                </span>
                <span>
                  CTR: <strong className="text-slate-600 dark:text-slate-300">{ch.ctr}%</strong>
                </span>
                <span>
                  Revenue: <strong className="text-slate-600 dark:text-slate-300">${ch.revenue.toLocaleString()}</strong>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChannelSummaryTable({ data }: { data: ChannelBreakdown[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-700">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Resumen por fuente</p>
        <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">Comparativo de rendimiento por canal</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80">
              <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Canal</th>
              <th className="px-4 py-3 text-right text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Spend</th>
              <th className="px-4 py-3 text-right text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Revenue</th>
              <th className="px-4 py-3 text-right text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">ROAS</th>
              <th className="px-5 py-3 text-right text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">CTR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700/60">
            {data.map((row) => (
              <tr key={row.channel} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: row.color }} />
                    <span className="font-medium text-slate-700 dark:text-slate-200">{row.channel}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-right font-medium text-slate-700 dark:text-slate-200">${row.spend.toLocaleString()}</td>
                <td className="px-4 py-3.5 text-right font-medium text-slate-700 dark:text-slate-200">${row.revenue.toLocaleString()}</td>
                <td className="px-4 py-3.5 text-right">
                  <span className={`font-semibold ${row.roas >= 3.5 ? "text-emerald-600 dark:text-emerald-400" : "text-slate-600 dark:text-slate-400"}`}>
                    {row.roas}x
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right font-medium text-slate-600 dark:text-slate-400">{row.ctr}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function InsightsPanel({ insights }: { insights: Insight[] }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="mb-4">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Insights del período</p>
        <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">Análisis automático basado en los datos procesados</p>
      </div>

      <div className="space-y-3">
        {insights.map((insight) => {
          const cfg = TYPE_CONFIG[insight.type];
          const Icon = cfg.icon;
          return (
            <div key={insight.id} className={`flex gap-3 rounded-lg border p-3.5 ${cfg.bg} ${cfg.border}`}>
              <div className={`mt-0.5 flex-shrink-0 ${cfg.iconColor}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${cfg.badge}`}>{insight.source}</span>
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${cfg.badge} opacity-70`}>{cfg.badgeLabel}</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">{insight.message}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PrintReportView({ report }: { report: GeneratedReport }) {
  return (
    <div className="min-h-screen rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="mb-8 border-b-2 border-indigo-600 px-10 pb-6 pt-10">
        <div className="flex items-start justify-between gap-6">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <div className="h-2 w-8 rounded-full bg-indigo-600" />
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">Main Report</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">{report.name}</h1>
            <p className="mt-1 text-slate-500">
              {report.dateRange.from} — {report.dateRange.to}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-slate-400">Fuentes de datos</p>
            <div className="mt-1 flex flex-wrap justify-end gap-1.5">
              {report.sources.map((s) => (
                <span key={s} className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  {s}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-400">Generado: {report.createdAt.toLocaleDateString("es-CL")}</p>
          </div>
        </div>
      </div>

      <div className="space-y-8 px-10 pb-16">
        <section>
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-400">KPIs del período</h2>
          <KPICards kpis={report.kpis} />
        </section>

        <section>
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-400">Análisis gráfico</h2>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <TrendChartPlaceholder data={report.trendData} />
            <ChannelBreakdownChart data={report.channelBreakdown} />
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-400">Resumen por canal</h2>
          <ChannelSummaryTable data={report.channelBreakdown} />
        </section>

        <section>
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-400">Insights automáticos</h2>
          <InsightsPanel insights={report.insights} />
        </section>
      </div>

      <div className="border-t border-slate-200 px-10 py-4">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-300">
          <span>Generado con Main Reports</span>
          <span>{report.name}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Main index preview ──────────────────────────────────────────────────────

export default function MainReportsIndexPreview() {
  const [files, setFiles] = useState<UploadedFile[]>(MOCK_FILES);
  const [selectedMetrics, setSelectedMetrics] = useState<SelectedMetric[]>([
    { ...METRICS_CATALOG.find((m) => m.key === "calc_total_roas")!, selectedAt: new Date() },
    { ...METRICS_CATALOG.find((m) => m.key === "calc_total_spend")!, selectedAt: new Date() },
    { ...METRICS_CATALOG.find((m) => m.key === "ga4_sessions")!, selectedAt: new Date() },
  ]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [view, setView] = useState<"builder" | "report" | "print">("builder");

  const handleFilesAdded = useCallback((newFiles: UploadedFile[]) => {
    setFiles((prev) => {
      const updated = prev.map((f) => {
        const found = newFiles.find((nf) => nf.id === f.id);
        return found ?? f;
      });
      const toAdd = newFiles.filter((f) => !prev.find((p) => p.id === f.id));
      return [...updated, ...toAdd];
    });
  }, []);

  const handleRemoveFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleSelectMetric = useCallback((metric: Metric) => {
    setSelectedMetrics((prev) => {
      if (prev.find((m) => m.key === metric.key)) return prev;
      return [...prev, { ...metric, selectedAt: new Date() }];
    });
  }, []);

  const handleRemoveMetric = useCallback((key: string) => {
    setSelectedMetrics((prev) => prev.filter((m) => m.key !== key));
  }, []);

  const selectedKeys = useMemo(() => selectedMetrics.map((m) => m.key), [selectedMetrics]);
  const processedFiles = useMemo(() => files.filter((f) => f.status === "processed"), [files]);
  const detectedSources = useMemo(
    () => [...new Set(processedFiles.map((f) => f.platform).filter((p) => p !== "Unknown"))],
    [processedFiles]
  );

  const report = useMemo<GeneratedReport>(() => {
    return {
      ...BASE_REPORT,
      metrics: selectedMetrics,
      sources: detectedSources.length > 0 ? detectedSources.map((s) => (s === "Meta" ? "Meta Ads" : s === "Google" ? "Google Ads" : s === "TikTok" ? "TikTok Ads" : s)) : BASE_REPORT.sources,
    };
  }, [selectedMetrics, detectedSources]);

  const handleGenerate = () => {
    if (processedFiles.length === 0 || selectedMetrics.length === 0) return;
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      setView("report");
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      <div className="border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 shadow-sm shadow-indigo-200 dark:shadow-indigo-900">
              <FileBarChart2 className="h-5.5 w-5.5 text-white" size={22} />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Main Reports</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Vista de frontend tipo index para builder, dashboard y print</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setView("builder")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${view === "builder" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"}`}
            >
              <Layers className="h-4 w-4" /> Builder
            </button>
            <button
              onClick={() => setView("report")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${view === "report" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"}`}
            >
              <Eye className="h-4 w-4" /> Dashboard
            </button>
            <button
              onClick={() => setView("print")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${view === "print" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"}`}
            >
              <Printer className="h-4 w-4" /> Print
            </button>
          </div>
        </div>
      </div>

      {view === "builder" && (
        <div className="mx-auto max-w-7xl px-6 py-8">
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_380px]">
            <div className="space-y-6">
              <Section
                step={1}
                icon={Upload}
                title="Archivos de reporte"
                subtitle="Carga tus exports de Meta, Google, TikTok o GA4"
              >
                <div className="space-y-4">
                  <Uploader onFilesAdded={handleFilesAdded} />
                  <UploadedFilesList files={files} onRemove={handleRemoveFile} />
                </div>
              </Section>

              <Section
                step={2}
                icon={BarChart2}
                title="¿Qué métricas deseas generar?"
                subtitle="Selecciona los KPIs que aparecerán en el reporte"
              >
                <div className="space-y-4">
                  <MetricSelector selectedKeys={selectedKeys} onSelect={handleSelectMetric} />
                  <SelectedMetricsList metrics={selectedMetrics} onRemove={handleRemoveMetric} />
                </div>
              </Section>

              <ReportBuilderActions
                hasFiles={processedFiles.length > 0}
                hasMetrics={selectedMetrics.length > 0}
                onGenerate={handleGenerate}
                isLoading={isGenerating}
              />
            </div>

            <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
              <Section
                step={3}
                icon={Layers}
                title="Vista previa de configuración"
                subtitle="Resumen del reporte que se generará"
              >
                <ReportPreviewCard
                  reportName="Main Report — Noviembre 2024"
                  dateRange={{ from: "Nov 1, 2024", to: "Nov 30, 2024" }}
                  sources={detectedSources as string[]}
                  metricsCount={selectedMetrics.length}
                  filesCount={processedFiles.length}
                />
              </Section>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-sm font-semibold text-slate-800 dark:text-white">Qué estás viendo aquí</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  Esta vista concentra el flujo completo en un solo index para validar diseño, estados, carga de archivos, selección de métricas y transición al reporte.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {view === "report" && (
        <div className="mx-auto max-w-7xl space-y-8 px-6 py-8">
          <div className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <div className="h-2 w-8 rounded-full bg-indigo-600" />
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">Dashboard</span>
              </div>
              <h2 className="text-3xl font-black tracking-tight">{report.name}</h2>
              <p className="mt-1 text-slate-500 dark:text-slate-400">{report.dateRange.from} — {report.dateRange.to}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {report.sources.map((source) => (
                <span key={source} className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                  {source}
                </span>
              ))}
            </div>
          </div>

          <section>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-400">KPIs del período</h3>
            <KPICards kpis={report.kpis} />
          </section>

          <section>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-400">Análisis gráfico</h3>
            <div className="grid grid-cols-1 gap-6 2xl:grid-cols-2">
              <TrendChartPlaceholder data={report.trendData} />
              <ChannelBreakdownChart data={report.channelBreakdown} />
            </div>
          </section>

          <section>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-400">Resumen por canal</h3>
            <ChannelSummaryTable data={report.channelBreakdown} />
          </section>

          <section>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-400">Insights automáticos</h3>
            <InsightsPanel insights={report.insights} />
          </section>
        </div>
      )}

      {view === "print" && (
        <div className="mx-auto max-w-6xl px-6 py-8">
          <PrintReportView report={report} />
        </div>
      )}
    </div>
  );
}
