import { useState } from 'react';
import { Navigation } from './Navigation';
import { EntriesView } from './EntriesView';
import { AnalyticsView } from './AnalyticsView';

export function Dashboard() {
  const [currentView, setCurrentView] = useState<'entries' | 'analytics'>('entries');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <Navigation currentView={currentView} onViewChange={setCurrentView} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'entries' ? <EntriesView /> : <AnalyticsView />}
      </main>
    </div>
  );
}
