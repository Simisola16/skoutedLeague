import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Shield,
  Users,
  MapPin,
  UserCheck,
  CheckCircle2,
  Trophy,
  Calendar,
  Award,
  Activity,
  Bell,
  Star,
  Share2,
  Check,
  Search,
  ChevronRight,
  Clock,
  Flame,
  BarChart3,
  Newspaper,
  Eye,
  Shirt,
  Loader2,
  Target,
  Sparkles
} from 'lucide-react';
import { api } from '../services/api';
import { getMediaUrl } from '../utils/mediaUtils';

function normalizePositionGroup(pos = '') {
  const p = String(pos || '').toLowerCase();
  if (p.includes('goal') || p === 'gk') return 'Goalkeepers';
  if (p.includes('def') || p.includes('back') || p === 'cb' || p === 'lb' || p === 'rb' || p === 'wb') return 'Defenders';
  if (p.includes('mid') || p === 'cm' || p === 'cdm' || p === 'cam' || p === 'dm' || p === 'am' || p === 'lm' || p === 'rm') return 'Midfielders';
  if (p.includes('for') || p.includes('strik') || p.includes('wing') || p.includes('att') || p === 'st' || p === 'cf' || p === 'lw' || p === 'rw') return 'Forwards';
  return 'Squad';
}

const POSITION_ORDER = ['Goalkeepers', 'Defenders', 'Midfielders', 'Forwards', 'Squad'];

function getPositionBadgeColor(group) {
  switch (group) {
    case 'Goalkeepers':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'Defenders':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'Midfielders':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'Forwards':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    default:
      return 'bg-white/10 text-slate-300 border-white/15';
  }
}

function getFormColor(ch) {
  if (ch === 'W') return 'bg-[#00E676] text-black';
  if (ch === 'D') return 'bg-amber-400 text-black';
  if (ch === 'L') return 'bg-rose-500 text-white';
  return 'bg-slate-700 text-slate-200';
}

