import React, { useEffect } from 'react';
import { BottomNavBar } from './components/layout/BottomNavBar';
import { SettingsDrawer } from './components/layout/SettingsDrawer';
import { TopHeader } from './components/layout/TopHeader';
import { OrganClinicalCard } from './components/panels/OrganClinicalCard';
import { OtaUpdateModal } from './components/panels/OtaUpdateModal';
import { BottomSheetContainer } from './components/sheets/BottomSheetContainer';
import { AnatomyCanvas } from './components/viewport/AnatomyCanvas';
import { useOtaStore } from './stores/otaStore';
import { useStudyStore } from './stores/studyStore';

export const App: React.FC = () => {
  const hydrateStudy = useStudyStore((s) => s.hydrate);
  const initOta = useOtaStore((s) => s.initOta);

  useEffect(() => {
    void hydrateStudy();
    void initOta();
  }, [hydrateStudy, initOta]);

  return (
    <div
      dir="rtl"
      className="flex h-dvh w-screen flex-col overflow-hidden bg-[#090D16] text-slate-100"
    >
      <TopHeader />

      <main className="relative flex-1 overflow-hidden">
        <AnatomyCanvas />
        <OrganClinicalCard />
        <BottomSheetContainer />
      </main>

      <BottomNavBar />
      <SettingsDrawer />
      <OtaUpdateModal />
    </div>
  );
};

export default App;
