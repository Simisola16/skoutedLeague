import React, { useState } from 'react';
import { Shield, Users, MapPin, UserCheck, ArrowLeft, CheckCircle2, ChevronRight, Trophy } from 'lucide-react';
import Pagination from './Pagination';
import { getMediaUrl } from '../utils/mediaUtils';

export default function TeamsPage({ teams = [], standings = [], onBackToHome, onSelectTeam }) {
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 12;
  const totalPages = Math.ceil(teams.length / ITEMS_PER_PAGE) || 1;
  const paginatedTeams = teams.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const rankList = standings.length > 0 ? standings : teams;
  const getRank = (teamId) => {
    const idx = rankList.findIndex((r) => String(r._id || r.team?._id) === String(teamId));
    return idx >= 0 ? idx + 1 : null;
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* 1. Header Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#121622] via-[#0D1017] to-[#0A0D13] border border-[#1E2536] p-6 sm:p-10">
        <div className="relative z-10 space-y-4 max-w-3xl">
          <button
            onClick={onBackToHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Matches</span>
          </button>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E676]/10 border border-[#00E676]/30 text-[#00E676] text-xs font-mono font-bold">
            <Trophy className="w-3.5 h-3.5" />
            <span>2026/2027 U-19 CHAMPIONSHIP</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black font-display text-white tracking-tight">
            Registered League Clubs ({teams.length})
          </h1>

          <p className="text-sm sm:text-base text-slate-300">
            Meet the {teams.length || 11} elite youth academies and clubs competing in this season's Skouted Youth League.
          </p>
        </div>
      </section>

      {/* 2. Teams Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {paginatedTeams.map((team) => {
          const squadCount = (team.squad || team.players || []).length;
          const logoSrc = getMediaUrl(team.logo || team.logoUrl);
          const ground = team.homeGround || team.stadium;
          const rank = getRank(team._id);
          const pts = team.stats?.points ?? 0;
          const played = team.stats?.played ?? 0;
          const form = Array.isArray(team.stats?.form) ? team.stats.form.slice(-5) : [];
          return (
            <div
              key={team._id}
              onClick={() => onSelectTeam && onSelectTeam(team)}
              className="group glass-card rounded-2xl p-6 border border-[#1E2536] hover:border-[#00E676]/50 bg-[#111520] hover:bg-[#141926] transition-all flex flex-col justify-between space-y-4 shadow-lg cursor-pointer"
            >
              <div className="space-y-4">
                
                {/* Crest, Rank & Verified Badge */}
                <div className="flex items-start justify-between">
                  <div className="relative w-16 h-16 rounded-2xl bg-black/50 p-2 border border-white/10 flex items-center justify-center overflow-hidden shadow-inner group-hover:scale-105 transition-transform">
                    {logoSrc ? (
                      <img
                        src={logoSrc}
                        alt={team.name}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <Shield className="w-8 h-8 text-[#00E676]" />
                    )}
                  </div>

                  <div className="text-right space-y-1.5">
                    <div className="flex items-center gap-1 text-[10px] text-[#00E676] font-semibold justify-end">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Verified Club</span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end font-mono text-[10px]">
                      {rank && (
                        <span className={`px-2 py-0.5 rounded-md font-black ${rank === 1 ? 'bg-amber-400 text-black' : 'bg-white/10 text-white'}`}>
                          #{rank}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-[#00E676]/10 border border-[#00E676]/25 text-[#00E676] font-bold">
                        {pts} pts • P{played}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Team Name & Short Code */}
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#00E676] transition-colors flex items-center gap-2 flex-wrap">
                    <span>{team.name}</span>
                    {team.shortCode && (
                      <span className="text-xs font-mono font-normal text-slate-400">
                        ({team.shortCode})
                      </span>
                    )}
                  </h3>
                </div>

                {/* Details Meta */}
                <div className="space-y-1.5 text-xs text-slate-400 pt-2 border-t border-white/5">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">Manager: <strong className="text-slate-200">{team.managerName || 'Official Staff'}</strong></span>
                  </div>
                  {ground && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{ground}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>Squad: <strong className="text-[#00E676]">{squadCount}</strong> / 35</span>
                    </div>
                    {form.length > 0 && (
                      <div className="flex items-center gap-1">
                        {form.map((res, i) => (
                          <span
                            key={i}
                            className={`w-4 h-4 rounded text-[9px] font-mono font-black flex items-center justify-center ${
                              res === 'W' ? 'bg-[#00E676] text-black' : res === 'D' ? 'bg-amber-400 text-black' : 'bg-rose-500 text-white'
                            }`}
                          >
                            {res}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* Action Button */}
              <div className="pt-3 border-t border-white/5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTeam && onSelectTeam(team);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-white/5 group-hover:bg-[#00E676] border border-[#1E2536] group-hover:border-[#00E676] text-slate-200 group-hover:text-black text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Explore Club Hub</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>

            </div>
          );
        })}
      </div>

      {/* Pagination */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={teams.length}
        onPageChange={setCurrentPage}
        label="clubs"
      />

    </div>
  );
}
