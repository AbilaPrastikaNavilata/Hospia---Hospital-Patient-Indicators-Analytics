import { auth } from "@/auth";
import { db } from "@/lib/db";

// PUT /api/wards/[id] - Update a ward
export const PUT = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    // Get parameter id from url path
    const url = new URL(req.url);
    const id = url.pathname.split("/").pop();

    if (!id) {
      return Response.json({ message: "Missing ward ID" }, { status: 400 });
    }

    const body = await req.json();
    const { nama_bangsal, jumlah_tempat_tidur, kelas, status_aktif } = body;

    const userId = (req.auth.user as any).id;

    const updatedWard = await db.ward.update({
      where: { id },
      data: {
        ...(nama_bangsal && { nama_bangsal }),
        ...(jumlah_tempat_tidur !== undefined && { jumlah_tempat_tidur: parseInt(jumlah_tempat_tidur) }),
        ...(kelas && { kelas }),
        ...(status_aktif !== undefined && { status_aktif }),
        updatedById: userId,
      },
    });

    return Response.json(updatedWard);
  } catch (error: any) {
    if (error.code === "P2002") {
      return Response.json({ message: "Nama bangsal sudah terdaftar" }, { status: 400 });
    }
    return Response.json({ message: error.message || "Failed to update ward" }, { status: 500 });
  }
}) as any;

// DELETE /api/wards/[id] - Delete a ward
export const DELETE = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const id = url.pathname.split("/").pop();

    if (!id) {
      return Response.json({ message: "Missing ward ID" }, { status: 400 });
    }

    // Check if ward has patients
    const patientCount = await db.patient.count({
      where: { id_bangsal: id }
    });

    if (patientCount > 0) {
      return Response.json({ message: "Tidak dapat menghapus bangsal yang memiliki riwayat pasien" }, { status: 400 });
    }

    await db.ward.delete({
      where: { id },
    });

    return Response.json({ message: "Ward deleted successfully" });
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to delete ward" }, { status: 500 });
  }
}) as any;
