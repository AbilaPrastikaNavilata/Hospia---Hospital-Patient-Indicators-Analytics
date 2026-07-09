import { auth } from "@/auth";
import { calculateIndicators } from "@/lib/indicators";
import { db } from "@/lib/db";
import { startOfDay, subDays, subMonths, subYears, format } from "date-fns";
import { id } from "date-fns/locale";

// GET /api/indicators - Fetch or calculate indicators for a given month & year
export const GET = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const monthStr = searchParams.get("month");
    const yearStr = searchParams.get("year");
    const forceRecalculate = searchParams.get("recalculate") === "true";
    const trendPeriod = searchParams.get("trendPeriod") || "week"; // week | month | year

    const today = new Date();
    const month = monthStr ? parseInt(monthStr) : today.getMonth() + 1;
    const year = yearStr ? parseInt(yearStr) : today.getFullYear();

    if (isNaN(month) || isNaN(year) || month < 1 || month > 12) {
      return Response.json({ message: "Invalid month or year" }, { status: 400 });
    }

    let report: any;

    if (forceRecalculate) {
      report = await calculateIndicators(month, year);
    } else {
      const indicators = await db.indicator.findMany({
        where: { bulan: month, tahun: year },
        include: { ward: { select: { nama_bangsal: true, jumlah_tempat_tidur: true } } }
      });

      const isCurrentMonth = month === (today.getMonth() + 1) && year === today.getFullYear();

      if (indicators.length === 0 || isCurrentMonth) {
        report = await calculateIndicators(month, year);
      } else {
        const wardsReport = indicators
          .filter(ind => ind.id_bangsal !== null)
          .map(ind => ({
            wardId: ind.id_bangsal,
            nama_bangsal: ind.ward?.nama_bangsal || "",
            tt: ind.ward?.jumlah_tempat_tidur || 0,
            BOR: ind.BOR,
            ALOS: ind.ALOS,
            TOI: ind.TOI,
            BTO: ind.BTO,
            LOS: ind.LOS,
          }));

        const totalRSInd = indicators.find(ind => ind.id_bangsal === null);

        report = {
          month,
          year,
          wards: wardsReport,
          totalRS: totalRSInd ? {
            BOR: totalRSInd.BOR,
            ALOS: totalRSInd.ALOS,
            TOI: totalRSInd.TOI,
            BTO: totalRSInd.BTO,
            LOS: totalRSInd.LOS,
          } : null
        };

        if (!totalRSInd) {
          report = await calculateIndicators(month, year);
        }
      }
    }

    // Kalkulasi trend berdasarkan trendPeriod
    const trend = [];
    const allWards = await db.ward.findMany({ where: { status_aktif: true } });
    const totalBeds = allWards.reduce((acc, w) => acc + w.jumlah_tempat_tidur, 0);

    const allPatients = await db.patient.findMany({
      where: { tanggal_masuk: { lte: today } }
    });

    if (trendPeriod === "week") {
      // 7 hari terakhir
      for (let i = 6; i >= 0; i--) {
        const d = startOfDay(subDays(today, i));
        const activeOnDay = allPatients.filter(p => {
          const masuk = startOfDay(new Date(p.tanggal_masuk));
          const keluar = p.tanggal_keluar ? startOfDay(new Date(p.tanggal_keluar)) : null;
          return masuk <= d && (keluar === null || keluar >= d);
        }).length;
        trend.push({
          date: format(d, "dd MMM", { locale: id }),
          "Bed Terisi": activeOnDay,
          "Kapasitas Bed": totalBeds,
          "BOR": totalBeds > 0 ? parseFloat(((activeOnDay / totalBeds) * 100).toFixed(1)) : 0
        });
      }
    } else if (trendPeriod === "month") {
      // 12 bulan terakhir — rata-rata per bulan
      for (let i = 11; i >= 0; i--) {
        const targetDate = subMonths(today, i);
        const m = targetDate.getMonth() + 1;
        const y = targetDate.getFullYear();
        const startOfMonth = new Date(y, m - 1, 1);
        const endOfMonth = new Date(y, m, 0, 23, 59, 59);

        const activeInMonth = allPatients.filter(p => {
          const masuk = new Date(p.tanggal_masuk);
          const keluar = p.tanggal_keluar ? new Date(p.tanggal_keluar) : null;
          return masuk <= endOfMonth && (keluar === null || keluar >= startOfMonth);
        }).length;

        trend.push({
          date: format(targetDate, "MMM yy", { locale: id }),
          "Bed Terisi": activeInMonth,
          "Kapasitas Bed": totalBeds,
          "BOR": totalBeds > 0 ? parseFloat(((activeInMonth / totalBeds) * 100).toFixed(1)) : 0
        });
      }
    } else if (trendPeriod === "year") {
      // 5 tahun terakhir — rata-rata per tahun
      for (let i = 4; i >= 0; i--) {
        const targetDate = subYears(today, i);
        const y = targetDate.getFullYear();
        const startOfYear = new Date(y, 0, 1);
        const endOfYear = new Date(y, 11, 31, 23, 59, 59);

        const activeInYear = allPatients.filter(p => {
          const masuk = new Date(p.tanggal_masuk);
          const keluar = p.tanggal_keluar ? new Date(p.tanggal_keluar) : null;
          return masuk <= endOfYear && (keluar === null || keluar >= startOfYear);
        }).length;

        trend.push({
          date: String(y),
          "Bed Terisi": activeInYear,
          "Kapasitas Bed": totalBeds,
          "BOR": totalBeds > 0 ? parseFloat(((activeInYear / totalBeds) * 100).toFixed(1)) : 0
        });
      }
    }

    report.trend = trend;
    return Response.json(report);
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to retrieve indicators" }, { status: 500 });
  }
}) as any;
