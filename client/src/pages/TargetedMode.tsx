import React, { useEffect, useMemo, useState } from 'react';
import { Filter, Image as ImageIcon, Play, Puzzle, Search, Star, Target, AlertCircle, EyeOff } from 'lucide-react';
import type { ModuleInfo, ProgressData, Question } from '../types';
import { TrainingMode } from './TrainingMode';

interface TargetedModeProps {
  questions: Question[];
  modules: ModuleInfo[];
  progress: ProgressData;
  presetModule?: number;
  onRefreshProgress: () => Promise<void>;
}

type SmartFilter = 'all' | 'errors' | 'favorites' | 'unseen' | 'drag_drop' | 'images';

export const TargetedMode: React.FC<TargetedModeProps> = ({
  questions,
  modules,
  progress,
  presetModule,
  onRefreshProgress,
}) => {
  const [selectedModules, setSelectedModules] = useState<number[]>(
    presetModule ? [presetModule] : []
  );
  const [smartFilter, setSmartFilter] = useState<SmartFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSession, setActiveSession] = useState<Question[] | null>(null);

  useEffect(() => {
    if (presetModule) {
      setSelectedModules([presetModule]);
      setSmartFilter('all');
      setActiveSession(null);
    }
  }, [presetModule]);

  const toggleModule = (modNum: number) => {
    setSelectedModules((prev) =>
      prev.includes(modNum) ? prev.filter((m) => m !== modNum) : [...prev, modNum]
    );
  };

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      if (selectedModules.length > 0 && !selectedModules.includes(q.moduleNumber)) {
        return false;
      }
      const st = progress.questionStats[q.id];
      if (smartFilter === 'errors' && !(st && (st.wrongCount > 0 || st.lastCorrect === false))) {
        return false;
      }
      if (smartFilter === 'favorites' && !st?.isFavorite) {
        return false;
      }
      if (smartFilter === 'unseen' && st && st.attempts > 0) {
        return false;
      }
      if (smartFilter === 'drag_drop' && q.type !== 'drag_drop') {
        return false;
      }
      if (smartFilter === 'images' && (!q.images || q.images.length === 0)) {
        return false;
      }
      if (qLower) {
        const hay = `${q.question} ${q.questionFr} ${q.explanation} ${q.moduleNameFr} #${q.number}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [questions, selectedModules, smartFilter, searchQuery, progress.questionStats]);

  if (activeSession) {
    return (
      <TrainingMode
        questions={activeSession}
        title="Session Révision Ciblée"
        subtitle={`${activeSession.length} question(s) sélectionnée(s) · Correction immédiate`}
        progress={progress}
        onRefreshProgress={onRefreshProgress}
        onBack={() => setActiveSession(null)}
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Mode Révision Ciblée
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Ciblez précisément vos points faibles : erreurs, favoris, modules SRWE, Drag & Drop ou schémas.
            </p>
          </div>
        </div>

        {/* Filtres rapides */}
        <div className="mb-5">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Filtre intelligent
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { id: 'all' as SmartFilter, label: 'Toutes', icon: Filter },
              { id: 'errors' as SmartFilter, label: 'Mes erreurs', icon: AlertCircle },
              { id: 'favorites' as SmartFilter, label: 'Favoris', icon: Star },
              { id: 'unseen' as SmartFilter, label: 'Jamais vues', icon: EyeOff },
              { id: 'drag_drop' as SmartFilter, label: 'Drag & Drop', icon: Puzzle },
              { id: 'images' as SmartFilter, label: 'Avec schéma', icon: ImageIcon },
            ].map((item) => {
              const Icon = item.icon;
              const active = smartFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSmartFilter(item.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    active
                      ? 'border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recherche par mot-clé */}
        <div className="mb-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrer par mot-clé (ex: HSRP, SLAAC, EUI-64, LACP, root bridge, native vlan...)"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        {/* Sélection multi-modules */}
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Modules CCNA 2 ({selectedModules.length === 0 ? 'Tous' : `${selectedModules.length} sélectionné(s)`})
            </span>
            {selectedModules.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedModules([])}
                className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Tout désélectionner
              </button>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {modules
              .filter((m) => m.count > 0)
              .map((mod) => {
                const active = selectedModules.includes(mod.number);
                return (
                  <button
                    key={mod.number}
                    type="button"
                    onClick={() => toggleModule(mod.number)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                    }`}
                  >
                    <span className="truncate">
                      <span className="mr-1 font-mono text-cyan-600 dark:text-cyan-400">M{mod.number}</span>
                      {mod.nameFr}
                    </span>
                    <span className="ml-2 shrink-0 rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-[11px] text-slate-500 dark:bg-slate-800">
                      {mod.count}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>

        {/* Lancer */}
        <button
          type="button"
          disabled={filteredQuestions.length === 0}
          onClick={() => setActiveSession(filteredQuestions)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 py-3.5 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-40"
        >
          <Play className="h-4 w-4" />
          Lancer la révision ({filteredQuestions.length} question{filteredQuestions.length > 1 ? 's' : ''})
        </button>
      </div>
    </div>
  );
};
