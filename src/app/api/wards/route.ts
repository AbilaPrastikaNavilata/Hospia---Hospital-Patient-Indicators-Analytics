import { auth } from "@/auth";
import { db } from "@/lib/db";

// GET /api/wards - List all wards
export const GET = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const wards = await db.ward.findMany({
      include: {
        createdBy: { select: { username: true } },
        updatedBy: { select: { username: true } },
        _count: {
          select: {
            patients: {
              where: { status: "Dirawat" }
            }
          }
        }
      }
    });

    const getFloorNum = (name: string) => {
      const match = name.match(/Lt\s*(\d+)/i);
      return match ? parseInt(match[1], 10) : 999;
    };

    wards.sort((a, b) => {
      const floorA = getFloorNum(a.nama_bangsal);
      const floorB = getFloorNum(b.nama_bangsal);
      if (floorA !== floorB) return floorA - floorB;
      return a.nama_bangsal.localeCompare(b.nama_bangsal);
    });

    return Response.json(wards);
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to fetch wards" }, { status: 500 });
  }
}) as any;

// POST /api/wards - Create a new ward (admin only)
export const POST = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  const role = (req.auth.user as any).role;
  if (role !== "admin") {
    return Response.json({ message: "Akses ditolak. Hanya admin yang dapat menambah bangsal." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const { nama_bangsal, kelas, gedung, status_aktif } = body;

    if (!nama_bangsal || !kelas) {
      return Response.json({ message: "Nama bangsal dan kelas harus diisi" }, { status: 400 });
    }

    const userId = (req.auth.user as any).id;

    const newWard = await db.ward.create({
      data: {
        nama_bangsal,
        jumlah_tempat_tidur: 0, // akan di-update otomatis saat kamar ditambah
        kelas,
        gedung: gedung || "Gedung 1",
        status_aktif: status_aktif !== undefined ? status_aktif : true,
        createdById: userId,
        updatedById: userId,
      },
    });

    return Response.json(newWard, { status: 201 });
  } catch (error: any) {
    if (error.code === "P2002") {
      return Response.json({ message: "Nama bangsal di gedung tersebut sudah terdaftar" }, { status: 400 });
    }
    return Response.json({ message: error.message || "Failed to create ward" }, { status: 500 });
  }
}) as any;
