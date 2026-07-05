import Sidebar from "@/components/Sidebar";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Bell, Settings as SettingsIcon, Search } from "lucide-react";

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
            {/* Search Input Placeholder */}
            <div className="relative max-w-xs hidden md:block">
              <input
                type="text"
                placeholder="Cari bangsal atau pasien..."
                className="w-48 xl:w-64 pl-9 pr-4 py-2 border border-slate-200 bg-slate-50 text-slate-700 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition-all duration-200"
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            </div>

            {/* Notification */}
            <button className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-50 transition-colors duration-150 relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white"></span>
            </button>

            {/* Settings */}
            <button className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-50 transition-colors duration-150">
              <SettingsIcon className="h-5 w-5" />
            </button>

            {/* Divider */}
            <div className="h-6 w-px bg-slate-200 my-auto hidden sm:block"></div>

            {/* User Info / Avatar */}
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-md uppercase">
                {session.user?.name ? session.user.name.slice(0, 2) : "US"}
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-xs font-semibold text-slate-800 leading-tight uppercase">
                  {session.user?.name || "User"}
                </p>
                <p className="text-[10px] font-medium text-slate-400 capitalize">
                  {(session.user as any).role || "Staff"}
                </p>
              </div>
            </div>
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
