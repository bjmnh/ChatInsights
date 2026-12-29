import { MotionConfig } from 'framer-motion';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { Toaster } from './components/ui/sonner';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import ScrollToTop from './components/layout/ScrollToTop';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import ReportPage from './pages/ReportPage';
import AuthPage from './pages/AuthPage';
import EmailConfirmationPage from './pages/EmailConfirmationPage';
import AuthCallbackPage from './pages/AuthCallbackPage';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';
import ContactPage from './pages/ContactPage';
import NotFoundPage from './pages/NotFoundPage';
import ReadPage from './pages/ReadPage';
import SavedCasePage from './pages/SavedCasePage';
import ProviderLandingPage from './pages/ProviderLandingPage';
import './App.css';

function Shell() {
  const { pathname } = useLocation();
  const immersive = pathname.startsWith('/report');

  return (
    <div className="flex min-h-screen w-full flex-col bg-background text-foreground">
      <ScrollToTop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[80] focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-foreground focus:shadow"
      >
        Skip to content
      </a>
      {!immersive && <Header />}
      <main id="main" className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/read" element={<ReadPage />} />
          <Route path="/chatgpt" element={<ProviderLandingPage />} />
          <Route path="/claude" element={<ProviderLandingPage />} />
          <Route path="/gemini" element={<ProviderLandingPage />} />
          <Route path="/grok" element={<ProviderLandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/saved/:id" element={<SavedCasePage />} />
          <Route path="/saved/:id/recap" element={<SavedCasePage />} />
          <Route path="/report/:fileId/:reportType" element={<ReportPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/auth/confirm" element={<EmailConfirmationPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/support" element={<ContactPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!immersive && <Footer />}
      <Toaster theme="light" />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <MotionConfig reducedMotion="user">
            <Shell />
          </MotionConfig>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
