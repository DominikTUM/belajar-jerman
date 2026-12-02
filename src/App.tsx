import { Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { useStore } from './lib/store';
import { LoginPage } from './pages/LoginPage';
import { Dashboard } from './pages/Dashboard';
import { ReviewPage } from './pages/ReviewPage';
import { DeHub } from './pages/de/DeHub';
import { VocabPage } from './pages/de/VocabPage';
import { GrammarList, GrammarLesson } from './pages/GrammarPages';
import { ReadingList, ReadingPage } from './pages/de/Reading';
import { PracticePage, PracticeRun } from './pages/PracticePages';
import { TestRun, TestsPage } from './pages/TestPages';
import { DiscoverPage } from './pages/DiscoverPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { AccountPage } from './pages/AccountPage';
import { JournalPage } from './pages/JournalPage';
import { t, useLang } from './i18n';

export function App() {
  const lang = useLang();
  return <AppInner key={lang} />;
}

function AppInner() {
  const { user, ready, contentError, contentVersion } = useStore();
  if (!ready)
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-4xl font-bold text-nila-700">Belajar Jerman</div>
      </div>
    );
  if (!user) return <LoginPage />;
  if (!contentVersion)
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div>
          <div className="text-lg font-semibold">{t("Lerninhalte konnten nicht geladen werden")}</div>
          <div className="mt-1 text-sm text-stone-500">{contentError ?? t("Bitte später erneut versuchen.")}</div>
        </div>
      </div>
    );
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="review" element={<ReviewPage />} />
        <Route path="de" element={<DeHub />} />
        <Route path="de/vocab" element={<VocabPage />} />
        <Route path="de/grammar" element={<GrammarList />} />
        <Route path="de/grammar/:gid" element={<GrammarLesson />} />
        <Route path="de/read" element={<ReadingList />} />
        <Route path="de/read/:rid" element={<ReadingPage />} />
        <Route path="practice" element={<PracticePage />} />
        <Route path="practice/:mode" element={<PracticeRun />} />
        <Route path="tests" element={<TestsPage />} />
        <Route path="tests/:level" element={<TestRun />} />
        <Route path="discover" element={<DiscoverPage />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="journal" element={<JournalPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
