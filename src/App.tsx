import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header, ActiveViewMode } from './components/Header';
import { StatsOverview } from './components/StatsOverview';
import { CompanyFilterBar } from './components/CompanyFilterBar';
import { FilterControls } from './components/FilterControls';
import { PositionTable } from './components/PositionTable';
import { RecruitmentRequestModal } from './components/RecruitmentRequestModal';
import { PositionDetailModal } from './components/PositionDetailModal';
import { PositionFormModal } from './components/PositionFormModal';
import { ManualRecruitmentRequestModal } from './components/ManualRecruitmentRequestModal';
import { ExportReportModal } from './components/ExportReportModal';
import { ExcelImportModal } from './components/ExcelImportModal';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { AnalyticalReportPage } from './components/AnalyticalReportPage';
import { BpmnWorkflowPage } from './components/BpmnWorkflowPage';
import { SystemHelpPage } from './components/SystemHelpPage';
import { CareerPathPage } from './components/CareerPathPage';
import { OilFacilitiesMapPage } from './components/OilFacilitiesMapPage';
import { WorkforceBalancePage } from './components/WorkforceBalancePage';
import { PositionsAiAssistantDrawer } from './components/PositionsAiAssistantDrawer';
import { SidebarMenu } from './components/SidebarMenu';
import { getUserApprovalLevel } from './utils/approvalWorkflow';
import { Users } from 'lucide-react';
import hrWorkforceShowcase from './assets/images/oil_ministry_hr_seamless_bg_1796828767069.jpg';

const MainLayout: React.FC = () => {
  const {
    currentUser,
    resetAllData,
    setIsExportModalOpen,
    setIsImportModalOpen,
    setIsAiAssistantOpen
  } = useApp();
  const [activeView, setActiveView] = useState<ActiveViewMode>('home');
  const [heroImgError, setHeroImgError] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isDeputy =
    currentUser.role === 'admin' || getUserApprovalLevel(currentUser) === 'deputy';

  useEffect(() => {
    if (!isDeputy) {
      if (
        activeView === 'bpmn' ||
        activeView === 'career' ||
        activeView === 'workforce_balance'
      ) {
        setActiveView('home');
      }
      setIsExportModalOpen(false);
      setIsImportModalOpen(false);
      setIsAiAssistantOpen(false);
    }
  }, [isDeputy, activeView, setIsExportModalOpen, setIsImportModalOpen, setIsAiAssistantOpen]);

  return (
    <div className="relative min-h-screen bg-slate-100/70 text-slate-900 flex flex-col font-['Vazirmatn_FD','Vazirmatn',system-ui,sans-serif]">
      {/* Header */}
      <Header
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      {/* Workspace Shell: Right-Side Menu + Main Content */}
      <div
        className={
          activeView === 'home'
            ? 'w-full flex flex-col lg:flex-row items-stretch flex-1'
            : 'max-w-[1536px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row items-stretch gap-5 flex-1'
        }
      >
        {/* Right-Side Menu */}
        <SidebarMenu
          activeView={activeView}
          onSelectView={setActiveView}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          isFullBleed={activeView === 'home'}
        />

        {/* Main Body */}
        <main className="flex-1 min-w-0 space-y-5 flex flex-col">
          {activeView === 'home' ? (
            <section className="flex-1 flex">
              <div className="w-full min-h-[calc(100vh-76px)] flex-1 flex flex-col justify-end">
                {!heroImgError ? (
                  <img
                    src={hrWorkforceShowcase}
                    alt="صنعت نفت، برنامه‌ریزی نیروی انسانی، داشبورد مدیریتی، تراز کمی و کیفی و ساختاری، کارراهه شغلی، مسیر شغلی و گزارش تحلیلی"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="absolute inset-0 w-full h-full object-cover object-center z-0 pointer-events-none"
                  />
                ) : (
                  <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-slate-100 gap-3 p-8 z-0">
                    <Users className="w-14 h-14 text-emerald-400" />
                    <span className="text-lg font-bold">برنامه‌ریزی نیروی انسانی صنعت نفت</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-slate-950/20 pointer-events-none z-0" />
                <div className="relative z-10 p-6 sm:p-10 text-white">
                  <div className="space-y-2 max-w-2xl">
                    <div className="text-xs font-medium text-emerald-300">
                      وزارت نفت جمهوری اسلامی ایران · معاونت توسعه مدیریت و سرمایه انسانی
                    </div>
                    <h2 className="text-xl sm:text-3xl font-extrabold leading-tight text-balance">
                      معاونت طرح و برنامه ریزی نیروی انسانی
                    </h2>
                  </div>
                </div>
              </div>
            </section>
          ) : isDeputy && activeView === 'bpmn' ? (
            <BpmnWorkflowPage onClose={() => setActiveView('home')} />
          ) : isDeputy && activeView === 'career' ? (
            <CareerPathPage onClose={() => setActiveView('home')} />
          ) : activeView === 'analytics' ? (
            <AnalyticsDashboard onClose={() => setActiveView('home')} />
          ) : activeView === 'analytical_report' ? (
            <AnalyticalReportPage onClose={() => setActiveView('home')} />
          ) : isDeputy && activeView === 'workforce_balance' ? (
            <WorkforceBalancePage onClose={() => setActiveView('home')} />
          ) : activeView === 'facilities_map' ? (
            <OilFacilitiesMapPage onClose={() => setActiveView('home')} />
          ) : activeView === 'help' ? (
            <SystemHelpPage onClose={() => setActiveView('home')} />
          ) : (
            <>
              {/* Top Metrics Cards */}
              <StatsOverview />

              {/* Company Filter Tabs (or Manager Isolation Badge) */}
              <CompanyFilterBar />

              {/* Search & Filter Dropdowns */}
              <FilterControls />

              {/* Main Positions Table */}
              <PositionTable />
            </>
          )}
        </main>
      </div>

      {/* Official Footer */}
      <footer
        className={`relative z-10 bg-slate-900 text-slate-400 text-xs border-t border-slate-800 py-6 ${
          activeView === 'home' ? 'mt-0' : 'mt-12'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-right">
            <div className="w-8 h-8 flex items-center justify-center shrink-0">
              <img src="/arm.png" alt="نشان وزارت نفت" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="text-slate-200 font-bold">
                وزارت نفت جمهوری اسلامی ایران — معاونت توسعه مدیریت و سرمایه انسانی
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <button
              onClick={() => {
                if (confirm('آیا مایلید تمام تغییرات به داده‌های اولیه بازگردد؟')) {
                  resetAllData();
                }
              }}
              className="text-slate-400 hover:text-amber-400 transition-colors"
            >
              بازنشانی داده‌های نمونه اولیه
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <RecruitmentRequestModal />
      <PositionDetailModal />
      <PositionFormModal />
      <ManualRecruitmentRequestModal />
      {isDeputy && <ExportReportModal />}
      {isDeputy && <ExcelImportModal />}
      {isDeputy && <PositionsAiAssistantDrawer />}

    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
