import React, { useState, useEffect } from 'react';
import { X, Shield, Users, MapPin, CheckCircle2, Eye, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import { getMediaUrl } from '../utils/mediaUtils';

export default function TeamDetailModal({ team, onClose, onPlayerClick }) {
  const [fullTeam, setFullTeam] = useState(team);
  const [loadingSquad, setLoadingSquad] = useState(false);

  useEffect(() => {
    setFullTeam(team);
    if (!team?._id) return;

    const existingList = team.squad || team.players || [];
    if (existingList.length === 0) {
      let active = true;
      setLoadingSquad(true);
      api.getTeam(team._id)
        .then((res) => {
          if (active && res?.success && res.data?.team) {
            setFullTeam(res.data.team);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingSquad(false);
        });
      return () => { active = false; };
    }
  }, [team]);

  if (!team) return null;

  const activeTeam = fullTeam || team;
  const rawPlayers = activeTeam.squad || activeTeam.players || [];
  const players = [...rawPlayers].sort(
    (a, b) => (Number(a.jerseyNumber) || 999) - (Number(b.jerseyNumber) || 999)
  );
  const logoSrc = getMediaUrl(activeTeam.logo || activeTeam.logoUrl);
  const ground = activeTeam.homeGround || activeTeam.stadium;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-3xl bg-[#0F131C] border border-[#23293A] shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between p-5 bg-[#121622] border-b border-[#1E2536] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-black/50 p-1.5 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
              {logoSrc ? (
                <img src={logoSrc} alt={activeTeam.name} className="w-full h-full object-contain" />
              ) : (
                <Shield className="w-6 h-6 text-[#00E676]" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-white truncate">{activeTeam.name}</h3>
                {activeTeam.shortCode && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-slate-300 shrink-0">
                    {activeTeam.shortCode}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate">
                Manager: <strong className="text-slate-200">{activeTeam.managerName || 'Staff'}</strong>
                {ground && (
                  <span className="inline-flex items-center gap-1 ml-1.5">
                    <span>•</span>
                    <MapPin className="w-3 h-3 inline text-slate-500" />
                    <span>{ground}</span>
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Squad List */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <Users className="w-4 h-4 text-[#00E676]" />
              <span>OFFICIAL REGISTERED SQUAD ({players.length}/35)</span>
            </div>
            <span className="text-[10px] text-[#00E676] font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Verified Roster</span>
            </span>
          </div>

          {loadingSquad ? (
            <div className="p-8 text-center rounded-2xl bg-white/5 border border-white/5 text-slate-400 text-xs flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#00E676]" />
              <span>Loading official club roster...</span>
            </div>
          ) : players.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-white/5 border border-white/5 text-slate-400 text-xs">
              Squad list undergoing final league verification.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {players.map((p, idx) => (
                <div
                  key={p._id || idx}
                  onClick={() => onPlayerClick && onPlayerClick(p)}
                  className="group p-2.5 rounded-xl bg-[#141824] hover:bg-[#181E2E] border border-white/5 hover:border-[#00E676]/40 flex items-center justify-between text-xs cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 text-center font-mono font-black text-[#00E676] shrink-0">
                      #{p.jerseyNumber ?? (idx + 1)}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-white group-hover:text-[#00E676] transition-colors truncate">
                        {p.name || `${p.firstName || ''} ${p.lastName || ''}`.trim()}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {p.position || 'MID'}
                      </div>
                    </div>
                  </div>

                  <Eye className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#00E676] transition-colors shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
