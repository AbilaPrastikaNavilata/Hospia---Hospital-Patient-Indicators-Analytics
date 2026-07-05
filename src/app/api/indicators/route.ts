import { auth } from "@/auth";
import { calculateIndicators } from "@/lib/indicators";
import { db } from "@/lib/db";
import { startOfDay, subDays } from "date-fns";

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
      // Check if indicators already exist in the DB
      const indicators = await db.indicator.findMany({
        where: { bulan: month, tahun: year },
        include: { ward: { select: { nama_bangsal: true, jumlah_tempat_tidur: true } } }
      });

      // If nothing exists, or if it's the current month (needs active updates), calculate fresh
      const isCurrentMonth = month === (today.getMonth() + 1) && year === today.getFullYear();

      if (indicators.length === 0 || isCurrentMonth) {
        report = await calculateIndicators(month, year);
      } else {
        // Compile report from existing database indicators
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

    // Now calculate 7-day occupancy trend for Recharts
    const trend = [];
    const allWards = await db.ward.findMany({ where: { status_aktif: true } });
    const totalBeds = allWards.reduce((acc, w) => acc + w.jumlah_tempat_tidur, 0);

    const allPatients = await db.patient.findMany({
      where: {
        tanggal_masuk: { lte: today },
      }
    });

    for (let i = 6; i >= 0; i--) {
      const d = startOfDay(subDays(today, i));
      const activeOnDay = allPatients.filter(p => {
        const masuk = startOfDay(new Date(p.tanggal_masuk));
        const keluar = p.tanggal_keluar ? startOfDay(new Date(p.tanggal_keluar)) : null;
        return masuk <= d && (keluar === null || keluar >= d);
      }).length;

      const formattedDate = d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
      
      trend.push({
        date: formattedDate,
        "Bed Terisi": activeOnDay,
        "Kapasitas Bed": totalBeds,
        "BOR": totalBeds > 0 ? (activeOnDay / totalBeds) * 100 : 0
      });
    }

    report.trend = trend;

    return Response.json(report);
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to retrieve indicators" }, { status: 500 });
  }
}) as any;
