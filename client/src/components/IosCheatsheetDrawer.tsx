import React, { useMemo, useState } from 'react';
import { Check, Copy, Search, Terminal, X } from 'lucide-react';
import { IOS_CHEATSHEET } from '../data/iosCheatsheet';

interface IosCheatsheetDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const IosCheatsheetDrawer: React.FC<IosCheatsheetDrawerProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return IOS_CHEATSHEET.filter((sec) => selectedSection === 'all' || sec.id === selectedSection)
      .map((sec) => ({
        ...sec,
        commands: sec.commands.filter(
          (c) =>
            !q ||
            c.cmd.toLowerCase().includes(q) ||
            c.desc.toLowerCase().includes(q) ||
            sec.title.toLowerCase().includes(q)
        ),
      }))
      .filter((sec) => sec.commands.length > 0);
  }, [query, selectedSection]);

  const handleCopy = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 1500);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Antisèche Cisco IOS — CCNA 2</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">VLAN, STP, EtherChannel, DHCP, HSRP, Sécurité, Routage</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="space-y-2.5 border-b border-slate-200 px-5 py-3 dark:border-slate-800">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher une commande (ex: port-security, helper-address, standby...)"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedSection('all')}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                selectedSection === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              Tout
            </button>
            {IOS_CHEATSHEET.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSection(sec.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  selectedSection === sec.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400'
                }`}
              >
                {sec.title.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Commands list */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-slate-500">Aucune commande trouvée.</p>
          ) : (
            filtered.map((section) => (
              <div key={section.id} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                    {section.module}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{section.title}</h3>
                </div>
                <div className="space-y-2">
                  {section.commands.map((item) => (
                    <div
                      key={item.cmd}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70"
                    >
                      <div className="mb-1.5 flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {item.desc}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.cmd)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {copiedCmd === item.cmd ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" />
                              Copié
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copier
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="overflow-x-auto rounded-lg bg-slate-950 p-2.5 font-mono text-xs text-emerald-400">
                        {item.cmd}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
