import { useState } from 'react';
import type { TabId } from './types/plazza';
import { MobileShell } from './components/layout/MobileShell';
import { BottomNav } from './components/layout/BottomNav';
import { DiscoverPage } from './pages/DiscoverPage';
import { ExplorePage } from './pages/ExplorePage';
import { StudioPage } from './pages/StudioPage';
import { LivePage } from './pages/LivePage';
import { ProfilePage } from './pages/ProfilePage';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('discover');

  return (
    <MobileShell>
      <main className="relative min-h-0 flex-1 overflow-hidden">
        {activeTab === 'discover' && <DiscoverPage onNavigate={setActiveTab} />}
        {activeTab === 'explore' && <ExplorePage onNavigate={setActiveTab} />}
        {activeTab === 'studio' && <StudioPage onNavigate={setActiveTab} />}
        {activeTab === 'live' && <LivePage />}
        {activeTab === 'profile' && <ProfilePage onNavigate={setActiveTab} />}
      </main>
      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </MobileShell>
  );
}

export default App;
