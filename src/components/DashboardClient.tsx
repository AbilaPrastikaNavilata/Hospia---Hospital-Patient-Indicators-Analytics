"use client";

import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  Clock,
  ArrowDown,
  Bed,
  Calendar,
  Download,
  Building2,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  RefreshCw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown as ArrowDownIcon
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from "recharts";
import Link from "next/link";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface WardReport {
  wardId: string;
  nama_bangsal: string;
  tt: number;
  hp: number;
  pk: number;
  BOR: number;
  ALOS: number;
  TOI: number;
  BTO: number;
  LOS: number;
}

interface IndicatorReport {
  month: number;
  year: number;
  daysInMonth: number;
  wards: WardReport[];
  totalRS: {
    tt: number;
    hp: number;
    pk: number;
    BOR: number;
    ALOS: number;
    TOI: number;
    BTO: number;
    LOS: number;
  };
  trend: Array<{
    date: string;
    "Bed Terisi": number;
    "Kapasitas Bed": number;
    "BOR": number;
  }>;
}

interface ActiveWardInfo {
  id: string;
  nama_bangsal: string;
  jumlah_tempat_tidur: number;
  kelas: string;
  gedung: string;
  status_aktif: boolean;
  _count: {
    patients: number;
  };
}

export default function DashboardClient() {
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [data, setData] = useState<IndicatorReport | null>(null);
  const [activeWards, setActiveWards] = useState<ActiveWardInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);
  const [wardSort, setWardSort] = useState<"desc" | "asc">("desc");
  const [wardGedungFilter, setWardGedungFilter] = useState<string>("Semua");
  const [trendPeriod, setTrendPeriod] = useState<"week" | "month" | "year">("week");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchActiveWards();
  }, []);

  useEffect(() => {
    fetchReport();
  }, [month, year, trendPeriod]); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchActiveWards() {
    try {
      const res = await fetch("/api/wards");
      if (res.ok) {
        const wardsData = await res.json();
        setActiveWards(wardsData);
      }
    } catch (err) {
      console.error("Failed to load active wards", err);
    }
  }

  async function fetchReport(recalculate = false) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/indicators?month=${month}&year=${year}&trendPeriod=${trendPeriod}${recalculate ? "&recalculate=true" : ""}`);
      if (!res.ok) {
        throw new Error("Gagal memuat data indikator");
      }
      const reportData = await res.json();
      setData(reportData);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan saat memuat data");
    } finally {
      setLoading(false);
    }
  }

  const handleRecalculate = () => {
    fetchReport(true);
  };

  const handleExportExcel = () => {
    const a = document.createElement("a");
    a.href = `/api/export/excel?month=${month}&year=${year}`;
    a.download = `Hospia_Report_${month}_${year}.xlsx`;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleExportPDF = async () => {
    if (!data) return;
    setExporting(true);
    try {
      const res = await fetch(`/api/export/pdf?month=${month}&year=${year}`);
      if (!res.ok) throw new Error("Gagal mengambil data untuk PDF");
      const pdfData = await res.json();

      const doc = new jsPDF() as any;
      
      // Header branding
      doc.setFillColor(16, 185, 129); // emerald-500
      doc.rect(0, 0, 210, 40, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text("HOSPIA", 14, 18);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("Hospital Patient Indicators & Analytics Dashboard", 14, 25);
      doc.text(`Periode Laporan: ${month}/${year}`, 14, 32);
      
      // Document metadata
      doc.setTextColor(100, 116, 139); // slate-500
      doc.setFontSize(8);
      doc.text(`Tanggal Cetak: ${new Date(pdfData.generatedAt).toLocaleString("id-ID")} WIB`, 140, 18);
      doc.text(`Petugas: ${pdfData.generatedBy}`, 140, 23);

      // Section 1: Summary Cards
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42); // slate-900
      doc.text("Ringkasan Indikator Rumah Sakit", 14, 50);

      const summaryHeaders = [["Indikator", "Nilai", "Keterangan"]];
      const summaryRows = [
        ["Bed Occupancy Rate (BOR)", `${data.totalRS.BOR.toFixed(1)}%`, "Kerapatan hunian tempat tidur"],
        ["Average Length of Stay (ALOS)", `${data.totalRS.ALOS.toFixed(1)} Hari`, "Rata-rata lama dirawat (pasien keluar)"],
        ["Turn Over Interval (TOI)", `${data.totalRS.TOI.toFixed(1)} Hari`, "Tenggang perputaran tempat tidur kosong"],
        ["Bed Turn Over (BTO)", `${data.totalRS.BTO.toFixed(1)} Kali`, "Perputaran tempat tidur per periode"],
        ["Average Length of Stay (LOS)", `${data.totalRS.LOS.toFixed(1)} Hari`, "Rata-rata hari perawatan semua pasien"],
      ];

      autoTable(doc, {
        startY: 55,
        head: summaryHeaders,
        body: summaryRows,
        theme: "striped",
        headStyles: { fillColor: [5, 150, 105] }, // emerald-600
        styles: { fontSize: 9 }
      });

      // Section 2: Wards Detail Table
      const finalY = doc.lastAutoTable.finalY || 100;
      doc.text("Rincian Per Bangsal", 14, finalY + 15);

      const wardHeaders = [["Nama Bangsal", "Kapasitas TT", "BOR (%)", "ALOS (Hari)", "TOI (Hari)", "BTO (Kali)", "LOS (Hari)"]];
      const wardRows = data.wards.map(w => [
        w.nama_bangsal,
        w.tt,
        `${w.BOR.toFixed(1)}%`,
        `${w.ALOS.toFixed(1)} Hari`,
        `${w.TOI.toFixed(1)} Hari`,
        `${w.BTO.toFixed(1)} Kali`,
        `${w.LOS.toFixed(1)} Hari`
      ]);

      autoTable(doc, {
        startY: finalY + 20,
        head: wardHeaders,
        body: wardRows,
        theme: "striped",
        headStyles: { fillColor: [5, 150, 105] },
        styles: { fontSize: 9 }
      });

      doc.save(`Hospia_Report_${month}_${year}.pdf`);
    } catch (err) {
      console.error(err);
      alert("Gagal mengunduh PDF");
    } finally {
      setExporting(false);
    }
  };

  const getTOIBadge = (toi: number) => {
    if (toi >= 1 && toi <= 3) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
          Optimal
        </span>
      );
    } else if (toi < 1) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
          Terlalu Cepat
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800 border border-rose-200">
          Tinggi
        </span>
      );
    }
  };

  const getBORProgressColor = (bor: number) => {
    if (bor >= 60 && bor <= 85) return "bg-emerald-500";
    if (bor < 60) return "bg-amber-500";
    return "bg-rose-500";
  };

  const getBORTextColor = (bor: number) => {
    if (bor >= 60 && bor <= 85) return "text-emerald-600";
    if (bor < 60) return "text-amber-600";
    return "text-rose-600";
  };

  const months = [
    { value: 1, label: "Januari" },
    { value: 2, label: "Februari" },
    { value: 3, label: "Maret" },
    { value: 4, label: "April" },
    { value: 5, label: "Mei" },
    { value: 6, label: "Juni" },
    { value: 7, label: "Juli" },
    { value: 8, label: "Agustus" },
    { value: 9, label: "September" },
    { value: 10, label: "Oktober" },
    { value: 11, label: "November" },
    { value: 12, label: "Desember" }
  ];

  const years = Array.from({ length: 5 }, (_, i) => today.getFullYear() - 2 + i);

  const formattedUpdateDate = today.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  return (
    <div className="space-y-6">
      {/* Header and Period Filter */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Ringkasan Operasional
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Data diperbarui hari ini, {formattedUpdateDate} pukul 08:30 WIB
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Month Selector */}
          <div className="relative">
            <select
              value={month}
              onChange={(e) => setMonth(parseInt(e.target.value))}
              className="appearance-none pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white cursor-pointer transition-colors duration-150"
            >
              {months.map(m => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
            <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
          </div>

          {/* Year Selector */}
          <select
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value))}
            className="pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white cursor-pointer transition-colors duration-150"
          >
            {years.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          {/* Refresh Action */}
          <button
            onClick={handleRecalculate}
            disabled={loading}
            className="p-2 text-slate-500 hover:text-emerald-600 rounded-xl hover:bg-slate-50 border border-slate-200 bg-white transition-all active:scale-95 disabled:opacity-50"
            title="Hitung Ulang Indikator"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-emerald-600" : ""}`} />
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-2xl text-xs font-medium">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Metric Grid Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* BOR Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-36">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                BOR (Bed Occupancy Ratio)
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-800 mt-2">
                {loading ? "..." : `${data?.totalRS?.BOR?.toFixed(1) || 0}%`}
              </h3>
            </div>
            <div className="bg-emerald-50 p-2 rounded-lg text-emerald-600">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${getBORProgressColor(data?.totalRS?.BOR || 0)}`}
                style={{ width: `${Math.min(100, data?.totalRS?.BOR || 0)}%` }}
              ></div>
            </div>
            <p className="text-[10px] font-medium text-slate-400 mt-2">
              Kepadatan Hunian (Target: 60-85%)
            </p>
          </div>
        </div>

        {/* ALOS Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-36">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                ALOS (Avg Length of Stay)
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-800 mt-2">
                {loading ? "..." : `${data?.totalRS?.ALOS?.toFixed(1) || 0} Hari`}
              </h3>
            </div>
            <div className="bg-blue-50 p-2 rounded-lg text-blue-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
              <ArrowDown className="h-3 w-3" />
              <span>0.3 hari dari bulan lalu</span>
            </span>
          </div>
        </div>

        {/* TOI Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-36">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                TOI (Turn Over Interval)
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-800 mt-2">
                {loading ? "..." : `${data?.totalRS?.TOI?.toFixed(1) || 0} Hari`}
              </h3>
            </div>
            <div className="bg-purple-50 p-2 rounded-lg text-purple-600">
              <Bed className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            {loading ? <span className="text-[10px] text-slate-400">Loading...</span> : getTOIBadge(data?.totalRS?.TOI || 0)}
          </div>
        </div>

        {/* BTO Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-36">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                BTO (Bed Turn Over)
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-800 mt-2">
                {loading ? "..." : `${data?.totalRS?.BTO?.toFixed(1) || 0} Kali`}
              </h3>
            </div>
            <div className="bg-amber-50 p-2 rounded-lg text-amber-600">
              <RefreshCw className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-semibold text-slate-400">
              Target: 5.0 kali/bulan
            </p>
          </div>
        </div>
      </div>

      {/* Main Charts & Ward breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Chart */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
              Tren Hunian{" "}
              <span className="text-emerald-600">
                {trendPeriod === "week" ? "7 Hari Terakhir" : trendPeriod === "month" ? "12 Bulan Terakhir" : "5 Tahun Terakhir"}
              </span>
            </h2>
            <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200/60">
              {([
                { val: "week",  label: "Minggu" },
                { val: "month", label: "Bulan"  },
                { val: "year",  label: "Tahun"  },
              ] as const).map(opt => (
                <button
                  key={opt.val}
                  onClick={() => setTrendPeriod(opt.val)}
                  className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    trendPeriod === opt.val
                      ? "bg-white shadow-sm border border-slate-200/40 text-emerald-700"
                      : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            {mounted && data?.trend ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(255, 255, 255, 0.95)",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.05)",
                      fontSize: "11px"
                    }}
                    cursor={{ fill: "#f8fafc" }}
                  />
                  <Bar dataKey="Bed Terisi" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={30}>
                    {data.trend.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry["BOR"] > 85 ? "#ef4444" : "#059669"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                Sedang memuat grafik...
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Wards occupancy list */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
              Hunian Per Bangsal
            </h2>
            <button
              onClick={() => setWardSort(s => s === "desc" ? "asc" : "desc")}
              title={wardSort === "desc" ? "Urutkan: Kosong di atas" : "Urutkan: Terbanyak di atas"}
              className="p-1.5 rounded-lg hover:bg-slate-100 transition text-slate-400 hover:text-emerald-600"
            >
              {wardSort === "desc"
                ? <ArrowDownIcon className="h-4 w-4" />
                : <ArrowUp className="h-4 w-4" />
              }
            </button>
          </div>

          {/* Filter Gedung */}
          {(() => {
            const gedungList = ["Semua", ...Array.from(new Set(activeWards.map(w => w.gedung || "Lainnya"))).sort()];
            return (
              <div className="flex gap-1.5 mb-4">
                {gedungList.map(g => (
                  <button
                    key={g}
                    onClick={() => setWardGedungFilter(g)}
                    className={`px-3 py-1 text-[10px] font-bold rounded-lg transition cursor-pointer ${
                      wardGedungFilter === g
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            );
          })()}

          <div className="flex-1 space-y-4 overflow-y-auto max-h-[300px] pr-1">
            {activeWards.length === 0 && (
              <div className="text-center text-slate-400 text-xs py-8">
                Belum ada data bangsal aktif
              </div>
            )}
            {(() => {
              const filtered = wardGedungFilter === "Semua"
                ? activeWards
                : activeWards.filter(w => (w.gedung || "Lainnya") === wardGedungFilter);

              const sorted = [...filtered].sort((a, b) => {
                const rateA = a.jumlah_tempat_tidur > 0 ? a._count.patients / a.jumlah_tempat_tidur : 0;
                const rateB = b.jumlah_tempat_tidur > 0 ? b._count.patients / b.jumlah_tempat_tidur : 0;
                return wardSort === "desc" ? rateB - rateA : rateA - rateB;
              });

              if (sorted.length === 0) return (
                <div className="text-center text-slate-400 text-xs py-8">
                  Tidak ada bangsal di {wardGedungFilter}
                </div>
              );

              return sorted.map((ward) => {
                const activeCount = ward._count.patients;
                const totalBeds = ward.jumlah_tempat_tidur;
                const occupancyRate = totalBeds > 0 ? (activeCount / totalBeds) * 100 : 0;
                const availableBeds = totalBeds - activeCount;

                return (
                  <div key={ward.id} className="group space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <Link
                        href={`/dashboard/wards/${ward.id}`}
                        className="font-bold text-slate-700 group-hover:text-emerald-600 transition-colors truncate max-w-[70%]"
                      >
                        {ward.nama_bangsal}
                      </Link>
                      <span className={`font-semibold shrink-0 ${getBORTextColor(occupancyRate)}`}>
                        {occupancyRate.toFixed(0)}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${getBORProgressColor(occupancyRate)}`}
                        style={{ width: `${Math.min(100, occupancyRate)}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-[10px] text-slate-400 font-medium">
                      <span>{activeCount}/{totalBeds} Bed Terisi</span>
                      <span>{availableBeds} Tersedia</span>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      </div>

      {/* Export Section Buttons */}
      <div className="flex justify-end gap-3 mt-4">
        <button
          onClick={handleExportPDF}
          disabled={loading || exporting}
          className="flex items-center gap-2 py-2.5 px-4 bg-white border border-slate-200 hover:border-emerald-100 hover:bg-emerald-50/20 text-slate-700 hover:text-emerald-700 text-xs font-semibold rounded-xl shadow-sm transition-all duration-200 active:scale-95 disabled:opacity-50"
        >
          <FileText className="h-4 w-4" />
          <span>{exporting ? "Sedang Mengekspor..." : "Download Laporan PDF"}</span>
        </button>

        <button
          onClick={handleExportExcel}
          disabled={loading}
          className="flex items-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-emerald-600/10 transition-all duration-200 active:scale-95 disabled:opacity-50"
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Download Laporan Excel</span>
        </button>
      </div>
    </div>
  );
}
