import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { AuthGate } from './components/AuthGate';
import { StoreProvider, useStore } from './context/StoreContext';
import { Layout } from './components/Layout';
import { TodayView } from './components/TodayView';
import { RoadmapView } from './components/RoadmapView';
import { LibraryView } from './components/LibraryView';
import { CircleView } from './components/CircleView';
import { HomeworkView } from './components/HomeworkView';
import { CambridgeFinderView } from './components/CambridgeFinderView';
import { ReadingView } from './components/ReadingView';
import { ListeningView } from './components/ListeningView';
import { WritingView } from './components/WritingView';
import { SpeakingView } from './components/SpeakingView';
import { MocksView } from './components/MocksView';
import { PerformanceView } from './components/PerformanceView';
import { BandCalculatorView } from './components/BandCalculatorView';
import { VocabularyView } from './components/VocabularyView';
import { GrammarView } from './components/GrammarView';
import { GrammarCheckerView } from './components/GrammarCheckerView';
import { MistakesView } from './components/MistakesView';
import { LeaderboardView } from './components/LeaderboardView';
import { ProfileView } from './components/ProfileView';
import { AdminView } from './components/AdminView';
import { CefrHubView } from './components/CefrHubView';
import { PronunciationView } from './components/PronunciationView';
import { PhrasalVerbsView } from './components/PhrasalVerbsView';
import { IdiomsView } from './components/IdiomsView';
import { ModelAnswersView } from './components/ModelAnswersView';
import { TestBankHubView } from './components/TestBankHubView';

function RouteSwitch() {
  const { route } = useStore();
  switch (route) {
    case 'today':
      return <TodayView />;
    case 'roadmap':
      return <RoadmapView />;
    case 'library':
      return <LibraryView />;
    case 'circle':
      return <CircleView />;
    case 'homework':
      return <HomeworkView />;
    case 'cambridge-finder':
      return <CambridgeFinderView />;
    case 'reading':
      return <ReadingView />;
    case 'listening':
      return <ListeningView />;
    case 'writing':
      return <WritingView />;
    case 'speaking':
      return <SpeakingView />;
    case 'mocks':
      return <MocksView />;
    case 'performance':
      return <PerformanceView />;
    case 'band-calculator':
      return <BandCalculatorView />;
    case 'vocabulary':
      return <VocabularyView />;
    case 'grammar':
      return <GrammarView />;
    case 'grammar-checker':
      return <GrammarCheckerView />;
    case 'mistakes':
      return <MistakesView />;
    case 'leaderboard':
      return <LeaderboardView />;
    case 'profile':
      return <ProfileView />;
    case 'admin':
      return <AdminView />;
    case 'cefr-hub':
      return <CefrHubView />;
    case 'pronunciation':
      return <PronunciationView />;
    case 'phrasal-verbs':
      return <PhrasalVerbsView />;
    case 'idioms':
      return <IdiomsView />;
    case 'model-answers':
      return <ModelAnswersView />;
    case 'test-bank':
      return <TestBankHubView />;
    default:
      return <TodayView />;
  }
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AuthGate>
          <StoreProvider>
            <Layout>
              <RouteSwitch />
            </Layout>
          </StoreProvider>
        </AuthGate>
      </AuthProvider>
    </ThemeProvider>
  );
}
