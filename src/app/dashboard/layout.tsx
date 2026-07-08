import Sidebar from "@/components/Sidebar";
import HeaderSearch from "@/components/HeaderSearch";
import HeaderActions from "@/components/HeaderActions";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col pl-0 lg:pl-64">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-100 px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 pl-12 lg:pl-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight hidden sm:block">
              Sistem Manajemen Ruangan RS
            </h2>
            <h2 className="text-base font-bold text-slate-800 tracking-tight sm:hidden block">
              Hospia
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Interactive Header Search Bar */}
            <HeaderSearch />

            {/* Header Actions (Notification, Settings/Logout, User Avatar) */}
            <HeaderActions session={session} />
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
