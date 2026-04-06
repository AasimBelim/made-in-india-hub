import { useState } from "react";
import Sidebar from "../components/sidebar/Sidebar";
import Header from "../components/header/Header";

type DashboardLayoutProps = {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
};

const DashboardLayout = ({ children, title, subtitle }: DashboardLayoutProps) => {
  const [collapsed, setCollapsed] = useState(true);

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar expanded={!collapsed} setCollapsed={setCollapsed} />

      {/* Mobile overlay */}
      {!collapsed && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setCollapsed(true)}
        />
      )}

      {/* Main content — on desktop offset by sidebar width (w-16 = 4rem) */}
      <div className="flex flex-1 flex-col min-w-0 lg:ml-14">

        {/* Sticky top bar */}
        <div className="bg-white border-b border-gray-200 sticky top-0 z-20">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">

            {/* Left: hamburger + title */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {/* Hamburger — mobile only */}
              <button
                onClick={() => setCollapsed(!collapsed)}
                className="lg:hidden p-2 -ml-1 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                aria-label="Toggle menu"
              >
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {collapsed ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  )}
                </svg>
              </button>

              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-gray-900 leading-tight truncate">{title}</h1>
                {subtitle && (
                  <p className="text-xs text-gray-400 mt-0.5 truncate hidden xs:block sm:block">{subtitle}</p>
                )}
              </div>
            </div>

            {/* Right: header actions */}
            <div className="flex-shrink-0">
              <Header />
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1 p-3 sm:p-6">
          {children}
        </main>

      </div>
    </div>
  );
};

export default DashboardLayout;