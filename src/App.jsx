import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { initGA } from './utils/analytics';
import PublicLayout from './components/ref/PublicLayout';
import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import Privacy from './pages/Privacy';
import SubmitMusic from './pages/SubmitMusic';
import DMCA from './pages/DMCA';
import Terms from './pages/Terms';
import ArticleDetail from './pages/ArticleDetail';
import News from './pages/News';
import NewsDetail from './pages/NewsDetail';
import Overalls from './pages/Overalls';
import OverallDetail from './pages/OverallDetail';
import Rankings from './pages/Rankings';
import Playlists from './pages/Playlists';
import Artists from './pages/ref/Artists';
import ArtistPage from './pages/ref/ArtistPage';
import { Albums, Songs } from './pages/ref/Works';
import { AlbumPage, SongPage } from './pages/ref/WorkPages';
import { LabelsIndex, LabelPage } from './pages/ref/Labels';
import SearchPage from './pages/ref/SearchPage';
import { Glossary, Methodology } from './pages/ref/Glossary';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import OverallsList from './pages/admin/OverallsList';
import OverallCreate from './pages/admin/OverallCreate';
import OverallEdit from './pages/admin/OverallEdit';
import ArticlesList from './pages/admin/ArticlesList';
import ArticleCreate from './pages/admin/ArticleCreate';
import ArticleEdit from './pages/admin/ArticleEdit';
import WriteupsList from './pages/admin/WriteupsList';
import WriteupCreate from './pages/admin/WriteupCreate';
import WriteupEdit from './pages/admin/WriteupEdit';
import SpotifyManager from './pages/admin/SpotifyManager';
import TvManager from './pages/admin/TvManager';
import SubmissionsManager from './pages/admin/SubmissionsManager';
import FinanceOverview from './pages/admin/FinanceOverview';
import FinanceTransactions from './pages/admin/FinanceTransactions';
import FinanceSources from './pages/admin/FinanceSources';
import ResearchHome from './pages/admin/research/ResearchHome';
import ArtistWorkspace from './pages/admin/research/ArtistWorkspace';
import DuplicatesPage from './pages/admin/research/DuplicatesPage';

function AppShell() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  const routes = (
    <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/submit-music" element={<SubmitMusic />} />
        <Route path="/dmca" element={<DMCA />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/article/:id" element={<ArticleDetail />} />
        <Route path="/news" element={<News />} />
        <Route path="/trends" element={<News kind="trends" />} />
        <Route path="/articles" element={<News kind="articles" />} />
        <Route path="/archive" element={<News kind="archive" />} />
        <Route path="/news/:id" element={<NewsDetail />} />
        <Route path="/overalls" element={<Overalls />} />
        <Route path="/overalls/:slug" element={<OverallDetail />} />
        <Route path="/rankings" element={<Rankings />} />
        <Route path="/playlists" element={<Playlists />} />

        {/* Reference database */}
        <Route path="/artists" element={<Artists />} />
        <Route path="/artists/:slug" element={<ArtistPage />} />
        <Route path="/albums" element={<Albums />} />
        <Route path="/albums/:slug" element={<AlbumPage />} />
        <Route path="/songs" element={<Songs />} />
        <Route path="/songs/:slug" element={<SongPage />} />
        <Route path="/labels" element={<LabelsIndex />} />
        <Route path="/labels/:slug" element={<LabelPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/glossary" element={<Glossary />} />
        <Route path="/methodology" element={<Methodology />} />

        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/overalls" element={<OverallsList />} />
        <Route path="/admin/overalls/create" element={<OverallCreate />} />
        <Route path="/admin/overalls/edit/:id" element={<OverallEdit />} />
        <Route path="/admin/articles" element={<ArticlesList />} />
        <Route path="/admin/articles/create" element={<ArticleCreate />} />
        <Route path="/admin/articles/edit/:id" element={<ArticleEdit />} />
        <Route path="/admin/writeups" element={<WriteupsList />} />
        <Route path="/admin/writeups/create" element={<WriteupCreate />} />
        <Route path="/admin/writeups/edit/:id" element={<WriteupEdit />} />
        <Route path="/admin/spotify" element={<SpotifyManager />} />
        <Route path="/admin/tv" element={<TvManager />} />
        <Route path="/admin/submissions" element={<SubmissionsManager />} />
        <Route path="/admin/research" element={<ResearchHome />} />
        <Route path="/admin/research/artists/:id" element={<ArtistWorkspace />} />
        <Route path="/admin/research/duplicates" element={<DuplicatesPage />} />
        <Route path="/admin/finance" element={<FinanceOverview />} />
        <Route path="/admin/finance/transactions" element={<FinanceTransactions />} />
        <Route path="/admin/finance/sources" element={<FinanceSources />} />
      </Routes>
  );
  // Public pages share the header, sidebar and footer; the admin panel and
  // Research Center keep their own shell.
  return (
    <div className="min-h-screen bg-ink">
      {isAdmin ? routes : <PublicLayout>{routes}</PublicLayout>}
    </div>
  );
}

function App() {
  useEffect(() => {
    try {
      initGA();
    } catch (error) {
      console.error('Failed to initialize GA:', error);
      // Continue loading app even if analytics fails
    }
  }, []);

  return (
    <HelmetProvider>
      <Router>
        <AppShell />
      </Router>
    </HelmetProvider>
  );
}

export default App;
