import { auth } from "@/auth";
import { db } from "@/lib/db";

// PUT /api/wards/[id] - Update a ward (admin only)
export const PUT = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  const role = (req.auth.user as any).role;
  if (role !== "admin") {
    return Response.json({ message: "Akses ditolak. Hanya admin yang dapat mengubah bangsal." }, { status: 403 });
  }

  try {
    const url = new URL(req.url);
    const id = url.pathname.split("/").pop();

    if (!id) {
      return Response.json({ message: "Missing ward ID" }, { status: 400 });
    }

    const body = await req.json();
    const { nama_bangsal, kelas, gedung, status_aktif } = body;

    const userId = (req.auth.user as any).id;

    // Verifikasi user masih ada di database (bisa berubah setelah seed ulang)
    const userExists = await db.user.findUnique({ where: { id: userId } });
    if (!userExists) {
      return Response.json({ message: "Session tidak valid, silakan login ulang" }, { status: 401 });
    }

    // Ambil data ward saat ini untuk fallback
    const existing = await db.ward.findUnique({ where: { id } });
    if (!existing) {
      return Response.json({ message: "Bangsal tidak ditemukan" }, { status: 404 });
    }

    const updatedWard = await db.ward.update({
      where: { id },
      data: {
        nama_bangsal: nama_bangsal || existing.nama_bangsal,
        kelas: kelas || existing.kelas,
        gedung: gedung || existing.gedung,
        status_aktif: typeof status_aktif === "boolean" ? status_aktif : existing.status_aktif,
        updatedById: userId,
      },
    });

    return Response.json(updatedWard);
  } catch (error: any) {
    if (error.code === "P2002") {
      return Response.json({ message: "Nama bangsal di gedung tersebut sudah terdaftar" }, { status: 400 });
    }
    return Response.json({ message: error.message || "Failed to update ward" }, { status: 500 });
  }
}) as any;

// DELETE /api/wards/[id] - Delete a ward (admin only)
export const DELETE = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  const role = (req.auth.user as any).role;
  if (role !== "admin") {
    return Response.json({ message: "Akses ditolak. Hanya admin yang dapat menghapus bangsal." }, { status: 403 });
  }

  try {
    const url = new URL(req.url);
    const id = url.pathname.split("/").pop();

    if (!id) {
      return Response.json({ message: "Missing ward ID" }, { status: 400 });
    }

    // Check if ward has active patients
    const activePatientCount = await db.patient.count({
      where: {
        id_bangsal: id,
        status: "Dirawat"
      }
    });

    if (activePatientCount > 0) {
      return Response.json({ message: "Tidak dapat menghapus bangsal yang memiliki pasien aktif dirawat" }, { status: 400 });
    }

    await db.ward.delete({
      where: { id },
    });

    return Response.json({ message: "Ward deleted successfully" });
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to delete ward" }, { status: 500 });
  }
}) as any;