export default function ClubProfilePage({
  clubId,
  teams = [],
  standings = [],
  allFixtures = [],
  newsArticles = [],
  favoriteTeamIds = [],
  onToggleFavorite,
  onBackToTeams,
  onNavigate,
  onSelectClub,
  onSelectPlayer,
  onSelectFixture,
  onSelectNews,
  onOpenClubAlerts
}) {
  const [clubData, setClubData] = useState(null);
  const [clubFixtures, setClubFixtures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // UI state
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'squad' | 'fixtures' | 'stats'
  const [squadSearch, setSquadSearch] = useState('');
  const [squadPosFilter, setSquadPosFilter] = useState('ALL');
  const [squadSort, setSquadSort] = useState('jersey'); // 'jersey' | 'goals' | 'assists' | 'minutes'
  const [fixtureFilter, setFixtureFilter] = useState('ALL'); // 'ALL' | 'UPCOMING' | 'FT' | 'POSTPONED' | 'LEG1' | 'LEG2'
  const [copiedLink, setCopiedLink] = useState(false);

  // Instant optimistic match from global teams list while full /api/teams/:id loads
  const cachedTeam = useMemo(
    () => teams.find((t) => String(t._id) === String(clubId)) || null,
    [teams, clubId]
  );

  useEffect(() => {
    if (!clubId) return;
    let active = true;
    setLoading(!cachedTeam);
    setError('');
    setActiveTab('overview');
    setSquadSearch('');
    setSquadPosFilter('ALL');
    setFixtureFilter('ALL');

    if (cachedTeam) {
      setClubData(cachedTeam);
    }

    api.getTeam(clubId)
      .then((res) => {
        if (!active) return;
        if (res?.success && res.data?.team) {
          setClubData(res.data.team);
          if (Array.isArray(res.data.fixtures)) {
            setClubFixtures(res.data.fixtures);
          }
        } else if (!cachedTeam) {
          setError(res?.error || 'Club not found.');
        }
      })
      .catch((err) => {
        if (!active) return;
        if (!cachedTeam) setError(err.message || 'Unable to load club profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [clubId]);

  const team = clubData || cachedTeam;

  // Merge API fixtures or filter from global allFixtures
  const fixtures = useMemo(() => {
    const source = clubFixtures.length > 0
      ? clubFixtures
      : allFixtures.filter((f) => {
          const hId = String(f.homeTeam?._id || f.homeTeam || '');
          const aId = String(f.awayTeam?._id || f.awayTeam || '');
          return hId === String(clubId) || aId === String(clubId);
        });
    return [...source].sort((a, b) => (a.matchday || 999) - (b.matchday || 999));
  }, [clubFixtures, allFixtures, clubId]);

  // Squad sorted & normalized
  const squad = useMemo(() => {
    const raw = team?.squad || team?.players || [];
    return [...raw]
      .filter((p) => p && !p.isDeleted)
      .sort((a, b) => (Number(a.jerseyNumber) || 999) - (Number(b.jerseyNumber) || 999));
  }, [team]);

  // Standings & league rank
  const standingsList = useMemo(() => {
    if (standings.length > 0) return standings;
    return [...teams].sort((a, b) => {
      const ptsDiff = (b.stats?.points || 0) - (a.stats?.points || 0);
      if (ptsDiff !== 0) return ptsDiff;
      const gdDiff = (b.stats?.goalDifference || 0) - (a.stats?.goalDifference || 0);
      if (gdDiff !== 0) return gdDiff;
      return (b.stats?.goalsFor || 0) - (a.stats?.goalsFor || 0);
    });
  }, [standings, teams]);

  const leagueRankIndex = standingsList.findIndex(
    (row) => String(row._id || row.team?._id) === String(clubId)
  );
  const leagueRank = leagueRankIndex >= 0 ? leagueRankIndex + 1 : null;

  // Compute live & analytical performance metrics from fixtures & squad
  const analytics = useMemo(() => {
    const idStr = String(clubId);
    const liveMatch = fixtures.find((f) => f.status?.includes('HALF') || f.status === 'HT');
    const finished = fixtures.filter((f) => f.status === 'FT');
    const upcoming = fixtures.filter((f) => f.status === 'UPCOMING' || f.status === 'RESCHEDULED');
    const postponed = fixtures.filter((f) => f.status === 'POSTPONED');

    const lastMatch = finished.length > 0 ? finished[finished.length - 1] : null;
    const nextMatch = liveMatch || upcoming[0] || postponed[0] || null;

    let homeW = 0, homeD = 0, homeL = 0, homeGF = 0, homeGA = 0;
    let awayW = 0, awayD = 0, awayL = 0, awayGF = 0, awayGA = 0;
    let cleanSheets = 0;
    let biggestWin = null;
    let biggestMargin = -1;

    for (const f of finished) {
      const isHome = String(f.homeTeam?._id || f.homeTeam || '') === idStr;
      const gf = isHome ? (f.homeScore ?? 0) : (f.awayScore ?? 0);
      const ga = isHome ? (f.awayScore ?? 0) : (f.homeScore ?? 0);
      if (ga === 0) cleanSheets++;
      if (isHome) {
        homeGF += gf; homeGA += ga;
        if (gf > ga) homeW++; else if (gf === ga) homeD++; else homeL++;
      } else {
        awayGF += gf; awayGA += ga;
        if (gf > ga) awayW++; else if (gf === ga) awayD++; else awayL++;
      }
      if (gf > ga && (gf - ga) > biggestMargin) {
        biggestMargin = gf - ga;
        const opp = isHome ? (f.awayTeam?.shortCode || f.awayTeam?.name) : (f.homeTeam?.shortCode || f.homeTeam?.name);
        biggestWin = `${gf}-${ga} vs ${opp}`;
      }
    }

    const played = team?.stats?.played ?? finished.length;
    const won = team?.stats?.won ?? (homeW + awayW);
    const drawn = team?.stats?.drawn ?? (homeD + awayD);
    const lost = team?.stats?.lost ?? (homeL + awayL);
    const gfTotal = team?.stats?.goalsFor ?? (homeGF + awayGF);
    const gaTotal = team?.stats?.goalsAgainst ?? (homeGA + awayGA);
    const gdTotal = team?.stats?.goalDifference ?? (gfTotal - gaTotal);
    const points = team?.stats?.points ?? (won * 3 + drawn);

    const winRate = played > 0 ? Math.round((won / played) * 100) : 0;
    const goalsPerGame = played > 0 ? (gfTotal / played).toFixed(2) : '0.00';
    const concededPerGame = played > 0 ? (gaTotal / played).toFixed(2) : '0.00';

    // Squad leaders
    const topScorer = [...squad].sort((a, b) => (b.stats?.goals || 0) - (a.stats?.goals || 0) || (b.stats?.assists || 0) - (a.stats?.assists || 0))[0] || null;
    const topAssister = [...squad].sort((a, b) => (b.stats?.assists || 0) - (a.stats?.assists || 0) || (b.stats?.goals || 0) - (a.stats?.goals || 0))[0] || null;
    const topKeeper = [...squad]
      .filter((p) => normalizePositionGroup(p.position) === 'Goalkeepers')
      .sort((a, b) => (b.stats?.cleanSheets || 0) - (a.stats?.cleanSheets || 0) || (b.stats?.minutesPlayed || 0) - (a.stats?.minutesPlayed || 0))[0] || null;
    const ironman = [...squad].sort((a, b) => (b.stats?.minutesPlayed || 0) - (a.stats?.minutesPlayed || 0) || (b.stats?.matches || 0) - (a.stats?.matches || 0))[0] || null;

    const totalYellows = squad.reduce((acc, p) => acc + (p.stats?.yellowCards || 0), 0);
    const totalReds = squad.reduce((acc, p) => acc + (p.stats?.redCards || 0), 0);
    const ages = squad.map((p) => Number(p.age)).filter((a) => a >= 10 && a <= 35);
    const avgAge = ages.length > 0 ? (ages.reduce((s, a) => s + a, 0) / ages.length).toFixed(1) : null;

    const posCounts = { Goalkeepers: 0, Defenders: 0, Midfielders: 0, Forwards: 0, Squad: 0 };
    for (const p of squad) {
      posCounts[normalizePositionGroup(p.position)]++;
    }

    return {
      liveMatch,
      lastMatch,
      nextMatch,
      finished,
      upcoming,
      postponed,
      played,
      won,
      drawn,
      lost,
      gfTotal,
      gaTotal,
      gdTotal,
      points,
      winRate,
      goalsPerGame,
      concededPerGame,
      cleanSheets,
      biggestWin,
      home: { w: homeW, d: homeD, l: homeL, gf: homeGF, ga: homeGA },
      away: { w: awayW, d: awayD, l: awayL, gf: awayGF, ga: awayGA },
      topScorer: topScorer && (topScorer.stats?.goals || 0) > 0 ? topScorer : null,
      topAssister: topAssister && (topAssister.stats?.assists || 0) > 0 ? topAssister : null,
      topKeeper,
      ironman: ironman && (ironman.stats?.minutesPlayed || 0) > 0 ? ironman : null,
      totalYellows,
      totalReds,
      avgAge,
      posCounts
    };
  }, [clubId, fixtures, squad, team]);

  // Club-related news articles
  const clubNews = useMemo(() => {
    if (!team || !newsArticles.length) return [];
    const nameLower = (team.name || '').toLowerCase();
    const codeLower = (team.shortCode || '').toLowerCase();
    return newsArticles.filter((a) => {
      const hay = `${a.title || ''} ${a.summary || ''} ${a.content || ''} ${a.category || ''}`.toLowerCase();
      return (nameLower && hay.includes(nameLower)) || (codeLower && codeLower.length >= 3 && hay.includes(codeLower));
    }).slice(0, 4);
  }, [team, newsArticles]);

  // Filtered & sorted squad for Squad tab
  const filteredSquad = useMemo(() => {
    const q = squadSearch.trim().toLowerCase();
    let list = squad.filter((p) => {
      const fullName = `${p.firstName || ''} ${p.lastName || ''} ${p.name || ''}`.toLowerCase();
      const matchQ = !q ||
        fullName.includes(q) ||
        String(p.jerseyNumber ?? '').includes(q) ||
        (p.position || '').toLowerCase().includes(q) ||
        (p.subPosition || '').toLowerCase().includes(q);
      const group = normalizePositionGroup(p.position);
      const matchPos = squadPosFilter === 'ALL' || group === squadPosFilter;
      return matchQ && matchPos;
    });

    if (squadSort === 'goals') {
      list = [...list].sort((a, b) => (b.stats?.goals || 0) - (a.stats?.goals || 0) || (b.stats?.assists || 0) - (a.stats?.assists || 0));
    } else if (squadSort === 'assists') {
      list = [...list].sort((a, b) => (b.stats?.assists || 0) - (a.stats?.assists || 0) || (b.stats?.goals || 0) - (a.stats?.goals || 0));
    } else if (squadSort === 'minutes') {
      list = [...list].sort((a, b) => (b.stats?.minutesPlayed || 0) - (a.stats?.minutesPlayed || 0) || (b.stats?.matches || 0) - (a.stats?.matches || 0));
    } else {
      list = [...list].sort((a, b) => (Number(a.jerseyNumber) || 999) - (Number(b.jerseyNumber) || 999));
    }
    return list;
  }, [squad, squadSearch, squadPosFilter, squadSort]);

  // Filtered fixtures for Fixtures tab
  const filteredFixtures = useMemo(() => {
    return fixtures.filter((f) => {
      if (fixtureFilter === 'UPCOMING') return f.status === 'UPCOMING' || f.status === 'RESCHEDULED' || f.status?.includes('HALF') || f.status === 'HT';
      if (fixtureFilter === 'FT') return f.status === 'FT';
      if (fixtureFilter === 'POSTPONED') return f.status === 'POSTPONED' || f.status === 'CANCELLED';
      if (fixtureFilter === 'LEG1') return (f.leg || (Number(f.matchday) > 11 ? 2 : 1)) === 1;
      if (fixtureFilter === 'LEG2') return (f.leg || (Number(f.matchday) > 11 ? 2 : 1)) === 2;
      return true;
    });
  }, [fixtures, fixtureFilter]);

  const handleShareClub = async () => {
    const shareUrl = `${window.location.origin}/clubs/${clubId}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${team?.name || 'Club'} | Skouted Youth League`,
          text: `Follow ${team?.name || 'this club'} — squad, stats, fixtures & live scores on Skouted Youth League.`,
          url: shareUrl
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2200);
      } catch {}
    }
  };

  if (loading && !team) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-[#00E676]" />
        <span className="text-xs font-mono uppercase tracking-wider">Loading Official Club Hub...</span>
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="rounded-3xl bg-[#111520] border border-[#1E2536] p-10 text-center space-y-4">
        <Shield className="w-12 h-12 mx-auto text-slate-600" />
        <h2 className="text-xl font-black text-white">Club Profile Unavailable</h2>
        <p className="text-xs text-slate-400">{error || 'We could not locate this club in the championship directory.'}</p>
        <button
          type="button"
          onClick={onBackToTeams}
          className="px-5 py-2.5 rounded-xl bg-[#00E676] text-black font-extrabold text-xs cursor-pointer"
        >
          ← Back to All Clubs
        </button>
      </div>
    );
  }

  const logoSrc = getMediaUrl(team.logo || team.logoUrl);
  const homeKit = team.homeKitColor || '#00E676';
  const awayKit = team.awayKitColor || '#3B82F6';
  const ground = team.homeGround || team.stadium || 'Lekan Salami Stadium, Ibadan';
  const isFavorite = favoriteTeamIds.includes(team._id);
  const formArr = Array.isArray(team.stats?.form) ? team.stats.form.slice(-5) : [];

  // Mini standings slice around this club's position (top 5 or +/- 2 around club)
  const miniStandings = (() => {
    if (standingsList.length <= 5) return standingsList.map((row, i) => ({ row, rank: i + 1 }));
    let start = Math.max(0, leagueRankIndex - 2);
    if (start + 5 > standingsList.length) start = Math.max(0, standingsList.length - 5);
    return standingsList.slice(start, start + 5).map((row, idx) => ({ row, rank: start + idx + 1 }));
  })();

  const renderMatchRow = (f) => {
    const isHome = String(f.homeTeam?._id || f.homeTeam || '') === String(clubId);
    const isLive = f.status?.includes('HALF') || f.status === 'HT';
    const isFT = f.status === 'FT';
    const isOutstanding = f.status === 'POSTPONED' && !f.date;

    let resultBadge = null;
    if (isFT) {
      const gf = isHome ? (f.homeScore ?? 0) : (f.awayScore ?? 0);
      const ga = isHome ? (f.awayScore ?? 0) : (f.homeScore ?? 0);
      resultBadge = gf > ga ? 'W' : gf === ga ? 'D' : 'L';
    }

    const hLogo = getMediaUrl(f.homeTeam?.logo || f.homeTeam?.logoUrl);
    const aLogo = getMediaUrl(f.awayTeam?.logo || f.awayTeam?.logoUrl);

    return (
      <div
        key={f._id}
        onClick={() => onSelectFixture && onSelectFixture(f)}
        className="group p-3.5 sm:p-4 rounded-2xl bg-[#111521] hover:bg-[#161C2C] border border-[#1E2538] hover:border-[#00E676]/40 transition-all cursor-pointer space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 font-bold">
              Week {f.matchday || 1}
            </span>
            <span className="px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-300 font-bold">
              Leg {f.leg || (Number(f.matchday) > 11 ? 2 : 1)}
            </span>
            <span className={`px-2 py-0.5 rounded font-bold ${isHome ? 'bg-[#00E676]/10 text-[#00E676]' : 'bg-slate-800 text-slate-300'}`}>
              {isHome ? 'HOME' : 'AWAY'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {resultBadge && (
              <span className={`w-5 h-5 rounded-md font-black text-[10px] flex items-center justify-center ${getFormColor(resultBadge)}`}>
                {resultBadge}
              </span>
            )}
            <span className={`px-2 py-0.5 rounded-full font-bold ${
              isLive
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                : isFT
                ? 'bg-slate-800 text-slate-300'
                : f.status === 'POSTPONED'
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'bg-white/5 text-slate-300'
            }`}>
              {isLive ? `${f.minute || 0}' LIVE` : isOutstanding ? 'OUTSTANDING' : f.status}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          {/* Home side */}
          <div className="flex items-center justify-end gap-2 min-w-0">
            <span className={`text-xs sm:text-sm font-bold truncate text-right ${isHome ? 'text-[#00E676]' : 'text-white'}`}>
              {f.homeTeam?.name || 'Home'}
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-black/50 border border-white/10 p-1 flex items-center justify-center shrink-0">
              {hLogo ? <img src={hLogo} alt="" className="w-full h-full object-contain" /> : <Shield className="w-4 h-4 text-slate-500" />}
            </div>
          </div>

          {/* Score / Kickoff */}
          <div className="px-3 py-1.5 rounded-xl bg-[#090B11] border border-white/10 text-center min-w-[74px]">
            {isFT || isLive ? (
              <div className={`font-mono font-black text-sm sm:text-base ${isLive ? 'text-rose-400' : 'text-white'}`}>
                {f.homeScore ?? 0} - {f.awayScore ?? 0}
              </div>
            ) : (
              <div className="font-mono text-[11px] font-bold text-slate-300">
                {f.date ? (f.time || 'TBD') : 'TBD'}
              </div>
            )}
          </div>

          {/* Away side */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-black/50 border border-white/10 p-1 flex items-center justify-center shrink-0">
              {aLogo ? <img src={aLogo} alt="" className="w-full h-full object-contain" /> : <Shield className="w-4 h-4 text-slate-500" />}
            </div>
            <span className={`text-xs sm:text-sm font-bold truncate ${!isHome ? 'text-[#00E676]' : 'text-white'}`}>
              {f.awayTeam?.name || 'Away'}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-1 border-t border-white/5">
          <span className="truncate">
            {f.date ? `📅 ${f.date}${f.time ? ` • ${f.time}` : ''}` : '⏳ Date TBD — Outstanding Fixture'}
          </span>
          <span className="text-[10px] text-[#00E676] opacity-80 group-hover:opacity-100 flex items-center gap-0.5 shrink-0">
            <span>Match Center</span>
            <ChevronRight className="w-3 h-3" />
          </span>
        </div>
      </div>
    );
  };

  const renderPlayerCard = (p, idx) => {
    const photoSrc = getMediaUrl(p.photoUrl || p.photo);
    const group = normalizePositionGroup(p.position);
    const fullName = p.name || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Player';
    const isCaptain = (p.role || '').toLowerCase().includes('captain') ||
      (Array.isArray(p.roles) && p.roles.some((r) => String(r).toLowerCase().includes('captain')));
    const isGK = group === 'Goalkeepers';

    return (
      <div
        key={p._id || idx}
        onClick={() => onSelectPlayer && onSelectPlayer({ ...p, team })}
        className="group relative rounded-2xl bg-[#111521] hover:bg-[#161C2D] border border-[#1E2538] hover:border-[#00E676]/50 p-3.5 transition-all cursor-pointer shadow-lg hover:shadow-[#00E676]/5 flex flex-col justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          {/* Player Avatar + Jersey Overlay */}
          <div className="relative shrink-0">
            <div className="w-14 h-14 rounded-2xl bg-[#090C13] border border-white/10 overflow-hidden flex items-center justify-center">
              {photoSrc ? (
                <img
                  src={photoSrc}
                  alt={fullName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <span className="font-mono font-black text-lg text-[#00E676]/70">
                  #{p.jerseyNumber ?? '?'}
                </span>
              )}
            </div>
            <span className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded-lg bg-[#0D111A] border border-[#00E676]/50 text-[#00E676] font-mono font-black text-[10px] shadow">
              #{p.jerseyNumber ?? '?'}
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`px-2 py-0.5 rounded-md border text-[9px] font-mono font-bold uppercase ${getPositionBadgeColor(group)}`}>
                {p.subPosition ? p.subPosition.split(' ')[0] : (p.position || 'MID')}
              </span>
              {isCaptain && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-black font-black text-[9px] uppercase">
                  C
                </span>
              )}
            </div>
            <h4 className="font-bold text-sm text-white group-hover:text-[#00E676] transition-colors truncate">
              {fullName}
            </h4>
            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono flex-wrap">
              {p.age ? <span>{p.age} yrs</span> : null}
              {p.preferredFoot ? <span>• {p.preferredFoot} foot</span> : null}
              {p.heightCm ? <span>• {p.heightCm}cm</span> : null}
            </div>
          </div>

          <Eye className="w-4 h-4 text-slate-600 group-hover:text-[#00E676] transition-colors shrink-0 self-start" />
        </div>

        {/* Player Live Season Stat Strip */}
        <div className="grid grid-cols-4 gap-1.5 pt-2.5 border-t border-white/5 text-center font-mono">
          <div className="rounded-lg bg-black/30 py-1.5 px-1">
            <div className="text-[9px] text-slate-500 uppercase">MP</div>
            <div className="text-xs font-extrabold text-white">{p.stats?.matches || 0}</div>
          </div>
          {isGK ? (
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 py-1.5 px-1">
              <div className="text-[9px] text-amber-300 uppercase">CS</div>
              <div className="text-xs font-extrabold text-amber-300">{p.stats?.cleanSheets || 0}</div>
            </div>
          ) : (
            <div className="rounded-lg bg-[#00E676]/10 border border-[#00E676]/20 py-1.5 px-1">
              <div className="text-[9px] text-[#00E676] uppercase">Goals</div>
              <div className="text-xs font-extrabold text-[#00E676]">{p.stats?.goals || 0}</div>
            </div>
          )}
          <div className="rounded-lg bg-sky-500/10 border border-sky-500/20 py-1.5 px-1">
            <div className="text-[9px] text-sky-300 uppercase">Ast</div>
            <div className="text-xs font-extrabold text-sky-300">{p.stats?.assists || 0}</div>
          </div>
          <div className="rounded-lg bg-black/30 py-1.5 px-1">
            <div className="text-[9px] text-slate-500 uppercase">Min</div>
            <div className="text-xs font-extrabold text-slate-200">{p.stats?.minutesPlayed || 0}'</div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-14">

      {/* 1. Top Breadcrumb & Quick Actions */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={onBackToTeams}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 hover:text-white transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All League Clubs</span>
        </button>

        {teams.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase text-slate-500 hidden sm:inline">Switch Club:</span>
            <select
              value={team._id}
              onChange={(e) => {
                const next = teams.find((t) => String(t._id) === e.target.value);
                if (next && onSelectClub) onSelectClub(next);
              }}
              className="bg-[#111521] border border-[#23293A] rounded-xl px-3 py-1.5 text-xs text-white font-semibold focus:outline-none focus:border-[#00E676] cursor-pointer"
            >
              {teams.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.shortCode} — {t.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 2. Broadcast Club Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#131826] via-[#0E121D] to-[#090C12] border border-[#232A3E] shadow-2xl">
        {/* Dynamic Club Kit Ambient Glow */}
        <div
          className="absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ backgroundColor: homeKit }}
        />
        <div
          className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-10 pointer-events-none"
          style={{ backgroundColor: awayKit }}
        />

        <div className="relative z-10 p-5 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Club Identity */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 min-w-0">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-black/60 border border-white/15 p-2.5 flex items-center justify-center shadow-2xl shrink-0">
                {logoSrc ? (
                  <img src={logoSrc} alt={team.name} className="w-full h-full object-contain drop-shadow" />
                ) : (
                  <Shield className="w-11 h-11 text-[#00E676]" />
                )}
                {leagueRank && (
                  <span
                    className={`absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-[10px] font-mono font-black shadow-lg border ${
                      leagueRank === 1
                        ? 'bg-amber-400 text-black border-amber-200'
                        : leagueRank <= 4
                        ? 'bg-[#00E676] text-black border-[#00E676]'
                        : 'bg-[#181E2E] text-white border-white/20'
                    }`}
                  >
                    #{leagueRank}
                  </span>
                )}
              </div>

              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#00E676]/15 border border-[#00E676]/35 text-[#00E676] text-[10px] font-mono font-extrabold uppercase tracking-wider flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Official League Club</span>
                  </span>
                  {team.shortCode && (
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white text-[10px] font-mono font-bold">
                      {team.shortCode}
                    </span>
                  )}
                  {leagueRank === 1 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold flex items-center gap-1">
                      <Trophy className="w-3 h-3" />
                      <span>League Leader</span>
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black font-display text-white tracking-tight leading-tight">
                  {team.name}
                </h1>

                <div className="flex items-center gap-x-4 gap-y-1.5 flex-wrap text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#00E676]" />
                    <span className="text-slate-400">Manager:</span>
                    <strong className="text-white">{team.managerName || 'Official Staff'}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#00E676]" />
                    <span>{ground}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Shirt className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-400">Kits:</span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-3.5 h-3.5 rounded-full border border-white/40 inline-block" style={{ backgroundColor: homeKit }} title="Home Kit Color" />
                      <span className="w-3.5 h-3.5 rounded-full border border-white/40 inline-block" style={{ backgroundColor: awayKit }} title="Away Kit Color" />
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Fan & Scout Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(team._id)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer ${
                    isFavorite
                      ? 'bg-amber-400 text-black border-amber-300 shadow-lg shadow-amber-400/20'
                      : 'bg-white/5 hover:bg-white/10 text-white border-white/15'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-black' : ''}`} />
                  <span>{isFavorite ? 'Following' : 'Follow Club'}</span>
                </button>
              )}

              {onOpenClubAlerts && (
                <button
                  type="button"
                  onClick={() => onOpenClubAlerts(team._id)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#00E676] hover:bg-[#00c968] text-black font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-[#00E676]/25 transition-all cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Match Alerts</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleShareClub}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                title="Share club profile link"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-[#00E676]" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied!' : 'Share'}</span>
              </button>
            </div>
          </div>

          {/* Season KPI Metrics Bar + Recent Form */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 pt-4 border-t border-white/10">
            <div className="rounded-2xl bg-black/35 border border-white/5 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Position</div>
              <div className="text-xl font-black font-mono text-white mt-0.5">
                {leagueRank ? `#${leagueRank}` : '—'}
                <span className="text-[11px] text-slate-500 font-normal">/{standingsList.length || 11}</span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#00E676]/10 border border-[#00E676]/25 p-3">
              <div className="text-[10px] font-mono uppercase text-[#00E676]">Points</div>
              <div className="text-xl font-black font-mono text-[#00E676] mt-0.5">{analytics.points}</div>
            </div>

            <div className="rounded-2xl bg-black/35 border border-white/5 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Record (W-D-L)</div>
              <div className="text-lg font-black font-mono text-white mt-0.5">
                {analytics.won}-{analytics.drawn}-{analytics.lost}
              </div>
            </div>

            <div className="rounded-2xl bg-black/35 border border-white/5 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Goals (GF / GA)</div>
              <div className="text-lg font-black font-mono text-white mt-0.5">
                {analytics.gfTotal} <span className="text-slate-500 text-xs">/</span> {analytics.gaTotal}
              </div>
            </div>

            <div className="rounded-2xl bg-black/35 border border-white/5 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Goal Diff</div>
              <div className={`text-xl font-black font-mono mt-0.5 ${analytics.gdTotal > 0 ? 'text-[#00E676]' : analytics.gdTotal < 0 ? 'text-rose-400' : 'text-white'}`}>
                {analytics.gdTotal > 0 ? `+${analytics.gdTotal}` : analytics.gdTotal}
              </div>
            </div>

            <div className="rounded-2xl bg-black/35 border border-white/5 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Squad Size</div>
              <div className="text-xl font-black font-mono text-white mt-0.5">
                {squad.length}<span className="text-[11px] text-slate-500 font-normal">/35</span>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-3 lg:col-span-1 rounded-2xl bg-black/35 border border-white/5 p-3 flex flex-col justify-between">
              <div className="text-[10px] font-mono uppercase text-slate-400">Last 5 Form</div>
              <div className="flex items-center gap-1 mt-1.5">
                {formArr.length > 0 ? (
                  formArr.map((res, i) => (
                    <span key={i} className={`w-6 h-6 rounded-md text-[11px] font-mono font-black flex items-center justify-center ${getFormColor(res)}`}>
                      {res}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 font-mono">No matches yet</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Club Hub Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-[#1E2538]">
        {[
          { id: 'overview', label: 'Overview', icon: Sparkles },
          { id: 'squad', label: `Squad (${squad.length})`, icon: Users },
          { id: 'fixtures', label: `Fixtures & Results (${fixtures.length})`, icon: Calendar },
          { id: 'stats', label: 'Stats & Club Info', icon: BarChart3 }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-4 py-2 rounded-t-xl text-xs font-extrabold whitespace-nowrap flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                active
                  ? 'border-[#00E676] text-[#00E676] bg-[#00E676]/10'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: CLUB OVERVIEW */}
      {/* ========================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Next Match & Last Result Spotlight */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Next / Live Match */}
            <div className="rounded-3xl bg-[#111521] border border-[#1E2538] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#00E676]" />
                  <span>{analytics.liveMatch ? 'Live Match Now' : 'Next Scheduled Match'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('fixtures')}
                  className="text-[11px] font-bold text-[#00E676] hover:underline cursor-pointer"
                >
                  Full Schedule →
                </button>
              </div>
              {analytics.nextMatch ? (
                renderMatchRow(analytics.nextMatch)
              ) : (
                <div className="p-6 text-center rounded-2xl bg-black/30 text-xs text-slate-500">
                  No upcoming fixtures scheduled.
                </div>
              )}
            </div>

            {/* Last Match Result */}
            <div className="rounded-3xl bg-[#111521] border border-[#1E2538] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                  <Activity className="w-4 h-4 text-sky-400" />
                  <span>Latest Match Result</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFixtureFilter('FT');
                    setActiveTab('fixtures');
                  }}
                  className="text-[11px] font-bold text-sky-400 hover:underline cursor-pointer"
                >
                  All Results ({analytics.finished.length}) →
                </button>
              </div>
              {analytics.lastMatch ? (
                renderMatchRow(analytics.lastMatch)
              ) : (
                <div className="p-6 text-center rounded-2xl bg-black/30 text-xs text-slate-500">
                  No completed matches recorded yet.
                </div>
              )}
            </div>
          </div>

          {/* Club Key Performers */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-[#00E676]" />
                <span>Club Key Performers</span>
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('squad')}
                className="text-xs font-bold text-[#00E676] hover:underline cursor-pointer"
              >
                Full Squad ({squad.length}) →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  label: 'Club Top Scorer',
                  player: analytics.topScorer,
                  metric: analytics.topScorer ? `${analytics.topScorer.stats?.goals || 0} Goals` : '—',
                  sub: analytics.topScorer ? `${analytics.topScorer.stats?.matches || 0} matches` : 'No goals yet',
                  accent: 'text-[#00E676] border-[#00E676]/30 bg-[#00E676]/5'
                },
                {
                  label: 'Top Playmaker',
                  player: analytics.topAssister,
                  metric: analytics.topAssister ? `${analytics.topAssister.stats?.assists || 0} Assists` : '—',
                  sub: analytics.topAssister ? `${analytics.topAssister.stats?.matches || 0} matches` : 'No assists yet',
                  accent: 'text-sky-300 border-sky-500/30 bg-sky-500/5'
                },
                {
                  label: 'Clean Sheet Wall',
                  player: analytics.topKeeper,
                  metric: analytics.topKeeper ? `${analytics.topKeeper.stats?.cleanSheets || 0} CS` : '—',
                  sub: analytics.topKeeper ? `${analytics.topKeeper.stats?.matches || 0} apps • GK` : 'No GK recorded',
                  accent: 'text-amber-300 border-amber-500/30 bg-amber-500/5'
                },
                {
                  label: 'Most Minutes',
                  player: analytics.ironman,
                  metric: analytics.ironman ? `${analytics.ironman.stats?.minutesPlayed || 0}'` : '—',
                  sub: analytics.ironman ? `${analytics.ironman.stats?.matches || 0} appearances` : 'Season opening',
                  accent: 'text-purple-300 border-purple-500/30 bg-purple-500/5'
                }
              ].map((card, i) => {
                const p = card.player;
                const pPhoto = p ? getMediaUrl(p.photoUrl || p.photo) : '';
                const pName = p ? (p.name || `${p.firstName || ''} ${p.lastName || ''}`.trim()) : 'Awaiting Stats';
                return (
                  <div
                    key={i}
                    onClick={() => p && onSelectPlayer && onSelectPlayer({ ...p, team })}
                    className={`rounded-2xl border p-4 transition-all ${card.accent} ${p ? 'cursor-pointer hover:scale-[1.01]' : 'opacity-70'}`}
                  >
                    <div className="text-[10px] font-mono uppercase font-bold tracking-wider opacity-85">
                      {card.label}
                    </div>
                    <div className="flex items-center gap-3 mt-3">
                      <div className="w-11 h-11 rounded-xl bg-black/50 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                        {pPhoto ? (
                          <img src={pPhoto} alt={pName} className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-mono font-black text-xs text-slate-400">
                            {p ? `#${p.jerseyNumber ?? '?'}` : '—'}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-xs text-white truncate">{pName}</div>
                        <div className="text-base font-black font-mono leading-tight mt-0.5">{card.metric}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{card.sub}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Analytics + Mini Standings Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Performance Breakdown */}
            <div className="lg:col-span-7 rounded-3xl bg-[#111521] border border-[#1E2538] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2 uppercase tracking-wider">
                  <Target className="w-4 h-4 text-[#00E676]" />
                  <span>Season Performance Split</span>
                </h3>
                {analytics.biggestWin && (
                  <span className="text-[10px] font-mono text-[#00E676] bg-[#00E676]/10 border border-[#00E676]/25 px-2.5 py-0.5 rounded-full">
                    Best Win: {analytics.biggestWin}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center font-mono">
                <div className="rounded-2xl bg-black/35 border border-white/5 p-3">
                  <div className="text-[10px] text-slate-400 uppercase">Win Rate</div>
                  <div className="text-lg font-black text-[#00E676] mt-0.5">{analytics.winRate}%</div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/5 p-3">
                  <div className="text-[10px] text-slate-400 uppercase">Goals / Game</div>
                  <div className="text-lg font-black text-white mt-0.5">{analytics.goalsPerGame}</div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/5 p-3">
                  <div className="text-[10px] text-slate-400 uppercase">Conceded / G</div>
                  <div className="text-lg font-black text-white mt-0.5">{analytics.concededPerGame}</div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/5 p-3">
                  <div className="text-[10px] text-slate-400 uppercase">Clean Sheets</div>
                  <div className="text-lg font-black text-amber-300 mt-0.5">{analytics.cleanSheets}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-2xl bg-[#0A0D15] border border-white/5 p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[#00E676] font-bold">Home Record</div>
                    <div className="text-base font-black font-mono text-white mt-0.5">
                      {analytics.home.w}W - {analytics.home.d}D - {analytics.home.l}L
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs text-slate-400">
                    <div>GF <strong className="text-white">{analytics.home.gf}</strong></div>
                    <div>GA <strong className="text-white">{analytics.home.ga}</strong></div>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0A0D15] border border-white/5 p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono uppercase text-sky-400 font-bold">Away Record</div>
                    <div className="text-base font-black font-mono text-white mt-0.5">
                      {analytics.away.w}W - {analytics.away.d}D - {analytics.away.l}L
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs text-slate-400">
                    <div>GF <strong className="text-white">{analytics.away.gf}</strong></div>
                    <div>GA <strong className="text-white">{analytics.away.ga}</strong></div>
                  </div>
                </div>
              </div>
            </div>

            {/* League Table Context */}
            <div className="lg:col-span-5 rounded-3xl bg-[#111521] border border-[#1E2538] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2 uppercase tracking-wider">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>Table Position</span>
                </h3>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/table')}
                    className="text-[11px] font-bold text-[#00E676] hover:underline cursor-pointer"
                  >
                    Full Table →
                  </button>
                )}
              </div>

              <div className="divide-y divide-white/5 text-xs">
                {miniStandings.map(({ row, rank }) => {
                  const rowId = String(row._id || row.team?._id);
                  const isCurrent = rowId === String(clubId);
                  const rowLogo = getMediaUrl(row.logo || row.team?.logo);
                  const rowName = row.name || row.team?.name;
                  const rowCode = row.shortCode || row.team?.shortCode;
                  const s = row.stats || row;
                  return (
                    <div
                      key={rowId}
                      onClick={() => !isCurrent && onSelectClub && onSelectClub(row)}
                      className={`py-2.5 px-2.5 flex items-center justify-between gap-2 rounded-xl transition-colors ${
                        isCurrent
                          ? 'bg-[#00E676]/15 border border-[#00E676]/35'
                          : 'hover:bg-white/5 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-5 text-center font-mono font-black ${rank === 1 ? 'text-amber-400' : isCurrent ? 'text-[#00E676]' : 'text-slate-400'}`}>
                          {rank}
                        </span>
                        <div className="w-6 h-6 rounded-md bg-black/50 p-0.5 flex items-center justify-center shrink-0">
                          {rowLogo ? <img src={rowLogo} alt="" className="w-full h-full object-contain" /> : <Shield className="w-3.5 h-3.5 text-slate-500" />}
                        </div>
                        <span className={`truncate font-bold ${isCurrent ? 'text-[#00E676]' : 'text-white'}`}>
                          {rowName || rowCode}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono shrink-0 text-[11px]">
                        <span className="text-slate-400">P{s.played ?? 0}</span>
                        <span className="text-slate-400 w-7 text-right">
                          {(s.goalDifference ?? 0) > 0 ? `+${s.goalDifference}` : (s.goalDifference ?? 0)}
                        </span>
                        <span className="font-black text-white w-6 text-right">{s.points ?? 0}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Squad Preview Strip */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-[#00E676]" />
                <span>Registered Squad Preview</span>
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('squad')}
                className="px-3.5 py-1.5 rounded-xl bg-[#00E676]/15 hover:bg-[#00E676]/25 border border-[#00E676]/30 text-[#00E676] text-xs font-extrabold cursor-pointer transition-all"
              >
                View All {squad.length} Players →
              </button>
            </div>

            {squad.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-[#111521] border border-[#1E2538] text-slate-400 text-xs">
                Official squad registration in progress.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {squad.slice(0, 6).map((p, idx) => renderPlayerCard(p, idx))}
              </div>
            )}
          </div>

          {/* Related Club News (when available) */}
          {clubNews.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-[#00E676]" />
                <span>Club News &amp; Coverage</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {clubNews.map((article) => (
                  <div
                    key={article._id}
                    onClick={() => onSelectNews && onSelectNews(article)}
                    className="p-4 rounded-2xl bg-[#111521] hover:bg-[#161C2D] border border-[#1E2538] hover:border-[#00E676]/40 cursor-pointer transition-all space-y-1.5"
                  >
                    <div className="text-[10px] font-mono text-[#00E676] uppercase font-bold">
                      {article.category || 'Match Report'}
                    </div>
                    <h4 className="font-bold text-sm text-white line-clamp-2">{article.title}</h4>
                    {article.summary && (
                      <p className="text-xs text-slate-400 line-clamp-2">{article.summary}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: FULL SQUAD ROSTER */}
      {/* ========================================================= */}
      {activeTab === 'squad' && (
        <div className="space-y-5">
          {/* Search + Position Filter + Sort Controls */}
          <div className="rounded-2xl bg-[#111521] border border-[#1E2538] p-3.5 sm:p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="relative sm:col-span-8">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={squadSearch}
                  onChange={(e) => setSquadSearch(e.target.value)}
                  placeholder="Search player by name, #jersey number, or position..."
                  className="w-full min-h-[42px] bg-[#090B11] border border-[#23293A] rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00E676]"
                />
              </div>
              <select
                value={squadSort}
                onChange={(e) => setSquadSort(e.target.value)}
                className="sm:col-span-4 min-h-[42px] bg-[#090B11] border border-[#23293A] rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:border-[#00E676]"
              >
                <option value="jersey">Sort: Jersey Number (#)</option>
                <option value="goals">Sort: Top Goal Scorers</option>
                <option value="assists">Sort: Most Assists</option>
                <option value="minutes">Sort: Most Minutes Played</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'ALL', label: `All (${squad.length})` },
                { id: 'Goalkeepers', label: `Goalkeepers (${analytics.posCounts.Goalkeepers})` },
                { id: 'Defenders', label: `Defenders (${analytics.posCounts.Defenders})` },
                { id: 'Midfielders', label: `Midfielders (${analytics.posCounts.Midfielders})` },
                { id: 'Forwards', label: `Forwards (${analytics.posCounts.Forwards})` }
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setSquadPosFilter(pill.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                    squadPosFilter === pill.id
                      ? 'bg-[#00E676] border-[#00E676] text-black'
                      : 'bg-[#090B11] border-[#22283A] text-slate-300 hover:text-white'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {filteredSquad.length === 0 ? (
            <div className="p-10 text-center rounded-3xl bg-[#111521] border border-[#1E2538] text-xs text-slate-400">
              No players match your search or position filter.
            </div>
          ) : squadPosFilter === 'ALL' && squadSort === 'jersey' && !squadSearch.trim() ? (
            /* Grouped by Position for Pro Club Roster presentation */
            <div className="space-y-6">
              {POSITION_ORDER.map((group) => {
                const groupPlayers = filteredSquad.filter((p) => normalizePositionGroup(p.position) === group);
                if (groupPlayers.length === 0) return null;
                return (
                  <div key={group} className="space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-white/5">
                      <span className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-mono font-extrabold uppercase ${getPositionBadgeColor(group)}`}>
                        {group}
                      </span>
                      <span className="text-xs font-mono text-slate-500">{groupPlayers.length} players</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {groupPlayers.map((p, idx) => renderPlayerCard(p, idx))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredSquad.map((p, idx) => renderPlayerCard(p, idx))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: FIXTURES & RESULTS */}
      {/* ========================================================= */}
      {activeTab === 'fixtures' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'ALL', label: `All (${fixtures.length})` },
              { id: 'UPCOMING', label: `Upcoming (${analytics.upcoming.length + (analytics.liveMatch ? 1 : 0)})` },
              { id: 'FT', label: `Results (${analytics.finished.length})` },
              { id: 'POSTPONED', label: `Outstanding (${analytics.postponed.length})` },
              { id: 'LEG1', label: 'Leg 1' },
              { id: 'LEG2', label: 'Leg 2' }
            ].map((fTab) => (
              <button
                key={fTab.id}
                type="button"
                onClick={() => setFixtureFilter(fTab.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  fixtureFilter === fTab.id
                    ? 'bg-[#00E676] border-[#00E676] text-black'
                    : 'bg-[#111521] border-[#1E2538] text-slate-300 hover:text-white'
                }`}
              >
                {fTab.label}
              </button>
            ))}
          </div>

          {filteredFixtures.length === 0 ? (
            <div className="p-10 text-center rounded-3xl bg-[#111521] border border-[#1E2538] text-xs text-slate-400">
              No fixtures found in this category.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {filteredFixtures.map((f) => renderMatchRow(f))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: DEEP STATS & CLUB DOSSIER */}
      {/* ========================================================= */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          {/* Club Dossier + Squad Composition */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-3xl bg-[#111521] border border-[#1E2538] p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#00E676]" />
                <span>Official Club Dossier</span>
              </h3>
              <div className="divide-y divide-white/5 text-xs">
                {[
                  ['Official Name', team.name],
                  ['Short Code', team.shortCode || '—'],
                  ['Head Coach / Manager', team.managerName || 'Official Staff'],
                  ['Home Ground', ground],
                  ['League Status', team.status || 'Verified'],
                  ['Registered Squad', `${squad.length} / 35 Players`],
                  ['Average Squad Age', analytics.avgAge ? `${analytics.avgAge} years` : 'U-19'],
                  ['Squad Discipline', `${analytics.totalYellows} Yellow • ${analytics.totalReds} Red`]
                ].map(([label, value], i) => (
                  <div key={i} className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-400">{label}</span>
                    <span className="font-bold text-white text-right">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-[#111521] border border-[#1E2538] p-5 space-y-4">
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#00E676]" />
                <span>Squad Depth by Position</span>
              </h3>
              <div className="space-y-3">
                {['Goalkeepers', 'Defenders', 'Midfielders', 'Forwards'].map((group) => {
                  const count = analytics.posCounts[group] || 0;
                  const pct = squad.length > 0 ? Math.round((count / squad.length) * 100) : 0;
                  const barColor =
                    group === 'Goalkeepers' ? 'bg-amber-400'
                    : group === 'Defenders' ? 'bg-sky-400'
                    : group === 'Midfielders' ? 'bg-[#00E676]'
                    : 'bg-rose-400';
                  return (
                    <div key={group} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-300 font-bold">{group}</span>
                        <span className="text-slate-400">{count} ({pct}%)</span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-black/50 overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Official Kit Swatches */}
              <div className="pt-3 border-t border-white/5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-black/35 border border-white/5 p-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl border border-white/25 shadow-inner shrink-0" style={{ backgroundColor: homeKit }} />
                  <div>
                    <div className="text-[10px] font-mono uppercase text-slate-400">Home Kit</div>
                    <div className="text-xs font-mono font-bold text-white uppercase">{homeKit}</div>
                  </div>
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/5 p-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl border border-white/25 shadow-inner shrink-0" style={{ backgroundColor: awayKit }} />
                  <div>
                    <div className="text-[10px] font-mono uppercase text-slate-400">Away Kit</div>
                    <div className="text-xs font-mono font-bold text-white uppercase">{awayKit}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Club Player Statistics Table */}
          <div className="rounded-3xl bg-[#111521] border border-[#1E2538] p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#FFB800]" />
              <span>Season Player Contributions</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] font-mono uppercase text-slate-400">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 px-2">Pos</th>
                    <th className="py-2 px-2 text-center">MP</th>
                    <th className="py-2 px-2 text-center text-[#00E676]">G</th>
                    <th className="py-2 px-2 text-center text-sky-300">A</th>
                    <th className="py-2 px-2 text-center text-amber-300">CS</th>
                    <th className="py-2 px-2 text-center">YC</th>
                    <th className="py-2 px-2 text-center">RC</th>
                    <th className="py-2 pl-2 text-right">MIN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  {[...squad]
                    .sort((a, b) =>
                      ((b.stats?.goals || 0) + (b.stats?.assists || 0)) - ((a.stats?.goals || 0) + (a.stats?.assists || 0)) ||
                      (b.stats?.minutesPlayed || 0) - (a.stats?.minutesPlayed || 0)
                    )
                    .map((p) => (
                      <tr
                        key={p._id}
                        onClick={() => onSelectPlayer && onSelectPlayer({ ...p, team })}
                        className="hover:bg-white/5 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 pr-3 text-[#00E676] font-bold">#{p.jerseyNumber ?? '?'}</td>
                        <td className="py-2.5 pr-3 font-sans font-bold text-white whitespace-nowrap">
                          {p.name || `${p.firstName || ''} ${p.lastName || ''}`.trim()}
                        </td>
                        <td className="py-2.5 px-2 text-slate-400">{p.subPosition ? p.subPosition.split(' ')[0] : (p.position || '—')}</td>
                        <td className="py-2.5 px-2 text-center text-slate-200">{p.stats?.matches || 0}</td>
                        <td className="py-2.5 px-2 text-center font-black text-[#00E676]">{p.stats?.goals || 0}</td>
                        <td className="py-2.5 px-2 text-center font-black text-sky-300">{p.stats?.assists || 0}</td>
                        <td className="py-2.5 px-2 text-center text-amber-300">{p.stats?.cleanSheets || 0}</td>
                        <td className="py-2.5 px-2 text-center text-yellow-400">{p.stats?.yellowCards || 0}</td>
                        <td className="py-2.5 px-2 text-center text-rose-400">{p.stats?.redCards || 0}</td>
                        <td className="py-2.5 pl-2 text-right text-slate-300">{p.stats?.minutesPlayed || 0}'</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. Explore Other League Clubs Strip */}
      {teams.length > 1 && (
        <section className="pt-4 border-t border-white/5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
              Explore Other Championship Clubs
            </h3>
            <button
              type="button"
              onClick={onBackToTeams}
              className="text-xs font-bold text-[#00E676] hover:underline cursor-pointer"
            >
              View All Clubs →
            </button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {teams
              .filter((t) => String(t._id) !== String(clubId))
              .map((other) => {
                const oLogo = getMediaUrl(other.logo || other.logoUrl);
                return (
                  <button
                    key={other._id}
                    type="button"
                    onClick={() => onSelectClub && onSelectClub(other)}
                    className="min-h-[44px] px-3 py-2 rounded-2xl bg-[#111521] hover:bg-[#171E30] border border-[#1E2538] hover:border-[#00E676]/40 flex items-center gap-2 shrink-0 transition-all cursor-pointer"
                  >
                    <div className="w-6 h-6 rounded-md bg-black/40 p-0.5 flex items-center justify-center shrink-0">
                      {oLogo ? <img src={oLogo} alt="" className="w-full h-full object-contain" /> : <Shield className="w-3.5 h-3.5 text-slate-500" />}
                    </div>
                    <span className="text-xs font-bold text-slate-200 whitespace-nowrap">{other.shortCode || other.name}</span>
                  </button>
                );
              })}
          </div>
        </section>
      )}
    </div>
  );
}
