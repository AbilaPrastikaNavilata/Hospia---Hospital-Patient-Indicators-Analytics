import { auth } from "@/auth";
import { db } from "@/lib/db";
import { calculateIndicators } from "@/lib/indicators";

export const GET = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const monthStr = searchParams.get("month");
    const yearStr = searchParams.get("year");

    const today = new Date();
    const month = monthStr ? parseInt(monthStr) : today.getMonth() + 1;
    const year = yearStr ? parseInt(yearStr) : today.getFullYear();

    // 1. Calculate / Get indicators
    const report = await calculateIndicators(month, year);

    // 2. Fetch patients
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
    
    const patients = await db.patient.findMany({
      where: {
        tanggal_masuk: { lte: monthEnd },
        OR: [
          { tanggal_keluar: null },
          { tanggal_keluar: { gte: monthStart } }
        ]
      },
      include: {
        ward: { select: { nama_bangsal: true, kelas: true } }
      },
      orderBy: { tanggal_masuk: "desc" }
    });

    return Response.json({
      report,
      patients,
      generatedAt: new Date().toISOString(),
      generatedBy: req.auth.user.name
    });
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to compile PDF data" }, { status: 500 });
  }
}) as any;
