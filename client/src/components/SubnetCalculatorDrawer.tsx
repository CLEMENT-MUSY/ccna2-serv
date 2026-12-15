import React, { useMemo, useState } from 'react';
import { Binary, Calculator, Copy, Check, X } from 'lucide-react';

interface SubnetCalculatorDrawerProps {
  open: boolean;
  onClose: () => void;
}

function ipToUint32(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const val = Number(part);
    if (val < 0 || val > 255) return null;
    num = (num << 8) | val;
  }
  return num >>> 0;
}

function uint32ToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

function uint32ToBin(n: number): string {
  return [
    ((n >>> 24) & 255).toString(2).padStart(8, '0'),
    ((n >>> 16) & 255).toString(2).padStart(8, '0'),
    ((n >>> 8) & 255).toString(2).padStart(8, '0'),
    (n & 255).toString(2).padStart(8, '0'),
  ].join('.');
}

export const SubnetCalculatorDrawer: React.FC<SubnetCalculatorDrawerProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'subnet' | 'converter'>('subnet');
  const [ipInput, setIpInput] = useState('192.168.10.45');
  const [cidr, setCidr] = useState(26);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Convertisseur
  const [decVal, setDecVal] = useState('192');
  const [binVal, setBinVal] = useState('11000000');
  const [hexVal, setHexVal] = useState('C0');

  const subnetInfo = useMemo(() => {
    const ipInt = ipToUint32(ipInput);
    if (ipInt === null) return null;
    const mask = cidr === 0 ? 0 : (~0 << (32 - cidr)) >>> 0;
    const wildcard = (~mask) >>> 0;
    const network = (ipInt & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const totalAddresses = Math.pow(2, 32 - cidr);
    const usableHosts = cidr >= 31 ? (cidr === 32 ? 1 : 2) : Math.max(0, totalAddresses - 2);
    const firstHost = cidr >= 31 ? network : (network + 1) >>> 0;
    const lastHost = cidr >= 31 ? broadcast : (broadcast - 1) >>> 0;
    const firstOctet = (ipInt >>> 24) & 255;
    const secondOctet = (ipInt >>> 16) & 255;

    let ipClass = 'E';
    if (firstOctet < 128) ipClass = 'A';
    else if (firstOctet < 192) ipClass = 'B';
    else if (firstOctet < 224) ipClass = 'C';
    else if (firstOctet < 240) ipClass = 'D (Multicast)';

    const isPrivate =
      firstOctet === 10 ||
      (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) ||
      (firstOctet === 192 && secondOctet === 168);

    return {
      ip: uint32ToIp(ipInt),
      mask: uint32ToIp(mask),
      wildcard: uint32ToIp(wildcard),
      network: uint32ToIp(network),
      broadcast: uint32ToIp(broadcast),
      firstHost: uint32ToIp(firstHost),
      lastHost: uint32ToIp(lastHost),
      totalAddresses,
      usableHosts,
      ipBin: uint32ToBin(ipInt),
      maskBin: uint32ToBin(mask),
      ipClass,
      scope: isPrivate ? 'Privée (RFC 1918)' : firstOctet === 127 ? 'Loopback' : 'Publique',
    };
  }, [ipInput, cidr]);

  const syncFromDecimal = (raw: string) => {
    setDecVal(raw);
    const clean = raw.trim();
    if (/^\d+$/.test(clean)) {
      const n = BigInt(clean);
      setBinVal(n.toString(2));
      setHexVal(n.toString(16).toUpperCase());
    }
  };

  const syncFromBinary = (raw: string) => {
    setBinVal(raw);
    const clean = raw.replace(/[\s.]/g, '');
    if (/^[01]+$/.test(clean)) {
      const n = BigInt('0b' + clean);
      setDecVal(n.toString(10));
      setHexVal(n.toString(16).toUpperCase());
    }
  };

  const syncFromHex = (raw: string) => {
    setHexVal(raw);
    const clean = raw.replace(/^0x/i, '').replace(/[\s:]/g, '');
    if (/^[0-9a-fA-F]+$/.test(clean)) {
      const n = BigInt('0x' + clean);
      setDecVal(n.toString(10));
      setBinVal(n.toString(2));
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Boîte à outils IPv4 / Binaire</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Sous-réseaux, Wildcard & Conversions</p>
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

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-200 px-5 py-2.5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('subnet')}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
              tab === 'subnet'
                ? 'bg-cyan-500 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            Calculatrice Sous-réseaux
          </button>
          <button
            type="button"
            onClick={() => setTab('converter')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              tab === 'converter'
                ? 'bg-cyan-500 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            <Binary className="h-3.5 w-3.5" />
            Bin / Déc / Hex
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'subnet' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Adresse IPv4
                  </label>
                  <input
                    type="text"
                    value={ipInput}
                    onChange={(e) => setIpInput(e.target.value)}
                    placeholder="192.168.10.45"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Préfixe CIDR
                  </label>
                  <select
                    value={cidr}
                    onChange={(e) => setCidr(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {Array.from({ length: 33 }, (_, i) => (
                      <option key={i} value={i}>
                        /{i}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={32}
                value={cidr}
                onChange={(e) => setCidr(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />

              {subnetInfo ? (
                <div className="space-y-2.5">
                  {[
                    { k: 'net', label: 'Adresse réseau', value: `${subnetInfo.network}/${cidr}` },
                    { k: 'mask', label: 'Masque de sous-réseau', value: subnetInfo.mask },
                    { k: 'wild', label: 'Masque générique (Wildcard)', value: subnetInfo.wildcard },
                    { k: 'bcast', label: 'Adresse de broadcast', value: subnetInfo.broadcast },
                    { k: 'range', label: 'Plage d’hôtes utilisables', value: `${subnetInfo.firstHost} — ${subnetInfo.lastHost}` },
                    { k: 'hosts', label: 'Hôtes utilisables', value: `${subnetInfo.usableHosts.toLocaleString('fr-FR')} (Total: ${subnetInfo.totalAddresses.toLocaleString('fr-FR')})` },
                    { k: 'cls', label: 'Classe / Portée', value: `Classe ${subnetInfo.ipClass} · ${subnetInfo.scope}` },
                  ].map((row) => (
                    <div
                      key={row.k}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/70"
                    >
                      <div>
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {row.label}
                        </div>
                        <div className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {row.value}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(row.k, row.value)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        title="Copier"
                      >
                        {copiedKey === row.k ? (
                          <Check className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  ))}

                  <div className="rounded-xl border border-slate-200 bg-slate-900 p-3.5 font-mono text-xs text-slate-200 dark:border-slate-800">
                    <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-400">
                      Représentation binaire (32 bits)
                    </div>
                    <div className="text-cyan-400">IP&nbsp;&nbsp; : {subnetInfo.ipBin}</div>
                    <div className="text-emerald-400">Mask : {subnetInfo.maskBin}</div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-300">
                  Adresse IPv4 invalide (format attendu : 4 octets entre 0 et 255).
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Décimal (Base 10)
                </label>
                <input
                  type="text"
                  value={decVal}
                  onChange={(e) => syncFromDecimal(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Binaire (Base 2)
                </label>
                <input
                  type="text"
                  value={binVal}
                  onChange={(e) => syncFromBinary(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Hexadécimal (Base 16 — utile pour IPv6 / MAC / EUI-64)
                </label>
                <input
                  type="text"
                  value={hexVal}
                  onChange={(e) => syncFromHex(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm uppercase text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
                <div className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                  Table rapide des puissances de 2 (Octet)
                </div>
                <div className="grid grid-cols-8 gap-1 text-center font-mono text-xs">
                  {[128, 64, 32, 16, 8, 4, 2, 1].map((bit) => (
                    <div
                      key={bit}
                      className="rounded-md bg-white py-1.5 font-semibold text-cyan-600 shadow-2xs dark:bg-slate-800 dark:text-cyan-400"
                    >
                      {bit}
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  <strong>Astuce masques :</strong> /24 = .0 · /25 = .128 · /26 = .192 · /27 = .224 · /28 = .240 · /29 = .248 · /30 = .252
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
