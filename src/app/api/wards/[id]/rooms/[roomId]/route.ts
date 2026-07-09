import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/auth";

// PUT /api/wards/[id]/rooms/[roomId] — Update a room (admin only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; roomId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if ((session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Akses ditolak. Hanya admin yang dapat mengubah kamar." }, { status: 403 });
    }

    const { id, roomId } = await params;
    const body = await request.json();
    const { nama_kamar, kapasitas_bed, sub_rooms } = body;

    const room = await db.room.findUnique({
      where: { id: roomId },
      include: { sub_rooms: true },
    });
    if (!room || room.id_bangsal !== id) {
      return NextResponse.json({ error: "Kamar tidak ditemukan" }, { status: 404 });
    }

    // Kalau ada sub_rooms, hitung total dari sub — kalau tidak, pakai kapasitas_bed langsung
    const hasSubs = Array.isArray(sub_rooms) && sub_rooms.length > 0;
    const finalKapasitas = hasSubs
      ? sub_rooms.reduce((s: number, sr: any) => s + (parseInt(sr.kapasitas_bed) || 0), 0)
      : (kapasitas_bed !== undefined ? parseInt(kapasitas_bed) : room.kapasitas_bed);

    // Proteksi: jika mengurangi kapasitas, pastikan tidak ada pasien aktif melebihi kapasitas baru
    if (finalKapasitas < room.kapasitas_bed) {
      const activePatients = await db.patient.count({
        where: { id_kamar: roomId, status: "Dirawat" },
      });
      if (finalKapasitas < activePatients) {
        return NextResponse.json(
          { error: `Tidak bisa mengurangi kapasitas. Masih ada ${activePatients} pasien aktif di kamar ini.` },
          { status: 400 }
        );
      }
    }

    // Cek duplikat nama kamar jika berubah
    if (nama_kamar && nama_kamar !== room.nama_kamar) {
      const existing = await db.room.findUnique({
        where: { id_bangsal_nama_kamar: { id_bangsal: id, nama_kamar } },
      });
      if (existing) {
        return NextResponse.json(
          { error: `Kamar "${nama_kamar}" sudah ada di bangsal ini` },
          { status: 409 }
        );
      }
    }

    // Update room utama
    const updated = await db.room.update({
      where: { id: roomId },
      data: {
        ...(nama_kamar && { nama_kamar }),
        kapasitas_bed: finalKapasitas,
      },
    });

    // Update sub_rooms jika dikirim
    if (hasSubs) {
      const existingSubIds = room.sub_rooms.map((s) => s.id);
      const incomingSubIds = sub_rooms.filter((s: any) => s.id).map((s: any) => s.id);

      // Hapus sub yang dihapus user
      const toDelete = existingSubIds.filter((sid) => !incomingSubIds.includes(sid));
      if (toDelete.length > 0) {
        await db.subRoom.deleteMany({ where: { id: { in: toDelete } } });
      }

      // Update atau create sub yang ada
      for (const sub of sub_rooms) {
        if (sub.id) {
          // Update existing
          await db.subRoom.update({
            where: { id: sub.id },
            data: {
              nama_sub: sub.nama_sub,
              kapasitas_bed: parseInt(sub.kapasitas_bed) || 0,
            },
          });
        } else {
          // Create baru
          // Cek duplikat nama sub
          const existingSub = await db.subRoom.findUnique({
            where: { id_kamar_nama_sub: { id_kamar: roomId, nama_sub: sub.nama_sub } },
          });
          if (!existingSub) {
            await db.subRoom.create({
              data: {
                id_kamar: roomId,
                nama_sub: sub.nama_sub,
                kapasitas_bed: parseInt(sub.kapasitas_bed) || 0,
              },
            });
          }
        }
      }
    }

    // Update total TT bangsal
    const totalBeds = await db.room.aggregate({
      where: { id_bangsal: id },
      _sum: { kapasitas_bed: true },
    });
    await db.ward.update({
      where: { id },
      data: { jumlah_tempat_tidur: totalBeds._sum.kapasitas_bed || 0 },
    });

    // Return room dengan sub_rooms terbaru
    const result = await db.room.findUnique({
      where: { id: roomId },
      include: { sub_rooms: { orderBy: { nama_sub: "asc" } } },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error updating room:", error);
    return NextResponse.json({ error: "Gagal mengupdate kamar" }, { status: 500 });
  }
}

// DELETE /api/wards/[id]/rooms/[roomId] — Delete a room (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; roomId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if ((session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Akses ditolak. Hanya admin yang dapat menghapus kamar." }, { status: 403 });
    }

    const { id, roomId } = await params;

    const room = await db.room.findUnique({ where: { id: roomId } });
    if (!room || room.id_bangsal !== id) {
      return NextResponse.json({ error: "Kamar tidak ditemukan" }, { status: 404 });
    }

    // Cek pasien aktif
    const activePatients = await db.patient.count({
      where: { id_kamar: roomId, status: "Dirawat" },
    });
    if (activePatients > 0) {
      return NextResponse.json(
        { error: `Tidak bisa menghapus kamar. Masih ada ${activePatients} pasien aktif.` },
        { status: 400 }
      );
    }

    // Sub rooms dihapus otomatis via onDelete: Cascade di schema
    await db.room.delete({ where: { id: roomId } });

    // Update total TT bangsal
    const totalBeds = await db.room.aggregate({
      where: { id_bangsal: id },
      _sum: { kapasitas_bed: true },
    });
    await db.ward.update({
      where: { id },
      data: { jumlah_tempat_tidur: totalBeds._sum.kapasitas_bed || 0 },
    });

    return NextResponse.json({ message: "Kamar berhasil dihapus" });
  } catch (error) {
    console.error("Error deleting room:", error);
    return NextResponse.json({ error: "Gagal menghapus kamar" }, { status: 500 });
  }
}
