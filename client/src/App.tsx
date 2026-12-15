import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Calculator,
  ClipboardCheck,
  Flame,
  Keyboard,
  Layers,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Moon,
  Network,
  Sun,
  Target,
  Terminal,
  X,
} from 'lucide-react';
import { api, getToken, setToken } from './api';
import type { AppPage, ProgressData, QuestionBank, User } from './types';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { SequentialMode } from './pages/SequentialMode';
import { TrainingMode } from './pages/TrainingMode';
import { MockExamMode } from './pages/MockExamMode';
import { FlashcardsMode } from './pages/FlashcardsMode';
import { TargetedMode } from './pages/TargetedMode';
import { StreakMode } from './pages/StreakMode';
import { SubnetCalculatorDrawer } from './components/SubnetCalculatorDrawer';
import { IosCheatsheetDrawer } from './components/IosCheatsheetDrawer';

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [bank, setBank] = useState<QuestionBank | null>(null);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [page, setPage] = useState<AppPage>('dashboard');
  const [presetModule, setPresetModule] = useState<number | undefined>(undefined);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const [calcOpen, setCalcOpen] = useState(false);
  const [iosOpen, setIosOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Appliquer le thème sur <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const loadData = useCallback(async () => {
    const [qBank, prog] = await Promise.all([api.getQuestions(), api.getProgress()]);
    setBank(qBank);
    setProgress(prog);
  }, []);

  const refreshProgress = useCallback(async () => {
    try {
      const prog = await api.getProgress();
      setProgress(prog);
    } catch {
      // ignore transient
    }
  }, []);

  // Vérification session au démarrage
  useEffect(() => {
    const init = async () => {
      if (!getToken()) {
        setAuthChecked(true);
        return;
      }
      try {
        const res = await api.me();
        setUser(res.user);
        setTheme(res.user.theme === 'light' ? 'light' : 'dark');
        await loadData();
      } catch {
        setToken(null);
      } finally {
        setAuthChecked(true);
      }
    };
    void init();
  }, [loadData]);

  const handleAuthSuccess = async (loggedUser: User) => {
    setUser(loggedUser);
    setTheme(loggedUser.theme === 'light' ? 'light' : 'dark');
    await loadData();
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setProgress(null);
    setPage('dashboard');
  };

  const toggleTheme = async () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (user) {
      try {
        await api.updateTheme(next);
      } catch {
        // non bloquant
      }
    }
  };

  const navigate = (nextPage: AppPage, mod?: number) => {
    setPresetModule(mod);
    setPage(nextPage);
    setMobileMenuOpen(false);
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        Chargement de CCNA 2 SRWE Studio...
      </div>
    );
  }

  if (!user) {
    return <AuthPage onSuccess={(u) => void handleAuthSuccess(u)} />;
  }

  if (!bank || !progress) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600 dark:bg-slate-950 dark:text-slate-300">
        Chargement de la banque de 172 questions CCNA 2...
      </div>
    );
  }

  const navItems: { id: AppPage; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'sequential', label: 'Ordre du site', icon: ListOrdered },
    { id: 'training', label: 'Entraînement', icon: BookOpen },
    { id: 'mock_exam', label: 'Examen blanc', icon: ClipboardCheck },
    {
      id: 'flashcards',
      label: 'Flashcards SRS',
      icon: Layers,
      badge: progress.summary.dueFlashcardsCount > 0 ? progress.summary.dueFlashcardsCount : undefined,
    },
    { id: 'targeted', label: 'Révision ciblée', icon: Target },
    { id: 'streak', label: 'Défi Streak', icon: Flame },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white shadow-sm">
                <Network className="h-5 w-5" />
              </div>
              <div className="hidden sm:block">
                <div className="text-sm font-extrabold leading-tight text-slate-900 dark:text-white">
                  CCNA 2 SRWE
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Final Exam · {bank.totalQuestions} questions
                </div>
              </div>
            </button>
          </div>

          {/* Navigation Desktop */}
          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-indigo-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Outils compagnons & Compte */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCalcOpen(true)}
              title="Calculatrice IPv4 & Binaire/Hex"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-cyan-400 hover:text-cyan-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <Calculator className="h-4 w-4 text-cyan-500" />
              <span className="hidden xl:inline">IPv4</span>
            </button>

            <button
              type="button"
              onClick={() => setIosOpen(true)}
              title="Antisèche commandes Cisco IOS"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <Terminal className="h-4 w-4 text-indigo-500" />
              <span className="hidden xl:inline">IOS</span>
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              title="Raccourcis clavier"
              className="hidden rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:border-slate-400 sm:inline-flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <Keyboard className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => void toggleTheme()}
              title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:border-amber-400 hover:text-amber-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="ml-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 pl-2.5 pr-1.5 py-1 dark:border-slate-800 dark:bg-slate-900">
              <span className="hidden max-w-[90px] truncate text-xs font-semibold text-slate-700 md:inline dark:text-slate-200">
                {user.username}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Se déconnecter"
                className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Menu Mobile */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-950">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                      active
                        ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Contenu Principal */}
      <main className="mx-auto max-w-7xl px-4 py-6">
        {page === 'dashboard' && (
          <DashboardPage
            progress={progress}
            questions={bank.questions}
            onNavigate={navigate}
            onRefreshProgress={refreshProgress}
          />
        )}
        {page === 'sequential' && (
          <SequentialMode
            questions={bank.questions}
            progress={progress}
            onRefreshProgress={refreshProgress}
          />
        )}
        {page === 'training' && (
          <TrainingMode
            questions={bank.questions}
            progress={progress}
            onRefreshProgress={refreshProgress}
          />
        )}
        {page === 'mock_exam' && (
          <MockExamMode
            questions={bank.questions}
            progress={progress}
            onRefreshProgress={refreshProgress}
          />
        )}
        {page === 'flashcards' && (
          <FlashcardsMode
            questions={bank.questions}
            modules={bank.modules}
            progress={progress}
            onRefreshProgress={refreshProgress}
          />
        )}
        {page === 'targeted' && (
          <TargetedMode
            questions={bank.questions}
            modules={bank.modules}
            progress={progress}
            presetModule={presetModule}
            onRefreshProgress={refreshProgress}
          />
        )}
        {page === 'streak' && (
          <StreakMode
            questions={bank.questions}
            progress={progress}
            onRefreshProgress={refreshProgress}
          />
        )}
      </main>

      {/* Drawers Outils Compagnons */}
      <SubnetCalculatorDrawer open={calcOpen} onClose={() => setCalcOpen(false)} />
      <IosCheatsheetDrawer open={iosOpen} onClose={() => setIosOpen(false)} />

      {/* Modal Raccourcis clavier */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Raccourcis clavier</h3>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              {[
                ['1 – 6', 'Sélectionner / décocher une proposition (ou noter 1-4 en Flashcards)'],
                ['Entrée', 'Valider la réponse puis passer à la question suivante'],
                ['← / →', 'Naviguer entre question précédente et suivante'],
                ['Espace', 'Retourner une Flashcard (Recto / Verso)'],
                ['T', 'Afficher / masquer la traduction et l’explication en français'],
                ['F', 'Ajouter / retirer la question des favoris'],
                ['Échap', 'Fermer l’aperçu zoomé d’un schéma'],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-start justify-between gap-4">
                  <kbd className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-cyan-300">
                    {key}
                  </kbd>
                  <span className="flex-1 text-right text-xs text-slate-600 dark:text-slate-300">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default App;
