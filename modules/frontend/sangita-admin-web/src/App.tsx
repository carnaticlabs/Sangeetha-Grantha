import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Cornice from './components/Cornice';
import Dashboard from './pages/Dashboard';
import KrithiList from './pages/KrithiList';
import KrithiEditor from './pages/KrithiEditor';
import ReferenceData from './pages/ReferenceData';
import ImportsPage from './pages/ImportsPage';
import TagsPage from './pages/TagsPage';
import UsersPage from './pages/UsersPage';
import RolesPage from './pages/RolesPage';
import BulkImportPage from './pages/BulkImport';
import ImportReviewPage from './pages/ImportReview';
import CuratorReviewPage from './pages/CuratorReviewPage';
import Login from './pages/Login';
import MobilePreview from './pages/MobilePreview';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './hooks/useTheme';

const SangatiPage = lazy(() => import('./pages/SangatiPage'));

// Sourcing module — lazy-loaded for code splitting
const SourcingLayout = lazy(() => import('./components/sourcing/SourcingLayout'));
const SourcingDashboardPage = lazy(() => import('./pages/sourcing/SourcingDashboardPage'));
const SourcesAndProcessingPage = lazy(() => import('./pages/sourcing/SourcesAndProcessingPage'));
const SourceDetailPage = lazy(() => import('./pages/sourcing/SourceDetailPage'));
const ExtractionDetailPage = lazy(() => import('./pages/sourcing/ExtractionDetailPage'));
const EvidenceAndVerificationPage = lazy(() => import('./pages/sourcing/EvidenceAndVerificationPage'));
const VotingDetailPage = lazy(() => import('./pages/sourcing/VotingDetailPage'));
const QualityDashboardPage = lazy(() => import('./pages/sourcing/QualityDashboardPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 60 * 1000, // 1 minute
      retry: 1,
    },
  },
});

const App: React.FC = () => {


  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <Router>
          <div className="flex h-screen overflow-hidden bg-cream font-sans text-ink-900">
            {/* Sidebar */}
            <Sidebar />

            {/* Main Content Area */}
            <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
              <TopBar />
              <Cornice />
              <main className="flex-1 overflow-y-auto p-6 md:p-8 lg:px-12 scroll-smooth">
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/krithis" element={<KrithiList />} />
                  <Route path="/sangati" element={<Suspense fallback={<p>Loading Sangati…</p>}><SangatiPage /></Suspense>} />
                  <Route path="/krithis/new" element={<KrithiEditor />} />
                  <Route path="/krithis/:id" element={<KrithiEditor />} />
                  <Route path="/mobile-preview" element={<MobilePreview />} />
                  <Route path="/reference" element={<ReferenceData />} />
                  <Route path="/imports" element={<ImportsPage />} />
                  <Route path="/bulk-import" element={<BulkImportPage />} />
                  <Route path="/bulk-import/review" element={<Navigate to="/curator-review" replace />} />
                  <Route path="/curator-review" element={<CuratorReviewPage />} />
                  <Route path="/tags" element={<TagsPage />} />
                  <Route path="/users" element={<UsersPage />} />
                  <Route path="/roles" element={<RolesPage />} />

                  {/* Sourcing & Quality Module */}
                  <Route path="/admin/sourcing" element={
                    <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>}>
                      <SourcingLayout />
                    </Suspense>
                  }>
                    <Route index element={<SourcingDashboardPage />} />
                    <Route path="sources" element={<SourcesAndProcessingPage />} />
                    <Route path="sources/:id" element={<SourceDetailPage />} />
                    <Route path="extractions" element={<Navigate to="/admin/sourcing/sources" replace />} />
                    <Route path="extractions/:id" element={<ExtractionDetailPage />} />
                    <Route path="evidence" element={<EvidenceAndVerificationPage />} />
                    <Route path="voting" element={<Navigate to="/admin/sourcing/evidence" replace />} />
                    <Route path="voting/:id" element={<VotingDetailPage />} />
                    <Route path="quality" element={<QualityDashboardPage />} />
                  </Route>

                  {/* Fallback for other routes */}
                  <Route path="*" element={
                    <div className="flex flex-col items-center justify-center h-full text-ink-500">
                      <span className="material-symbols-outlined text-6xl mb-4 text-ink-200">construction</span>
                      <p className="font-serif text-xl">Module Under Development</p>
                      <button onClick={() => window.history.back()} className="mt-4 text-primary hover:underline">Go Back</button>
                    </div>
                  } />
                </Routes>
              </main>
            </div>
          </div>
        </Router>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;