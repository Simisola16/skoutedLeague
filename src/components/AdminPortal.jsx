import React, { useState, useEffect, useRef } from 'react';
import {
  Shield,
  ShieldCheck,
  Sparkles,
  Wand2,
  Zap,
  CalendarDays,
  Settings2,
  Layers,
  Lock,
  Radio,
  Calendar,
  Users,
  Trophy,
  ArrowRight,
  LogOut,
  Plus,
  Minus,
  AlertTriangle,
  Check,
  Flame,
  Clock,
  Trash2,
  RotateCcw,
  RefreshCw,
  ExternalLink,
  LogIn,
  KeyRound,
  ChevronRight,
  AlertCircle,
  Search,
  Filter,
  Eye,
  Edit2,
  Printer,
  Mail,
  UserCheck,
  UserX,
  X,
  User,
  CheckCircle2,
  XCircle,
  Send,
  FileText,
  ArrowRightLeft,
  Newspaper,
  LayoutDashboard,
  BarChart3,
  Menu,
  ChevronLeft,
  Camera,
  Image,
  FolderKanban,
  Sliders,
  ChevronDown,
  Download,
  Share2,
  Play,
  Pause
} from 'lucide-react';
import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';
import leagueLogoAsset from '../assets/logo.png';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import socket from '../services/socket';
import PlayerDetailModal from './PlayerDetailModal';
import PlayerFormModal from './PlayerFormModal';
import AdminMediaManager from './AdminMediaManager';
import AdminSocialManager from './AdminSocialManager';
import { SocialIcon } from './SocialIcons';
import { SOCIAL_LINKS } from '../constants/socialLinks';
import Pagination from './Pagination';

export default function AdminPortal({ onExit }) {
  const [adminUser, setAdminUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Social media links state in settings
  const [socialInputs, setSocialInputs] = useState({
    facebook: SOCIAL_LINKS.facebook.url,
    instagram: SOCIAL_LINKS.instagram.url,
    youtube: SOCIAL_LINKS.youtube.url
  });

  // Active Admin View Tab: 'overview' | 'teams' | 'squads' | 'fixtures' | 'operator' | 'social' | 'media' | 'settings'
  const [adminTab, setAdminTab] = useState(() => {
    if (typeof window !== 'undefined' && window.location.pathname.includes('/social')) {
      return 'social';
    }
    return 'overview';
  });

  // Executive Responsive Layout & Overview Metric Stats
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isSyncingMobile, setIsSyncingMobile] = useState(false);
  const [showManualFixtureForm, setShowManualFixtureForm] = useState(false);
  const [adminFixtureSearch, setAdminFixtureSearch] = useState('');
  const [adminFixtureClubFilter, setAdminFixtureClubFilter] = useState('ALL');
  const [adminFixtureOpponentFilter, setAdminFixtureOpponentFilter] = useState('ALL');
  const [adminFixtureStatusFilter, setAdminFixtureStatusFilter] = useState('ALL');
  const [adminFixtureWeekFilter, setAdminFixtureWeekFilter] = useState('ALL');
  const [adminFixtureLegFilter, setAdminFixtureLegFilter] = useState('ALL');
  const [operatorFixtureSearch, setOperatorFixtureSearch] = useState('');
  const [adminStats, setAdminStats] = useState({
    teamsCount: 0,
    pendingTeamsCount: 0,
    approvedTeamsCount: 0,
    playersCount: 0,
    fixturesCount: 0,
    liveFixturesCount: 0,
    mediaCount: 0
  });

  // Scroll smoothly to top when switching admin workspaces on mobile
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [adminTab]);

  // Control Panel Pagination States
  const [adminFixturesPage, setAdminFixturesPage] = useState(1);
  const ADMIN_FIXTURES_PER_PAGE = 10;
  const [adminTeamsPage, setAdminTeamsPage] = useState(1);
  const ADMIN_TEAMS_PER_PAGE = 8;
  const [adminRosterPage, setAdminRosterPage] = useState(1);
  const ADMIN_ROSTER_PER_PAGE = 8;
  const [trashTeamsPage, setTrashTeamsPage] = useState(1);
  const [trashFixturesPage, setTrashFixturesPage] = useState(1);
  const [trashPlayersPage, setTrashPlayersPage] = useState(1);
  const TRASH_PER_PAGE = 9;

  // League Settings & Transfer Window State
  const [leagueSettings, setLeagueSettings] = useState(null);
  const [settingsUpdating, setSettingsUpdating] = useState(false);
  const [broadcastLoading, setBroadcastLoading] = useState(false);
  const [transferWindowClosingDate, setTransferWindowClosingDate] = useState('');

  // Data
  const [fixtures, setFixtures] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedFixtureId, setSelectedFixtureId] = useState('');

  // Admin Teams & Squad Explorer State
  const [adminTeams, setAdminTeams] = useState([]);
  const [adminTeamsLoading, setAdminTeamsLoading] = useState(false);
  const [teamSearch, setTeamSearch] = useState('');
  const [teamStatusFilter, setTeamStatusFilter] = useState('All'); // 'All' | 'pending' | 'approved' | 'rejected'
  const [verifyingTeamId, setVerifyingTeamId] = useState('');
  const [teamVerificationToast, setTeamVerificationToast] = useState(null);
  const [rejectingTeam, setRejectingTeam] = useState(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');
  const [rejectLoading, setRejectLoading] = useState(false);

  // Lock Team State
  const [lockingTeam, setLockingTeam] = useState(null);
  const [lockLoading, setLockLoading] = useState(false);

  // Trash & Recovery State
  const [trashData, setTrashData] = useState({
    teams: [],
    fixtures: [],
    players: [],
    counts: { teams: 0, fixtures: 0, players: 0, total: 0 }
  });
  const [trashLoading, setTrashLoading] = useState(false);
  const [trashCategoryFilter, setTrashCategoryFilter] = useState('all'); // 'all' | 'teams' | 'fixtures' | 'players'
  const [deletingTeam, setDeletingTeam] = useState(null);
  const [deletingTeamLoading, setDeletingTeamLoading] = useState(false);
  const [permanentDeleteItem, setPermanentDeleteItem] = useState(null); // { type, id, name }
  const [permanentDeleteLoading, setPermanentDeleteLoading] = useState(false);
  const [restoringItemId, setRestoringItemId] = useState(null);
  const [showEmptyTrashModal, setShowEmptyTrashModal] = useState(false);
  const [emptyTrashLoading, setEmptyTrashLoading] = useState(false);
  const [loggingInAsTeamId, setLoggingInAsTeamId] = useState('');

  // Roster Inspector State
  const [selectedTeamForRoster, setSelectedTeamForRoster] = useState(null);
  const [selectedTeamRoster, setSelectedTeamRoster] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterPositionFilter, setRosterPositionFilter] = useState('All');
  const [rosterStatusFilter, setRosterStatusFilter] = useState('All');

  // Player Quick Edit & Add State
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [showAdminAddPlayerModal, setShowAdminAddPlayerModal] = useState(false);
  const [editPlayerForm, setEditPlayerForm] = useState({
    firstName: '',
    lastName: '',
    jerseyNumber: '',
    position: 'MID',
    role: 'Squad Player',
    status: 'Eligible',
    isEligible: true,
    suspensionReason: '',
    age: 18
  });
  const [editPlayerLoading, setEditPlayerLoading] = useState(false);
  const [editPlayerErr, setEditPlayerErr] = useState('');
  const [editPlayerSuccess, setEditPlayerSuccess] = useState('');

  // Lineup Oversight State
  const [inspectingFixtureLineups, setInspectingFixtureLineups] = useState(null);
  const [lineupModalViewMode, setLineupModalViewMode] = useState('pitch'); // 'pitch' | 'list'
  const [lineupReminderStatus, setLineupReminderStatus] = useState({}); // { [fixtureId]: { loading: boolean, msg: string, err: string } }
  const lineupInspectRef = useRef(null);
  const [isExportingLineup, setIsExportingLineup] = useState(false);
  const [exportLineupType, setExportLineupType] = useState(null); // 'image' | 'pdf' | 'share'

  // Printable Match Sheet State
  const [printableSheetTeam, setPrintableSheetTeam] = useState(null);

  // Player Full Details Dossier State
  const [selectedPlayerForDetails, setSelectedPlayerForDetails] = useState(null);

  // Operator Match Control State
  const [activeFixture, setActiveFixture] = useState(null);
  const [fixtureEvents, setFixtureEvents] = useState([]);
  const [homePlayers, setHomePlayers] = useState([]);
  const [awayPlayers, setAwayPlayers] = useState([]);

  // Event logging
  const [eventType, setEventType] = useState('GOAL');
  const [eventTeamId, setEventTeamId] = useState('');
  const [eventPlayerId, setEventPlayerId] = useState('');
  const [assistPlayerId, setAssistPlayerId] = useState('');
  const [subInPlayerId, setSubInPlayerId] = useState('');
  const [subOutPlayerId, setSubOutPlayerId] = useState('');
  const [eventMinute, setEventMinute] = useState(0);
  const [eventDescription, setEventDescription] = useState('');
  const [eventLoading, setEventLoading] = useState(false);
  const [eventSuccessMsg, setEventSuccessMsg] = useState('');
  const [directMinuteInput, setDirectMinuteInput] = useState('');

  // Inline Live Event Feed Editing State
  const [editingEventId, setEditingEventId] = useState(null);
  const [editEventForm, setEditEventForm] = useState({
    minute: 0,
    playerId: '',
    assistPlayerId: '',
    inPlayerId: '',
    outPlayerId: '',
    description: ''
  });
  const [editEventSaving, setEditEventSaving] = useState(false);
  const [editEventError, setEditEventError] = useState('');
  const [feedSuccessMsg, setFeedSuccessMsg] = useState('');

  // Fixture creation
  const [stage, setStage] = useState('Week 1');
  const [matchday, setMatchday] = useState(1);
  const [leg, setLeg] = useState(1);
  const [homeTeamId, setHomeTeamId] = useState('');
  const [awayTeamId, setAwayTeamId] = useState('');
  const [matchDate, setMatchDate] = useState(new Date().toISOString().split('T')[0]);
  const [matchTime, setMatchTime] = useState('16:00');
  const [venue, setVenue] = useState('Lekan Salami Stadium, Adamasingba, Ibadan');
  const [createFixtureLoading, setCreateFixtureLoading] = useState(false);
  const [createFixtureMsg, setCreateFixtureMsg] = useState('');
  const [createFixtureErr, setCreateFixtureErr] = useState('');

  // Automated Tournament Scheduling Engine State
  const [showAutoScheduleModal, setShowAutoScheduleModal] = useState(false);
  const [autoScheduleMode, setAutoScheduleMode] = useState('LEAGUE_22'); // 'LEAGUE_22' | 'ALL_IN_ONE' | 'BY_GROUPS' | 'KNOCKOUT'
  const [autoScheduleLegs, setAutoScheduleLegs] = useState('2_LEGS'); // '2_LEGS' (Home & Away) | '1_LEG' (Single Leg Neutral)
  const [autoScheduleStartDate, setAutoScheduleStartDate] = useState(new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [autoScheduleDaysBetween, setAutoScheduleDaysBetween] = useState(7);
  const [autoScheduleTimeSlots, setAutoScheduleTimeSlots] = useState(['10:00', '13:00', '15:30', '18:00']);
  const [autoScheduleVenues, setAutoScheduleVenues] = useState(['Lekan Salami Stadium, Adamasingba, Ibadan', 'Legacy Arena Pitch 1']);
  const [autoScheduleClearExisting, setAutoScheduleClearExisting] = useState(true);
  const [autoScheduleNotifyManagers, setAutoScheduleNotifyManagers] = useState(false);
  const [autoScheduleLoading, setAutoScheduleLoading] = useState(false);
  const [autoScheduleSuccessMsg, setAutoScheduleSuccessMsg] = useState('');
  const [autoScheduleErrMsg, setAutoScheduleErrMsg] = useState('');

  // Weekend Saturday & Sunday Matchday Distribution State
  const [autoScheduleWeekendSplit, setAutoScheduleWeekendSplit] = useState(true);
  const [autoScheduleSatMatches, setAutoScheduleSatMatches] = useState(3);
  const [autoScheduleSunMatches, setAutoScheduleSunMatches] = useState(3);
  const [autoScheduleSatTimes, setAutoScheduleSatTimes] = useState(['10:00', '13:00', '15:30']);
  const [autoScheduleSunTimes, setAutoScheduleSunTimes] = useState(['13:00', '15:30', '18:00']);
  const [newSatTimeSlotInput, setNewSatTimeSlotInput] = useState('10:00');
  const [newSunTimeSlotInput, setNewSunTimeSlotInput] = useState('15:30');

  // Shift / Reschedule Match Modal State
  const [reschedulingFixture, setReschedulingFixture] = useState(null);
  const [rescheduleStatus, setRescheduleStatus] = useState('RESCHEDULED');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduleVenue, setRescheduleVenue] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('Shifted from Saturday to Sunday');
  const [rescheduleCustomReason, setRescheduleCustomReason] = useState('');
  const [rescheduleNotifyManagers, setRescheduleNotifyManagers] = useState(true);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleSuccessMsg, setRescheduleSuccessMsg] = useState('');
  const [rescheduleErrMsg, setRescheduleErrMsg] = useState('');

  const PRESET_RESCHEDULE_REASONS = [
    'Shifted from Saturday to Sunday',
    'Pending New Date (Outstanding Fixture)',
    'Heavy Rain / Pitch Waterlogged',
    'Security & Public Safety Precautions',
    'Logistical & Club Travel Delay',
    'Stadium Lighting / Technical Maintenance',
    'Mutual Club Rescheduling Agreement'
  ];

  const handleOpenRescheduleModal = (f) => {
    setReschedulingFixture(f);
    const initialStatus = ['RESCHEDULED', 'POSTPONED', 'CANCELLED'].includes(f.status) ? f.status : 'RESCHEDULED';
    setRescheduleStatus(initialStatus);
    setRescheduleDate(f.date || '');
    setRescheduleTime(initialStatus === 'POSTPONED' ? (f.time || '') : (f.time || '15:30'));
    setRescheduleVenue(f.venue || 'Lekan Salami Stadium, Adamasingba, Ibadan');

    const defaultReason = initialStatus === 'POSTPONED'
      ? 'Pending New Date (Outstanding Fixture)'
      : 'Shifted from Saturday to Sunday';
    if (f.postponedReason) {
      if (PRESET_RESCHEDULE_REASONS.includes(f.postponedReason)) {
        setRescheduleReason(f.postponedReason);
        setRescheduleCustomReason('');
      } else {
        setRescheduleReason('CUSTOM');
        setRescheduleCustomReason(f.postponedReason);
      }
    } else {
      setRescheduleReason(defaultReason);
      setRescheduleCustomReason('');
    }
    setRescheduleNotifyManagers(true);
    setRescheduleSuccessMsg('');
    setRescheduleErrMsg('');
  };

  const handleSelectRescheduleStatus = (nextStatus) => {
    setRescheduleStatus(nextStatus);
    setRescheduleErrMsg('');

    if (nextStatus === 'POSTPONED') {
      // Make date/time optional for Postpone: clear pre-filled old fixture date so it defaults to Outstanding (TBD)
      if (!rescheduleDate || rescheduleDate === (reschedulingFixture?.date || '')) {
        setRescheduleDate('');
        setRescheduleTime('');
      }
      if (rescheduleReason === 'Shifted from Saturday to Sunday') {
        setRescheduleReason('Pending New Date (Outstanding Fixture)');
      }
    } else if (nextStatus === 'RESCHEDULED') {
      if (!rescheduleTime) {
        setRescheduleTime(reschedulingFixture?.originalTime || reschedulingFixture?.time || '15:30');
      }
      if (rescheduleReason === 'Pending New Date (Outstanding Fixture)') {
        setRescheduleReason('Shifted from Saturday to Sunday');
      }
    }
  };

  const handleExecuteReschedule = async (e) => {
    e.preventDefault();
    if (!reschedulingFixture) return;

    if (rescheduleStatus === 'RESCHEDULED' && !rescheduleDate) {
      setRescheduleErrMsg('Please choose a new match date to reschedule, or switch to "Postpone Match" to leave the date open (Outstanding).');
      return;
    }

    setRescheduleLoading(true);
    setRescheduleErrMsg('');
    setRescheduleSuccessMsg('');

    const finalReason = rescheduleReason === 'CUSTOM' ? rescheduleCustomReason : rescheduleReason;
    const isUndatedHold = rescheduleStatus === 'POSTPONED' || rescheduleStatus === 'CANCELLED';

    try {
      const res = await api.rescheduleFixture(reschedulingFixture._id, {
        status: rescheduleStatus,
        date: isUndatedHold && !rescheduleDate ? '' : rescheduleDate,
        time: isUndatedHold && !rescheduleDate ? (rescheduleTime || '') : rescheduleTime,
        venue: rescheduleVenue,
        reason: finalReason,
        notifyManagers: rescheduleNotifyManagers
      });

      if (res.success) {
        setRescheduleSuccessMsg(res.message || 'Match schedule updated successfully!');
        setFixtures(prev => prev.map(item => item._id === reschedulingFixture._id ? res.data : item));
        if (activeFixture?._id === reschedulingFixture._id) {
          setActiveFixture(res.data);
        }
        setTimeout(() => {
          setReschedulingFixture(null);
          setRescheduleSuccessMsg('');
        }, 1500);
      } else {
        setRescheduleErrMsg(res.error || 'Failed to reschedule fixture');
      }
    } catch (err) {
      setRescheduleErrMsg('Error: ' + err.message);
    } finally {
      setRescheduleLoading(false);
    }
  };

  // Recalculate message
  const [syncMsg, setSyncMsg] = useState('');

  // 1. Check existing session on mount
  useEffect(() => {
    const token = localStorage.getItem('skouted_token');
    if (token) {
      api.getMe()
        .then(res => {
          if (res.success && res.data?.role === 'admin') {
            setAdminUser(res.data);
          } else {
            // Not an admin
            setAdminUser(null);
          }
        })
        .catch(() => setAdminUser(null))
        .finally(() => setLoadingAuth(false));
    } else {
      setLoadingAuth(false);
    }
  }, []);

  // 2. Fetch fixtures, teams, admin team directory, and overview stats when authenticated
  const loadTrashData = async () => {
    setTrashLoading(true);
    try {
      const res = await api.getAdminTrash();
      if (res?.success && res.data) {
        setTrashData(res.data);
      }
    } catch (err) {
      console.error('[Load Trash Error]:', err);
    } finally {
      setTrashLoading(false);
    }
  };

  const loadAdminData = async () => {
    try {
      const [fixRes, teamRes, adminTeamRes, settingsRes, statsRes, trashRes] = await Promise.all([
        api.getFixtures(),
        api.getTeams(),
        api.getAdminTeams({ search: teamSearch }),
        api.getAdminSettings(),
        api.getAdminStatsOverview().catch(() => ({ success: false })),
        api.getAdminTrash().catch(() => ({ success: false }))
      ]);
      if (fixRes.success) {
        setFixtures(fixRes.data || []);
        if (fixRes.data?.length > 0 && !selectedFixtureId) {
          setSelectedFixtureId(fixRes.data[0]._id);
        }
      }
      if (teamRes.success) {
        setTeams(teamRes.data || []);
        if (teamRes.data?.length >= 2) {
          if (!homeTeamId) setHomeTeamId(teamRes.data[0]._id);
          if (!awayTeamId) setAwayTeamId(teamRes.data[1]._id);
        }
      }
      if (adminTeamRes?.success) {
        setAdminTeams(adminTeamRes.data || []);
      }
      if (settingsRes?.success && settingsRes.data) {
        setLeagueSettings(settingsRes.data);
        if (settingsRes.data.transferWindowClosesAt) {
          setTransferWindowClosingDate(new Date(settingsRes.data.transferWindowClosesAt).toISOString().split('T')[0]);
        }
        if (settingsRes.data.socialLinks) {
          setSocialInputs({
            facebook: settingsRes.data.socialLinks.facebook || SOCIAL_LINKS.facebook.url,
            instagram: settingsRes.data.socialLinks.instagram || SOCIAL_LINKS.instagram.url,
            youtube: settingsRes.data.socialLinks.youtube || SOCIAL_LINKS.youtube.url
          });
        }
      }
      if (statsRes?.success && statsRes.data) {
        setAdminStats(statsRes.data);
      }
      if (trashRes?.success && trashRes.data) {
        setTrashData(trashRes.data);
      }
    } catch (err) {
      console.error('[Load Admin Data Error]:', err);
    }
  };

  useEffect(() => {
    if (adminTab === 'trash') {
      loadTrashData();
    }
  }, [adminTab]);

  // Real-time listener for league settings and transfer window updates
  useEffect(() => {
    const handleSettingsUpdated = (updated) => {
      setLeagueSettings(updated);
      if (updated.transferWindowClosesAt) {
        setTransferWindowClosingDate(new Date(updated.transferWindowClosesAt).toISOString().split('T')[0]);
      }
      if (updated.socialLinks) {
        setSocialInputs({
          facebook: updated.socialLinks.facebook || SOCIAL_LINKS.facebook.url,
          instagram: updated.socialLinks.instagram || SOCIAL_LINKS.instagram.url,
          youtube: updated.socialLinks.youtube || SOCIAL_LINKS.youtube.url
        });
      }
    };

    socket.on('league_settings_updated', handleSettingsUpdated);
    return () => {
      socket.off('league_settings_updated', handleSettingsUpdated);
    };
  }, []);

  // Update League Settings API handler
  const handleUpdateLeagueSettings = async (patch) => {
    setSettingsUpdating(true);
    try {
      const res = await api.updateAdminSettings(patch);
      if (res.success && res.data) {
        setLeagueSettings(res.data);
        if (res.data.transferWindowClosesAt) {
          setTransferWindowClosingDate(new Date(res.data.transferWindowClosesAt).toISOString().split('T')[0]);
        }
        setTeamVerificationToast({
          type: 'success',
          msg: patch.transferWindowStatus
            ? `Transfer Window is now ${patch.transferWindowStatus.toUpperCase()}`
            : 'League settings successfully updated and broadcast to all platforms.'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      } else {
        throw new Error(res.error || 'Failed to update league settings');
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Settings update failed: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setSettingsUpdating(false);
    }
  };

  // Toggle Transfer Window (Open / Closed)
  const handleToggleTransferWindow = () => {
    const isCurrentlyOpen = leagueSettings?.transferWindowStatus === 'open';
    const nextStatus = isCurrentlyOpen ? 'closed' : 'open';
    const patch = {
      transferWindowStatus: nextStatus,
      registrationLocked: nextStatus === 'open' ? false : leagueSettings?.registrationLocked,
      seasonPhase: nextStatus === 'open' ? 'mid_season_break' : leagueSettings?.seasonPhase
    };
    handleUpdateLeagueSettings(patch);
  };

  // Toggle Registration Lock
  const handleToggleRegistrationLock = () => {
    const isCurrentlyLocked = Boolean(leagueSettings?.registrationLocked);
    handleUpdateLeagueSettings({ registrationLocked: !isCurrentlyLocked });
  };

  // Broadcast Transfer Window Announcement via Resend
  const handleBroadcastTransferWindow = async () => {
    if (!window.confirm('Dispatch Transfer Window Announcement email via Resend to all 12 verified team managers?')) {
      return;
    }
    setBroadcastLoading(true);
    try {
      const res = await api.broadcastTransferWindowEmail();
      if (res.success) {
        setTeamVerificationToast({
          type: 'success',
          msg: `Transfer Window announcement broadcast dispatched to ${res.sentCount || 12} verified team managers via Resend.`
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      } else {
        throw new Error(res.error || 'Failed to send broadcast');
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Failed to dispatch email broadcast: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setBroadcastLoading(false);
    }
  };

  // Re-fetch admin teams on search or filter change
  const fetchFilteredTeams = async (search = teamSearch, status = teamStatusFilter) => {
    setAdminTeamsLoading(true);
    try {
      const params = { search };
      if (status === 'locked') {
        params.isLocked = 'true';
      } else if (status !== 'All') {
        params.verificationStatus = status;
      }
      const res = await api.getAdminTeams(params);
      if (res.success) {
        setAdminTeams(res.data || []);
      }
    } catch (err) {
      console.error('[Fetch Admin Teams Error]:', err);
    } finally {
      setAdminTeamsLoading(false);
    }
  };

  // Open Roster Inspector for a Team
  const handleOpenRoster = async (team) => {
    setSelectedTeamForRoster(team);
    setRosterLoading(true);
    setRosterSearch('');
    setRosterPositionFilter('All');
    setRosterStatusFilter('All');
    setAdminRosterPage(1);
    try {
      const res = await api.getAdminTeamPlayers(team._id);
      if (res.success) {
        setSelectedTeamRoster(res.data?.players || []);
      } else {
        alert(res.error || 'Failed to load team roster');
      }
    } catch (err) {
      alert('Error fetching squad: ' + err.message);
    } finally {
      setRosterLoading(false);
    }
  };

  // Toggle Player Eligibility (Eligible <-> Suspended)
  const handleToggleEligibility = async (player) => {
    const isCurrentlyEligible = player.status === 'Eligible' && player.isEligible;
    const newStatus = isCurrentlyEligible ? 'Suspended' : 'Eligible';
    const newIsEligible = !isCurrentlyEligible;
    const defaultReason = isCurrentlyEligible ? 'Suspension applied by Tournament Oversight' : '';

    try {
      const res = await api.updateAdminPlayer(player._id, {
        status: newStatus,
        isEligible: newIsEligible,
        suspensionReason: defaultReason
      });
      if (res.success) {
        setSelectedTeamRoster(prev => prev.map(p => p._id === player._id ? res.data : p));
        // Update in operator home/away squad lists if relevant
        setHomePlayers(prev => prev.map(p => p._id === player._id ? res.data : p));
        setAwayPlayers(prev => prev.map(p => p._id === player._id ? res.data : p));
      } else {
        alert(res.error || 'Failed to update player status');
      }
    } catch (err) {
      alert('Error updating eligibility: ' + err.message);
    }
  };

  // Open Quick Edit for Player
  const handleOpenQuickEdit = (player) => {
    setEditingPlayer(player);
  };

  // Save Player Edit
  const handleSavePlayerEdit = async (formData, rawState) => {
    if (!editingPlayer) return;
    setEditPlayerLoading(true);

    try {
      const res = await api.updateAdminPlayer(editingPlayer._id, formData, true);
      if (res.success && res.data) {
        setSelectedTeamRoster(prev => prev.map(p => p._id === editingPlayer._id ? res.data : p));
        setHomePlayers(prev => prev.map(p => p._id === editingPlayer._id ? res.data : p));
        setAwayPlayers(prev => prev.map(p => p._id === editingPlayer._id ? res.data : p));
        setEditingPlayer(null);
      } else {
        throw new Error(res.error || 'Failed to update player');
      }
    } finally {
      setEditPlayerLoading(false);
    }
  };

  // Admin Add Player to Squad
  const handleAddPlayerAdmin = async (formData, rawState) => {
    if (!selectedTeamForRoster) return;
    setEditPlayerLoading(true);

    try {
      const res = await api.addAdminPlayer(selectedTeamForRoster._id, formData, true);
      if (res.success && res.data) {
        setSelectedTeamRoster(prev => [...prev, res.data].sort((a, b) => a.jerseyNumber - b.jerseyNumber));
        setShowAdminAddPlayerModal(false);
      } else {
        throw new Error(res.error || 'Failed to register player');
      }
    } finally {
      setEditPlayerLoading(false);
    }
  };

  // Tactical coordinate presets for pitch inspector view
  const INSPECTOR_FORMATION_PRESETS = {
    '4-3-3': [
      { pos: 'GK', gridX: 50, gridY: 12 },
      { pos: 'LB', gridX: 16, gridY: 28 },
      { pos: 'CB', gridX: 38, gridY: 25 },
      { pos: 'CB', gridX: 62, gridY: 25 },
      { pos: 'RB', gridX: 84, gridY: 28 },
      { pos: 'CDM', gridX: 50, gridY: 48 },
      { pos: 'CM', gridX: 30, gridY: 62 },
      { pos: 'CM', gridX: 70, gridY: 62 },
      { pos: 'LW', gridX: 18, gridY: 82 },
      { pos: 'ST', gridX: 50, gridY: 88 },
      { pos: 'RW', gridX: 82, gridY: 82 }
    ],
    '4-4-2': [
      { pos: 'GK', gridX: 50, gridY: 12 },
      { pos: 'LB', gridX: 16, gridY: 28 },
      { pos: 'CB', gridX: 38, gridY: 25 },
      { pos: 'CB', gridX: 62, gridY: 25 },
      { pos: 'RB', gridX: 84, gridY: 28 },
      { pos: 'LM', gridX: 16, gridY: 56 },
      { pos: 'CM', gridX: 38, gridY: 56 },
      { pos: 'CM', gridX: 62, gridY: 56 },
      { pos: 'RM', gridX: 84, gridY: 56 },
      { pos: 'ST', gridX: 38, gridY: 86 },
      { pos: 'ST', gridX: 62, gridY: 86 }
    ],
    '4-2-3-1': [
      { pos: 'GK', gridX: 50, gridY: 12 },
      { pos: 'LB', gridX: 16, gridY: 28 },
      { pos: 'CB', gridX: 38, gridY: 25 },
      { pos: 'CB', gridX: 62, gridY: 25 },
      { pos: 'RB', gridX: 84, gridY: 28 },
      { pos: 'CDM', gridX: 36, gridY: 46 },
      { pos: 'CDM', gridX: 64, gridY: 46 },
      { pos: 'LAM', gridX: 20, gridY: 68 },
      { pos: 'CAM', gridX: 50, gridY: 66 },
      { pos: 'RAM', gridX: 80, gridY: 68 },
      { pos: 'ST', gridX: 50, gridY: 87 }
    ],
    '3-5-2': [
      { pos: 'GK', gridX: 50, gridY: 12 },
      { pos: 'CB', gridX: 25, gridY: 26 },
      { pos: 'CB', gridX: 50, gridY: 24 },
      { pos: 'CB', gridX: 75, gridY: 26 },
      { pos: 'LWB', gridX: 14, gridY: 52 },
      { pos: 'CM', gridX: 36, gridY: 50 },
      { pos: 'CDM', gridX: 50, gridY: 42 },
      { pos: 'CM', gridX: 64, gridY: 50 },
      { pos: 'RWB', gridX: 86, gridY: 52 },
      { pos: 'ST', gridX: 38, gridY: 85 },
      { pos: 'ST', gridX: 62, gridY: 85 }
    ]
  };

  const getSlotCoordinates = (slot, idx, formation = '4-3-3') => {
    if (slot && slot.gridX !== undefined && slot.gridY !== undefined && (slot.gridX !== 50 || slot.gridY !== 50 || idx === 0)) {
      return { x: slot.gridX, y: slot.gridY };
    }
    const preset = INSPECTOR_FORMATION_PRESETS[formation] || INSPECTOR_FORMATION_PRESETS['4-3-3'];
    if (preset && preset[idx]) {
      return { x: preset[idx].gridX, y: preset[idx].gridY };
    }
    const pos = (slot?.position || '').toUpperCase();
    if (pos === 'GK') return { x: 50, y: 12 };
    if (pos === 'LB') return { x: 18, y: 28 };
    if (pos === 'RB') return { x: 82, y: 28 };
    if (pos.includes('CB') || pos === 'DEF') return { x: idx % 2 === 0 ? 38 : 62, y: 26 };
    if (pos.includes('CDM') || pos.includes('DM')) return { x: 50, y: 46 };
    if (pos.includes('CM') || pos === 'MID') return { x: idx % 2 === 0 ? 32 : 68, y: 60 };
    if (pos.includes('CAM') || pos.includes('AM')) return { x: 50, y: 68 };
    if (pos === 'LW' || pos === 'LM') return { x: 18, y: 80 };
    if (pos === 'RW' || pos === 'RM') return { x: 82, y: 80 };
    if (pos.includes('ST') || pos.includes('CF') || pos === 'FWD') return { x: 50, y: 88 };
    return { x: 20 + ((idx * 20) % 70), y: 18 + Math.floor(idx / 3) * 22 };
  };

  // Helper to extract player details from startingXI or bench slot
  const resolveLineupPlayer = (slot, teamObj = null, eventsList = []) => {
    if (!slot) return { jerseyNumber: '?', name: 'Player', position: 'MID', isCaptain: false, goals: 0, raw: {} };
    let p = (slot.player && typeof slot.player === 'object') ? slot.player : (typeof slot === 'object' && (slot.firstName || slot.name) ? slot : {});

    // If player object is incomplete or just an ID string, find in team squad or all teams
    const playerId = typeof slot.player === 'string' ? slot.player : (p._id || slot.playerId);
    if ((!p.firstName && !p.lastName && !p.name) && playerId) {
      const squad = teamObj?.squad || [];
      let found = squad.find(sp => String(sp._id || sp.id) === String(playerId));
      if (!found && Array.isArray(teams)) {
        for (const t of teams) {
          if (t.squad && Array.isArray(t.squad)) {
            found = t.squad.find(sp => String(sp._id || sp.id) === String(playerId));
            if (found) break;
          }
        }
      }
      if (!found && Array.isArray(adminTeams)) {
        for (const t of adminTeams) {
          if (t.squad && Array.isArray(t.squad)) {
            found = t.squad.find(sp => String(sp._id || sp.id) === String(playerId));
            if (found) break;
          }
        }
      }
      if (found) {
        p = { ...found, ...p };
      }
    }

    const jerseyNumber = p.jerseyNumber !== undefined && p.jerseyNumber !== null ? p.jerseyNumber : (slot.jerseyNumber !== undefined ? slot.jerseyNumber : '?');
    const rawFullName = p.name || (p.firstName || p.lastName ? `${p.firstName || ''} ${p.lastName || ''}`.trim() : '');
    const rawFallbackName = slot.name || (slot.firstName || slot.lastName ? `${slot.firstName || ''} ${slot.lastName || ''}`.trim() : '');
    const cleanFullName = (rawFullName || rawFallbackName || '').replace(/undefined/gi, '').trim();
    const name = cleanFullName || (jerseyNumber !== '?' ? `Player #${jerseyNumber}` : 'Player');
    const position = slot.position || p.position || 'MID';
    const isCaptain = !!(slot.isCaptain || p.isCaptain);

    // Calculate goals scored by this player in this match
    const pId = p._id || playerId;
    const cleanName = name.trim().toLowerCase();
    const cleanLast = (p.lastName || name.split(' ').slice(-1)[0] || '').trim().toLowerCase();
    const goals = (eventsList || []).filter(ev => {
      if (ev.type !== 'GOAL') return false;
      const evPId = ev.player?._id || (typeof ev.player === 'string' ? ev.player : null);
      if (pId && evPId && String(evPId) === String(pId)) return true;
      if (ev.player && typeof ev.player === 'object') {
        const evName = `${ev.player.firstName || ''} ${ev.player.lastName || ''}`.trim().toLowerCase();
        if (evName && cleanName && (evName === cleanName || cleanName.includes(evName) || evName.includes(cleanName))) return true;
        if (cleanLast && cleanLast.length > 2 && (ev.player.lastName || '').toLowerCase() === cleanLast) return true;
      }
      if (cleanName && typeof ev.player === 'string' && ev.player.length !== 24) {
        const evStr = ev.player.trim().toLowerCase();
        if (evStr === cleanName || cleanName.includes(evStr)) return true;
      }
      if (ev.description && (cleanName || cleanLast)) {
        const desc = ev.description.toLowerCase();
        if (cleanName && desc.includes(cleanName)) return true;
        if (cleanLast && cleanLast.length > 3 && desc.includes(cleanLast)) return true;
      }
      return false;
    }).length;

    return {
      jerseyNumber,
      name,
      position,
      isCaptain,
      goals,
      raw: p
    };
  };

  // Export Matchday Lineup as High-Res PNG, PDF, or System Share
  const handleExportLineup = async (type = 'image') => {
    if (!lineupInspectRef.current || isExportingLineup || !inspectingFixtureLineups) return;
    setIsExportingLineup(true);
    setExportLineupType(type);

    try {
      const node = lineupInspectRef.current;

      // Ensure layout renders have settled
      await new Promise(r => setTimeout(r, 150));

      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#10131C',
        filter: (child) => {
          if (child.classList && child.classList.contains('no-export')) {
            return false;
          }
          return true;
        }
      });

      const homeNameClean = (inspectingFixtureLineups.homeTeam?.name || inspectingFixtureLineups.homeTeamName || 'Home')
        .replace(/[^a-zA-Z0-9]+/g, '_');
      const awayNameClean = (inspectingFixtureLineups.awayTeam?.name || inspectingFixtureLineups.awayTeamName || 'Away')
        .replace(/[^a-zA-Z0-9]+/g, '_');
      const dateClean = (inspectingFixtureLineups.date || new Date().toISOString().slice(0, 10))
        .replace(/[^a-zA-Z0-9]+/g, '-');
      const baseName = `SkoutedLineup_${homeNameClean}_vs_${awayNameClean}_${dateClean}`;

      // Native Share Sheet (Mobile / Tablet / Supporting Browsers)
      if (type === 'share' && typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
        try {
          const res = await fetch(dataUrl);
          const blob = await res.blob();
          const file = new File([blob], `${baseName}.png`, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `${inspectingFixtureLineups.homeTeam?.name || 'Home'} vs ${inspectingFixtureLineups.awayTeam?.name || 'Away'} Lineups`,
              text: `Official Matchday Starting XI & Tactical Pitch Layout • Skouted Youth League`,
              files: [file]
            });
            return;
          }
        } catch (shareErr) {
          if (shareErr.name !== 'AbortError') {
            console.warn('Native share failed, downloading image instead', shareErr);
          } else {
            return; // Cancelled by user
          }
        }
      }

      if (type === 'image' || type === 'share') {
        const link = document.createElement('a');
        link.download = `${baseName}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (type === 'pdf') {
        const w = node.offsetWidth || 1000;
        const h = node.offsetHeight || 750;
        const pdf = new jsPDF({
          orientation: w > h ? 'landscape' : 'portrait',
          unit: 'pt',
          format: [w, h]
        });
        pdf.addImage(dataUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
        pdf.save(`${baseName}.pdf`);
      }
    } catch (err) {
      console.error('[Export Lineup Error]:', err);
      alert('An error occurred generating the export. Please try again.');
    } finally {
      setIsExportingLineup(false);
      setExportLineupType(null);
    }
  };

  // Open Lineup Inspection Modal (fetches deeply populated fixture & events)
  const handleOpenInspectLineups = async (fixtureItem) => {
    if (!fixtureItem) return;
    setInspectingFixtureLineups(fixtureItem);
    try {
      const res = await api.getFixture(fixtureItem._id);
      const fixtureData = res?.data?.fixture || res?.fixture || (res?.data?._id ? res.data : null);
      const eventsData = res?.events || res?.data?.events || [];
      if (fixtureData && (fixtureData._id || fixtureData.homeTeam)) {
        setInspectingFixtureLineups(prev => ({
          ...(prev || {}),
          ...fixtureData,
          events: eventsData
        }));
      }
    } catch (err) {
      console.error('[Open Lineup Inspection Error]:', err);
    }
  };

  // Send Urgent Lineup Reminder Email
  const handleSendLineupReminder = async (fixtureId, teamId = null) => {
    setLineupReminderStatus(prev => ({
      ...prev,
      [fixtureId]: { loading: true, msg: '', err: '' }
    }));

    try {
      const res = await api.sendAdminLineupReminder(fixtureId, teamId);
      if (res.success) {
        setLineupReminderStatus(prev => ({
          ...prev,
          [fixtureId]: {
            loading: false,
            msg: res.message || 'Lineup reminder dispatched to team manager!',
            err: ''
          }
        }));
        setTimeout(() => {
          setLineupReminderStatus(prev => {
            const next = { ...prev };
            delete next[fixtureId];
            return next;
          });
        }, 5000);
      } else {
        setLineupReminderStatus(prev => ({
          ...prev,
          [fixtureId]: { loading: false, msg: '', err: res.error || 'Failed to dispatch email' }
        }));
      }
    } catch (err) {
      setLineupReminderStatus(prev => ({
        ...prev,
        [fixtureId]: { loading: false, msg: '', err: err.message || 'Network error' }
      }));
    }
  };

  // Direct Admin Team Approval (Triggers Automated Resend Email & Unlocks Squad Gate)
  const handleApproveTeam = async (teamId) => {
    setVerifyingTeamId(teamId);
    try {
      const res = await api.approveAdminTeam(teamId);
      if (res.success) {
        try {
          confetti({
            particleCount: 65,
            spread: 70,
            origin: { y: 0.75 }
          });
        } catch (e) {}

        setAdminTeams(prev => prev.map(t => {
          if (t._id === teamId) {
            return {
              ...t,
              verificationStatus: 'approved',
              status: 'Verified',
              isVerified: true,
              verifiedAt: new Date(),
              rejectionReason: '',
              managerUser: t.managerUser ? { ...t.managerUser, isVerified: true } : null
            };
          }
          return t;
        }));

        if (selectedTeamForRoster?._id === teamId) {
          setSelectedTeamForRoster(prev => ({
            ...prev,
            verificationStatus: 'approved',
            status: 'Verified',
            isVerified: true
          }));
        }

        setTeamVerificationToast({
          type: 'success',
          msg: res.message || 'Team registration officially approved! Confirmation email dispatched to manager.'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res.error || 'Failed to approve team'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Approval error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setVerifyingTeamId('');
    }
  };

  // Open Rejection Modal
  const handleOpenRejectModal = (team) => {
    setRejectingTeam(team);
    setRejectionReasonInput('');
  };

  // Confirm Rejection & Dispatch Resend Notice
  const handleConfirmRejectTeam = async () => {
    if (!rejectingTeam) return;
    setRejectLoading(true);
    try {
      const res = await api.rejectAdminTeam(rejectingTeam._id, rejectionReasonInput);
      if (res.success) {
        setAdminTeams(prev => prev.map(t => {
          if (t._id === rejectingTeam._id) {
            return {
              ...t,
              verificationStatus: 'rejected',
              status: 'Pending Verification',
              isVerified: false,
              rejectionReason: rejectionReasonInput || 'Registration details did not meet the competition verification standards.',
              verifiedAt: null
            };
          }
          return t;
        }));

        if (selectedTeamForRoster?._id === rejectingTeam._id) {
          setSelectedTeamForRoster(prev => ({
            ...prev,
            verificationStatus: 'rejected',
            status: 'Pending Verification',
            isVerified: false,
            rejectionReason: rejectionReasonInput
          }));
        }

        setTeamVerificationToast({
          type: 'success',
          msg: res.message || 'Team registration marked as rejected. Notice email dispatched to manager.'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
        setRejectingTeam(null);
        setRejectionReasonInput('');
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res.error || 'Failed to reject team'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Rejection error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setRejectLoading(false);
    }
  };

  // Open Lock Team Modal
  const handleOpenLockModal = (team) => {
    setLockingTeam(team);
  };

  // Confirm Lock Team Action
  const handleConfirmLockTeam = async () => {
    if (!lockingTeam) return;
    setLockLoading(true);
    try {
      const res = await api.lockAdminTeam(lockingTeam._id);
      if (res.success) {
        setAdminTeams(prev => prev.map(t => {
          if (t._id === lockingTeam._id) {
            return {
              ...t,
              isLocked: true,
              lockedAt: new Date(),
              lockedReason: ''
            };
          }
          return t;
        }));

        if (selectedTeamForRoster?._id === lockingTeam._id) {
          setSelectedTeamForRoster(prev => ({
            ...prev,
            isLocked: true,
            lockedReason: ''
          }));
        }

        setTeamVerificationToast({
          type: 'success',
          msg: `Team "${lockingTeam.name}" has been locked. Notification email sent to manager and squad edits suspended.`
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
        setLockingTeam(null);
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res.error || 'Failed to lock team'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Lock error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setLockLoading(false);
    }
  };

  // Direct Unlock Team Action
  const handleUnlockTeam = async (teamId) => {
    const targetTeam = adminTeams.find(t => t._id === teamId);
    const teamName = targetTeam?.name || 'Team';
    setVerifyingTeamId(teamId);
    try {
      const res = await api.unlockAdminTeam(teamId);
      if (res.success) {
        setAdminTeams(prev => prev.map(t => {
          if (t._id === teamId) {
            return {
              ...t,
              isLocked: false,
              lockedAt: null,
              lockedReason: ''
            };
          }
          return t;
        }));

        if (selectedTeamForRoster?._id === teamId) {
          setSelectedTeamForRoster(prev => ({
            ...prev,
            isLocked: false,
            lockedReason: ''
          }));
        }

        setTeamVerificationToast({
          type: 'success',
          msg: `Team "${teamName}" has been unlocked! Manager notified via email and privileges restored.`
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res.error || 'Failed to unlock team'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Unlock error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setVerifyingTeamId('');
    }
  };

  // -------------------------------------------------------------
  // Impersonation: Direct Login as Team Manager
  // -------------------------------------------------------------
  const handleLoginAsTeam = async (team) => {
    if (!team?._id) return;
    setLoggingInAsTeamId(team._id);
    try {
      const res = await api.loginAsTeam(team._id);
      if (res?.success && res.data?.token) {
        // Backup current admin token so admin can seamlessly switch back anytime
        const currentAdminToken = localStorage.getItem('skouted_token');
        if (currentAdminToken) {
          localStorage.setItem('skouted_admin_token_backup', currentAdminToken);
          localStorage.setItem('skouted_admin_impersonating', team.name);
        }
        // Set manager token
        localStorage.setItem('skouted_token', res.data.token);

        try {
          confetti({ particleCount: 40, spread: 60, origin: { y: 0.6 } });
        } catch (e) {}

        setTeamVerificationToast({
          type: 'success',
          msg: `Authenticated as ${team.name} manager! Launching Team Portal...`
        });

        setTimeout(() => {
          window.location.href = '/team/dashboard';
        }, 600);
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res?.error || 'Failed to authenticate as team manager'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Login as team error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setLoggingInAsTeamId('');
    }
  };

  // -------------------------------------------------------------
  // Trash & Recovery Actions
  // -------------------------------------------------------------
  const handleConfirmTrashTeam = async () => {
    if (!deletingTeam) return;
    setDeletingTeamLoading(true);
    try {
      const res = await api.trashAdminTeam(deletingTeam._id);
      if (res.success) {
        setTeamVerificationToast({
          type: 'success',
          msg: `Team "${deletingTeam.name}" has been moved to Trash. You can restore it or permanently erase it from the Trash & Recovery tab.`
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
        setAdminTeams(prev => prev.filter(t => t._id !== deletingTeam._id));
        setTeams(prev => prev.filter(t => t._id !== deletingTeam._id));
        setDeletingTeam(null);
        loadTrashData();
        loadAdminData();
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res.error || 'Failed to move team to trash'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Error moving team to trash: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setDeletingTeamLoading(false);
    }
  };

  const handleRestoreTeamAction = async (teamId, teamName) => {
    setRestoringItemId(teamId);
    try {
      const res = await api.restoreAdminTeam(teamId);
      if (res.success) {
        try {
          confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
        } catch (e) {}
        setTeamVerificationToast({
          type: 'success',
          msg: `Team "${teamName || 'Club'}" successfully restored to active directory!`
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
        loadTrashData();
        loadAdminData();
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res.error || 'Failed to restore team'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Restore error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setRestoringItemId(null);
    }
  };

  const handleRestoreFixtureAction = async (fixtureId, fixtureTitle) => {
    setRestoringItemId(fixtureId);
    try {
      const res = await api.restoreAdminFixture(fixtureId);
      if (res.success) {
        setTeamVerificationToast({
          type: 'success',
          msg: `Fixture "${fixtureTitle || 'Match'}" successfully restored!`
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
        loadTrashData();
        loadAdminData();
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res.error || 'Failed to restore fixture'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Restore error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setRestoringItemId(null);
    }
  };

  const handleRestorePlayerAction = async (playerId, playerName) => {
    setRestoringItemId(playerId);
    try {
      const res = await api.restoreAdminPlayer(playerId);
      if (res.success) {
        setTeamVerificationToast({
          type: 'success',
          msg: `Player "${playerName || 'Athlete'}" successfully restored!`
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
        loadTrashData();
        loadAdminData();
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res.error || 'Failed to restore player'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Restore error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setRestoringItemId(null);
    }
  };

  const handleConfirmPermanentDelete = async () => {
    if (!permanentDeleteItem) return;
    setPermanentDeleteLoading(true);
    try {
      let res;
      if (permanentDeleteItem.type === 'team') {
        res = await api.permanentlyDeleteAdminTeam(permanentDeleteItem.id);
      } else if (permanentDeleteItem.type === 'fixture') {
        res = await api.permanentlyDeleteAdminFixture(permanentDeleteItem.id);
      } else if (permanentDeleteItem.type === 'player') {
        res = await api.permanentlyDeleteAdminPlayer(permanentDeleteItem.id);
      }

      if (res?.success) {
        setTeamVerificationToast({
          type: 'success',
          msg: `${permanentDeleteItem.name} permanently deleted.`
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
        setPermanentDeleteItem(null);
        loadTrashData();
        loadAdminData();
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res?.error || 'Failed to permanently delete item'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Delete error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setPermanentDeleteLoading(false);
    }
  };

  const handleConfirmEmptyTrash = async () => {
    setEmptyTrashLoading(true);
    try {
      const res = await api.emptyAdminTrash();
      if (res.success) {
        setTeamVerificationToast({
          type: 'success',
          msg: res.message || 'Trash emptied successfully!'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
        setShowEmptyTrashModal(false);
        loadTrashData();
        loadAdminData();
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res.error || 'Failed to empty trash'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Empty trash error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setEmptyTrashLoading(false);
    }
  };

  // Revoke / Return Team to Pending Verification
  const handleRevokeTeam = async (teamId) => {
    setVerifyingTeamId(teamId);
    try {
      const res = await api.revokeAdminTeam(teamId);
      if (res.success) {
        setAdminTeams(prev => prev.map(t => {
          if (t._id === teamId) {
            return {
              ...t,
              verificationStatus: 'pending',
              status: 'Pending Verification',
              isVerified: false,
              verifiedAt: null,
              rejectionReason: ''
            };
          }
          return t;
        }));

        if (selectedTeamForRoster?._id === teamId) {
          setSelectedTeamForRoster(prev => ({
            ...prev,
            verificationStatus: 'pending',
            status: 'Pending Verification',
            isVerified: false
          }));
        }

        setTeamVerificationToast({
          type: 'success',
          msg: res.message || 'Team status returned to pending review.'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      } else {
        setTeamVerificationToast({
          type: 'error',
          msg: res.error || 'Failed to revoke team approval'
        });
        setTimeout(() => setTeamVerificationToast(null), 6000);
      }
    } catch (err) {
      setTeamVerificationToast({
        type: 'error',
        msg: 'Revoke error: ' + err.message
      });
      setTimeout(() => setTeamVerificationToast(null), 6000);
    } finally {
      setVerifyingTeamId('');
    }
  };

  // Direct Admin Team & Manager Verification (Bypass OTP)
  const handleVerifyTeam = async (teamId, status = 'Verified') => {
    if (status === 'Verified') {
      return handleApproveTeam(teamId);
    } else {
      return handleRevokeTeam(teamId);
    }
  };

  // Automated Tournament Scheduling Engine Handler
  const handleAutoGenerateFixtures = async () => {
    setAutoScheduleLoading(true);
    setAutoScheduleErrMsg('');
    setAutoScheduleSuccessMsg('');

    try {
      const res = await api.autoGenerateFixtures({
        mode: autoScheduleMode,
        legs: autoScheduleLegs === '2_LEGS' ? 2 : 1,
        startDate: autoScheduleStartDate,
        daysBetweenRounds: Number(autoScheduleDaysBetween),
        timeSlots: autoScheduleTimeSlots,
        venues: autoScheduleVenues,
        clearExistingUpcoming: autoScheduleClearExisting,
        autoNotifyManagers: autoScheduleNotifyManagers,
        weekendSplitEnabled: autoScheduleWeekendSplit,
        saturdayMatchesCount: Number(autoScheduleSatMatches),
        sundayMatchesCount: Number(autoScheduleSunMatches),
        saturdayTimeSlots: autoScheduleSatTimes,
        sundayTimeSlots: autoScheduleSunTimes
      });

      if (res.success) {
        try {
          confetti({
            particleCount: 90,
            spread: 80,
            origin: { y: 0.6 }
          });
        } catch (e) {}

        setAutoScheduleSuccessMsg(res.message);
        
        // Refresh fixtures and standings in admin portal
        const updatedFix = await api.getFixtures();
        if (updatedFix.success) {
          setFixtures(updatedFix.data || []);
          if (updatedFix.data?.length > 0 && !selectedFixtureId) {
            setSelectedFixtureId(updatedFix.data[0]._id);
          }
        }

        setTimeout(() => {
          setShowAutoScheduleModal(false);
          setAutoScheduleSuccessMsg('');
        }, 2200);
      } else {
        setAutoScheduleErrMsg(res.error || 'Failed to auto-generate tournament schedule');
      }
    } catch (err) {
      setAutoScheduleErrMsg('Error generating schedule: ' + err.message);
    } finally {
      setAutoScheduleLoading(false);
    }
  };

  useEffect(() => {
    if (adminUser) {
      loadAdminData();
    }
  }, [adminUser]);

  // 3. Load active fixture details & squads when selectedFixtureId changes
  useEffect(() => {
    setEditingEventId(null);
    setEditEventError('');
    setFeedSuccessMsg('');
    if (!selectedFixtureId) {
      setActiveFixture(null);
      return;
    }

    const current = fixtures.find(f => f._id === selectedFixtureId);
    if (current) {
      setActiveFixture(current);
      setEventMinute(current.minute || 0);
      setEventTeamId(current.homeTeam?._id || current.homeTeam || '');
    }

    api.getFixture(selectedFixtureId).then(res => {
      if (res.success && res.data) {
        setActiveFixture(res.data.fixture);
        setFixtureEvents(res.data.events || []);
        setEventMinute(res.data.fixture.minute || 0);

        const hId = res.data.fixture.homeTeam?._id || res.data.fixture.homeTeam;
        const aId = res.data.fixture.awayTeam?._id || res.data.fixture.awayTeam;
        setEventTeamId(hId);

        // Fetch squad players for event dropdowns
        if (hId) {
          api.getTeam(hId).then(tRes => {
            if (tRes.success && tRes.data?.team?.squad) {
              setHomePlayers(tRes.data.team.squad);
            }
          });
        }
        if (aId) {
          api.getTeam(aId).then(tRes => {
            if (tRes.success && tRes.data?.team?.squad) {
              setAwayPlayers(tRes.data.team.squad);
            }
          });
        }
      }
    });
  }, [selectedFixtureId]);

  // 4. Socket listener for real-time sync in operator pad
  useEffect(() => {
    const handleFixtureUpdated = (updated) => {
      setFixtures(prev => prev.map(f => (f._id === updated._id ? updated : f)));
      if (activeFixture?._id === updated._id) {
        setActiveFixture(updated);
        setEventMinute(updated.minute || 0);
      }
    };

    const handleNewEvent = (newEvent) => {
      if (newEvent.fixture === activeFixture?._id || newEvent.fixture?._id === activeFixture?._id) {
        setFixtureEvents(prev => {
          if (newEvent._id && prev.some(e => e._id === newEvent._id)) {
            return prev
              .map(e => (e._id === newEvent._id ? newEvent : e))
              .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0));
          }
          return [...prev, newEvent].sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0));
        });
      }
    };

    const handleUpdatedEvent = (updatedEvent) => {
      if (updatedEvent?.fixture === activeFixture?._id || updatedEvent?.fixture?._id === activeFixture?._id) {
        setFixtureEvents(prev =>
          prev.some(e => e._id === updatedEvent._id)
            ? prev
                .map(e => (e._id === updatedEvent._id ? updatedEvent : e))
                .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))
            : prev
        );
      }
    };

    socket.on('fixture_updated', handleFixtureUpdated);
    socket.on('new_match_event', handleNewEvent);
    socket.on('match_event_updated', handleUpdatedEvent);

    return () => {
      socket.off('fixture_updated', handleFixtureUpdated);
      socket.off('new_match_event', handleNewEvent);
      socket.off('match_event_updated', handleUpdatedEvent);
    };
  }, [activeFixture]);

  // Admin Login Handler
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');

    try {
      const res = await api.login(loginEmail, loginPassword);
      if (res.success && res.data?.user) {
        if (res.data.user.role !== 'admin') {
          setLoginError('Access Denied: Insufficient administrative clearance.');
          localStorage.removeItem('skouted_token');
          return;
        }
        localStorage.setItem('skouted_token', res.data.token);
        setAdminUser(res.data.user);
      } else {
        setLoginError(res.error || 'Authentication failed. Please verify credentials.');
      }
    } catch (err) {
      setLoginError(err.message || 'Error connecting to auth server.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('skouted_token');
    setAdminUser(null);
  };

  // Live Match Clock local auto-tick for active live fixture
  useEffect(() => {
    if (!activeFixture || !activeFixture.isClockRunning || !activeFixture.periodStartedAt) return;

    const timer = setInterval(() => {
      const elapsedMs = Date.now() - new Date(activeFixture.periodStartedAt).getTime();
      const elapsedMins = Math.floor(elapsedMs / 60000);
      const computed = (activeFixture.periodBaseMinute || 0) + elapsedMins;

      if (computed !== activeFixture.minute && computed > (activeFixture.minute || 0)) {
        setActiveFixture(prev => prev ? { ...prev, minute: computed } : prev);
        setEventMinute(computed);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [activeFixture?.isClockRunning, activeFixture?.periodStartedAt, activeFixture?.periodBaseMinute, activeFixture?.minute]);

  // Score quick update
  const handleQuickScore = async (homeDelta, awayDelta) => {
    if (!activeFixture) return;
    const newHome = Math.max(0, (activeFixture.homeScore || 0) + homeDelta);
    const newAway = Math.max(0, (activeFixture.awayScore || 0) + awayDelta);

    try {
      const res = await api.updateScore(activeFixture._id, newHome, newAway, activeFixture.minute || 0);
      if (res.success) {
        setActiveFixture(res.data);
      }
    } catch (err) {
      alert('Error updating score: ' + err.message);
    }
  };

  // Period switch with automated timer start / stop
  const handlePeriodSwitch = async (newStatus) => {
    if (!activeFixture) return;
    try {
      let defMin = activeFixture.minute || 0;
      let startClock = false;
      if (newStatus === '1ST HALF') {
        defMin = 1;
        startClock = true;
      } else if (newStatus === 'HT') {
        defMin = 45;
        startClock = false;
      } else if (newStatus === '2ND HALF') {
        defMin = 46;
        startClock = true;
      } else if (newStatus === 'FT') {
        defMin = 90;
        startClock = false;
      }
      setEventMinute(defMin);
      const res = await api.updatePeriod(activeFixture._id, newStatus, defMin, startClock);
      if (res.success) {
        setActiveFixture(res.data);
      }
    } catch (err) {
      alert('Error updating match period: ' + err.message);
    }
  };

  // Toggle Play / Pause on Match Clock
  const handleToggleClock = async () => {
    if (!activeFixture) return;
    const nextRunning = !activeFixture.isClockRunning;
    try {
      const res = await api.updateClock(activeFixture._id, {
        isClockRunning: nextRunning,
        minute: activeFixture.minute || 0
      });
      if (res.success) {
        setActiveFixture(res.data);
      }
    } catch (err) {
      alert('Error toggling match clock: ' + err.message);
    }
  };

  // Direct minute jump
  const handleSetMinute = async (newMin) => {
    if (!activeFixture) return;
    const minVal = Math.max(0, Number(newMin) || 0);
    setEventMinute(minVal);
    try {
      const res = await api.updateClock(activeFixture._id, {
        minute: minVal,
        isClockRunning: activeFixture.isClockRunning
      });
      if (res.success) {
        setActiveFixture(res.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Minute adjust (+/- delta)
  const handleMinuteAdjust = async (delta) => {
    if (!activeFixture) return;
    const newMin = Math.max(0, (activeFixture.minute || 0) + delta);
    handleSetMinute(newMin);
  };

  // Event Logger Submit
  const handleLogEventSubmit = async (e) => {
    e.preventDefault();
    if (!activeFixture) return;

    const isSub = eventType === 'SUB_IN';
    if (isSub) {
      if (!subInPlayerId || !subOutPlayerId) {
        alert('Please select both Player Coming ON (IN) and Player Going OFF (OUT)');
        return;
      }
      if (subInPlayerId === subOutPlayerId) {
        alert('Player coming ON cannot be the same as the player going OFF');
        return;
      }
    }

    setEventLoading(true);
    setEventSuccessMsg('');

    try {
      const inP = isSub ? activeTeamSquad.find(p => String(p._id) === String(subInPlayerId)) : null;
      const outP = isSub ? activeTeamSquad.find(p => String(p._id) === String(subOutPlayerId)) : null;
      const subDesc = isSub
        ? `${inP ? `#${inP.jerseyNumber} ${inP.firstName} ${inP.lastName}` : 'Player'} on for ${outP ? `#${outP.jerseyNumber} ${outP.firstName} ${outP.lastName}` : 'Player'}`
        : eventDescription;

      const payload = {
        minute: Number(eventMinute),
        type: eventType,
        teamId: eventTeamId,
        playerId: isSub ? subInPlayerId : (eventPlayerId || null),
        assistPlayerId: isSub ? subOutPlayerId : (assistPlayerId || null),
        inPlayerId: isSub ? subInPlayerId : null,
        outPlayerId: isSub ? subOutPlayerId : null,
        description: subDesc || eventDescription
      };

      const res = await api.logMatchEvent(activeFixture._id, payload);
      if (res.success) {
        setEventSuccessMsg(isSub ? 'Substitution recorded and broadcasted!' : `${eventType} recorded and broadcasted!`);
        if (eventType === 'GOAL') {
          confetti({ particleCount: 60, spread: 80, origin: { y: 0.5 } });
        }
        setEventDescription('');
        setEventPlayerId('');
        setAssistPlayerId('');
        setSubInPlayerId('');
        setSubOutPlayerId('');
        setTimeout(() => setEventSuccessMsg(''), 4000);
      } else {
        alert(res.error || 'Failed to log event');
      }
    } catch (err) {
      alert('Error logging event: ' + err.message);
    } finally {
      setEventLoading(false);
    }
  };

  // Build sorted squad dropdown options for a specific timeline event
  const getSquadForEvent = (eventItem) => {
    const evtTeamId = String(eventItem?.team?._id || eventItem?.team || '');
    const hId = String(activeFixture?.homeTeam?._id || activeFixture?.homeTeam || '');
    const aId = String(activeFixture?.awayTeam?._id || activeFixture?.awayTeam || '');
    const baseSquad = evtTeamId === awayIdOrEmpty(aId)
      ? awayPlayers
      : (evtTeamId === hId ? homePlayers : [...homePlayers, ...awayPlayers]);

    const byId = new Map();
    for (const p of baseSquad) {
      if (p?._id) byId.set(String(p._id), p);
    }
    // Preserve currently linked players even if missing from active squad array
    for (const linked of [eventItem?.player, eventItem?.assistPlayer, eventItem?.inPlayer, eventItem?.outPlayer]) {
      if (linked && typeof linked === 'object' && linked._id && !byId.has(String(linked._id))) {
        byId.set(String(linked._id), linked);
      }
    }
    return Array.from(byId.values()).sort((a, b) => (Number(a.jerseyNumber) || 999) - (Number(b.jerseyNumber) || 999));
  };

  function awayIdOrEmpty(id) {
    return id || '__NONE__';
  }

  // Open Inline Event Editor (Minute, Scorer/Player, Assist, Sub Pair, Note)
  const handleStartEditEvent = (eventItem) => {
    if (!eventItem?._id) return;
    const isSub = eventItem.type === 'SUB_IN' || eventItem.type === 'SUB_OUT' || eventItem.type === 'SUBSTITUTION';
    const inP = eventItem.inPlayer || eventItem.player;
    const outP = eventItem.outPlayer || eventItem.assistPlayer;
    setEditingEventId(eventItem._id);
    setEditEventError('');
    setEditEventForm({
      minute: eventItem.minute ?? 0,
      playerId: String(eventItem.player?._id || eventItem.player || ''),
      assistPlayerId: String(eventItem.assistPlayer?._id || eventItem.assistPlayer || ''),
      inPlayerId: isSub ? String(inP?._id || inP || '') : '',
      outPlayerId: isSub ? String(outP?._id || outP || '') : '',
      description: eventItem.description || ''
    });
  };

  const handleCancelEditEvent = () => {
    setEditingEventId(null);
    setEditEventError('');
  };

  // Save Inline Edited Timeline Event
  const handleSaveEditEvent = async (eventItem) => {
    if (!eventItem?._id || !activeFixture?._id) return;
    if (editEventForm.minute === '' || editEventForm.minute === null || Number.isNaN(Number(editEventForm.minute))) {
      setEditEventError('Please enter a valid minute (0–130).');
      return;
    }
    const newMin = Math.min(130, Math.max(0, Math.round(Number(editEventForm.minute))));
    const isSub = eventItem.type === 'SUB_IN' || eventItem.type === 'SUB_OUT' || eventItem.type === 'SUBSTITUTION';

    if (eventItem.type === 'GOAL' && editEventForm.playerId && editEventForm.assistPlayerId && editEventForm.playerId === editEventForm.assistPlayerId) {
      setEditEventError('Goal scorer and assist player cannot be the same player.');
      return;
    }
    if (isSub && editEventForm.inPlayerId && editEventForm.outPlayerId && editEventForm.inPlayerId === editEventForm.outPlayerId) {
      setEditEventError('Player coming ON cannot be the same as player going OFF.');
      return;
    }

    setEditEventSaving(true);
    setEditEventError('');
    try {
      const payload = {
        minute: newMin,
        description: editEventForm.description
      };
      if (isSub) {
        const squad = getSquadForEvent(eventItem);
        const inObj = squad.find(p => String(p._id) === String(editEventForm.inPlayerId));
        const outObj = squad.find(p => String(p._id) === String(editEventForm.outPlayerId));
        payload.inPlayerId = editEventForm.inPlayerId || null;
        payload.outPlayerId = editEventForm.outPlayerId || null;
        payload.playerId = editEventForm.inPlayerId || null;
        payload.assistPlayerId = editEventForm.outPlayerId || null;
        if (inObj && outObj) {
          payload.description = `#${inObj.jerseyNumber ?? '?'} ${inObj.firstName} ${inObj.lastName} on for #${outObj.jerseyNumber ?? '?'} ${outObj.firstName} ${outObj.lastName}`;
        }
      } else {
        payload.playerId = editEventForm.playerId || null;
        if (eventItem.type === 'GOAL') {
          payload.assistPlayerId = editEventForm.assistPlayerId || null;
        }
      }

      const res = await api.updateMatchEvent(activeFixture._id, eventItem._id, payload);
      if (res.success) {
        if (res.data?.events) {
          setFixtureEvents(res.data.events);
        } else if (res.data?.event) {
          setFixtureEvents(prev =>
            prev
              .map(e => (e._id === eventItem._id ? res.data.event : e))
              .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))
          );
        }
        setEditingEventId(null);
        setFeedSuccessMsg('Event updated & player stats synced!');
        setTimeout(() => setFeedSuccessMsg(''), 3000);
      } else {
        setEditEventError(res.error || 'Failed to update event.');
      }
    } catch (err) {
      setEditEventError(err.message || 'Error updating event.');
    } finally {
      setEditEventSaving(false);
    }
  };

  // Delete Timeline Event
  const handleDeleteEvent = async (eventItem) => {
    if (!eventItem?._id || !activeFixture?._id) return;
    if (!confirm(`Are you sure you want to delete this ${eventItem.type} event at minute ${eventItem.minute}'?`)) return;

    try {
      const res = await api.deleteMatchEvent(activeFixture._id, eventItem._id);
      if (res.success) {
        setFixtureEvents(res.data?.events || (prev => prev.filter(e => e._id !== eventItem._id)));
        if (res.data?.fixture) {
          setActiveFixture(res.data.fixture);
          setFixtures(prev => prev.map(f => (f._id === res.data.fixture._id ? res.data.fixture : f)));
        }
      }
    } catch (err) {
      alert('Error deleting event: ' + err.message);
    }
  };

  // Create Fixture Submit
  const handleCreateFixtureSubmit = async (e) => {
    e.preventDefault();
    if (!homeTeamId || !awayTeamId) {
      setCreateFixtureErr('Please select both Home and Away teams');
      return;
    }
    if (homeTeamId === awayTeamId) {
      setCreateFixtureErr('Home and Away teams must be different');
      return;
    }

    setCreateFixtureLoading(true);
    setCreateFixtureErr('');
    setCreateFixtureMsg('');

    try {
      const payload = {
        homeTeam: homeTeamId,
        awayTeam: awayTeamId,
        stage,
        matchday: Number(matchday) || 1,
        leg: Number(leg) || 1,
        date: matchDate,
        time: matchTime,
        venue
      };

      const res = await api.createFixture(payload);
      if (res.success) {
        setCreateFixtureMsg('Fixture scheduled! Notice emails dispatched to both club managers.');
        loadAdminData();
        setTimeout(() => setCreateFixtureMsg(''), 5000);
      } else {
        setCreateFixtureErr(res.error || 'Failed to schedule fixture');
      }
    } catch (err) {
      setCreateFixtureErr(err.message || 'Error scheduling fixture');
    } finally {
      setCreateFixtureLoading(false);
    }
  };

  // Delete Fixture
  const handleDeleteFixture = async (fixtureId) => {
    if (!confirm('Are you sure you want to delete this fixture?')) return;
    try {
      const res = await api.deleteFixture(fixtureId);
      if (res.success) {
        setFixtures(prev => prev.filter(f => f._id !== fixtureId));
        if (selectedFixtureId === fixtureId) {
          setSelectedFixtureId(fixtures[0]?._id || '');
        }
      } else {
        alert(res.error || 'Could not delete fixture');
      }
    } catch (err) {
      alert(err.message || 'Error deleting fixture');
    }
  };

  // Force Recalculate Standings
  const handleRecalculateStandings = async () => {
    try {
      const res = await api.recalculateStandings();
      if (res.success) {
        setSyncMsg(res.message || 'Table standings & all player stats recalculated and broadcasted.');
        setTimeout(() => setSyncMsg(''), 4000);
      } else {
        alert(res.error || 'Failed to recalculate');
      }
    } catch (err) {
      alert(err.message || 'Error recalculating');
    }
  };

  // Active Team Players for Event Dropdown
  const activeTeamSquad =
    eventTeamId === (activeFixture?.homeTeam?._id || activeFixture?.homeTeam)
      ? homePlayers
      : awayPlayers;

  // -------------------------------------------------------------
  // VIEW A: Loading state
  // -------------------------------------------------------------
  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-[#0A0C10] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#00E676] border-t-transparent animate-spin"></div>
          <span className="text-xs font-mono text-slate-400">Verifying Administrative Clearance...</span>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW B: Isolated Admin Security Gate (Login)
  // -------------------------------------------------------------
  if (!adminUser) {
    return (
      <div className="admin-mobile-shell overflow-x-clip min-h-screen bg-[#0F172A] flex flex-col justify-center items-center p-4 safe-top safe-bottom selection:bg-[#00E676] selection:text-black">
        <div className="w-full max-w-sm bg-[#1E293B] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center mx-auto text-[#00E676] shadow-xl shadow-[#00E676]/10">
              <Shield className="w-7 h-7" />
            </div>
            <span className="inline-block text-[10px] font-mono font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30">
              ADMINISTRATIVE CLEARANCE
            </span>
            <h2 className="text-xl font-display font-black text-white tracking-tight">Skouted Youth League Ops</h2>
            <p className="text-xs text-slate-400">Championship Administration & Pitch-side Match Console</p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                placeholder="admin@skoutedleague.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full bg-[#0F172A] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00E676]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Master Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full bg-[#0F172A] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00E676]"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00E676] to-[#00C853] hover:from-[#34f195] hover:to-[#00E676] text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#00E676]/20 disabled:opacity-50 transition-all cursor-pointer"
            >
              <span>{loginLoading ? 'Authenticating...' : 'Enter Operations Portal'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 text-center border-t border-slate-800">
            <button
              type="button"
              onClick={onExit}
              className="text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              ← Return to Public Fan App
            </button>
          </div>

        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW C: Authenticated Admin Operations Dashboard
  // -------------------------------------------------------------
  const pendingTeams = adminTeams.filter(t => (t.verificationStatus || t.status) !== 'approved' && t.verificationStatus !== 'rejected');
  const pendingCount = adminStats?.pendingTeamsCount ?? pendingTeams.length;
  const liveMatchesCount = fixtures.filter(f => f.status.includes('HALF') || f.status === 'HT').length;

  const sidebarNavItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, badge: null },
    { id: 'teams', label: 'Team Approvals', icon: ShieldCheck, badge: pendingCount > 0 ? `${pendingCount} Pending` : null, isPendingAlert: pendingCount > 0 },
    { id: 'squads', label: 'Squad Directory', icon: Users, badge: null },
    { id: 'fixtures', label: '2-Leg Fixture Engine', icon: CalendarDays, badge: `${fixtures.length}` },
    { id: 'operator', label: 'Live Match Operator Pad', icon: Radio, badge: liveMatchesCount > 0 ? `${liveMatchesCount} LIVE` : null, isLive: liveMatchesCount > 0 },
    { id: 'trash', label: 'Trash & Recovery', icon: Trash2, badge: (trashData?.counts?.total > 0) ? `${trashData.counts.total}` : null, isTrashAlert: (trashData?.counts?.total > 0) },
    { id: 'social', label: 'Social Hub & Auto-Sync', icon: Radio, badge: 'AUTO' },
    { id: 'media', label: 'Media & Gallery', icon: Camera, badge: adminStats?.mediaCount ? `${adminStats.mediaCount}` : null },
    { id: 'settings', label: 'Settings', icon: Settings2, badge: leagueSettings?.transferWindowStatus === 'open' ? 'WINDOW' : null }
  ];

  const currentTabItem = sidebarNavItems.find(
    (item) => item.id === adminTab || (item.id === 'teams' && adminTab === 'clubs') || (item.id === 'settings' && (adminTab === 'transfer' || adminTab === 'system'))
  );

  return (
    <div className="admin-mobile-shell overflow-x-clip min-h-screen bg-[#0F172A] text-slate-100 flex flex-col font-sans selection:bg-[#00E676] selection:text-black">
      
      {/* 1. Mobile Fixed Top Brand Bar */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-800 px-3 min-h-[60px] py-2 safe-top flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setMobileDrawerOpen(true)}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700 cursor-pointer transition-colors flex items-center justify-center shrink-0"
            aria-label="Open Navigation Drawer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676] font-bold shadow-lg shadow-[#00E676]/10 shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-black text-xs tracking-tight text-white flex items-center gap-1.5">
                <span className="truncate">SKOUTED OPS</span>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30 shrink-0">
                  ADMIN
                </span>
              </div>
              <p className="text-[10px] text-[#00E676] font-mono font-semibold truncate">
                {currentTabItem?.label || 'League Operations'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {liveMatchesCount > 0 && (
            <button
              onClick={() => setAdminTab('operator')}
              className="px-2 py-1.5 min-h-[36px] rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 text-[10px] font-mono font-black flex items-center gap-1 cursor-pointer"
              title="Open Live Match Operator"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
              <span>{liveMatchesCount} LIVE</span>
            </button>
          )}
          <button
            onClick={async () => {
              if (isSyncingMobile) return;
              setIsSyncingMobile(true);
              try {
                await loadAdminData();
              } finally {
                setIsSyncingMobile(false);
              }
            }}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-slate-800 cursor-pointer transition-colors flex items-center justify-center"
            title="Sync Live Data"
            aria-label="Sync Live Data"
          >
            <RefreshCw className={`w-4 h-4 text-[#00E676] ${isSyncingMobile ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={onExit}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-slate-800 cursor-pointer transition-colors flex items-center justify-center"
            title="View Public League Site"
            aria-label="View Public League Site"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
          <button
            onClick={handleAdminLogout}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 cursor-pointer transition-colors flex items-center justify-center"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 2. Mobile Off-Canvas Drawer Menu */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-[100dvh] max-h-[100dvh] bg-[#0F172A] border-r border-slate-800 flex flex-col shadow-2xl z-10 safe-top safe-bottom overflow-hidden animate-in slide-in-from-left duration-200">
            <div className="shrink-0 p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676] shadow-lg shadow-[#00E676]/10">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-black text-sm text-white">SKOUTED OPS</div>
                  <div className="text-[10px] text-slate-400 font-mono">Executive Console</div>
                </div>
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-white/5 text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
                aria-label="Close Navigation Drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Drawer Nav Items */}
            <nav className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-1.5">
              {sidebarNavItems.map(item => {
                const Icon = item.icon;
                const active = adminTab === item.id || (item.id === 'teams' && adminTab === 'clubs');
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setAdminTab(item.id);
                      setMobileDrawerOpen(false);
                    }}
                    className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                      active
                        ? 'bg-[#00E676] text-black shadow-lg shadow-[#00E676]/20 font-black'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        active ? 'bg-black/25 text-black' : item.isPendingAlert ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : item.isLive ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-white/10 text-slate-300'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="shrink-0 p-4 border-t border-slate-800 space-y-3 bg-[#0B1120]">
              <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-900 border border-slate-800">
                <div className="w-8 h-8 rounded-xl bg-[#00E676]/20 text-[#00E676] font-bold flex items-center justify-center text-xs shrink-0">
                  {adminUser?.name?.charAt(0) || 'A'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate">{adminUser?.name || 'Administrator'}</div>
                  <div className="text-[10px] text-[#00E676] font-mono">Operations Lead</div>
                </div>
              </div>
              <button
                onClick={handleAdminLogout}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Main Body Container (Sidebar + Content) */}
      <div className="flex-1 flex min-w-0">
        
        {/* Desktop Collapsible Sidebar */}
        <aside className={`hidden lg:flex flex-col justify-between border-r border-slate-800 bg-[#0B1120] transition-all duration-300 relative shrink-0 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}>
          <div>
            {/* Sidebar Brand Header */}
            <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between">
              <div className={`flex items-center gap-2.5 overflow-hidden transition-all ${sidebarCollapsed ? 'justify-center w-full' : ''}`}>
                <div className="w-9 h-9 rounded-xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676] shrink-0 shadow-lg shadow-[#00E676]/10">
                  <Shield className="w-5 h-5" />
                </div>
                {!sidebarCollapsed && (
                  <div className="min-w-0">
                    <div className="font-display font-black text-xs tracking-tight text-white flex items-center gap-1.5">
                      <span>SKOUTED OPS</span>
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30">
                        PRO
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono truncate">Control Console</p>
                  </div>
                )}
              </div>

              {!sidebarCollapsed && (
                <button
                  onClick={() => setSidebarCollapsed(true)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                  title="Collapse Sidebar"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
            </div>

            {sidebarCollapsed && (
              <div className="py-2 px-3 flex justify-center border-b border-slate-800/50">
                <button
                  onClick={() => setSidebarCollapsed(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                  title="Expand Sidebar"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Sidebar Navigation Items */}
            <nav className="p-3 space-y-1.5">
              {sidebarNavItems.map(item => {
                const Icon = item.icon;
                const active = adminTab === item.id || (item.id === 'teams' && adminTab === 'clubs');
                return (
                  <button
                    key={item.id}
                    onClick={() => setAdminTab(item.id)}
                    className={`w-full px-3 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center cursor-pointer ${
                      sidebarCollapsed ? 'justify-center' : 'justify-between'
                    } ${
                      active
                        ? 'bg-[#00E676] text-black shadow-lg shadow-[#00E676]/20 font-black'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </div>

                    {!sidebarCollapsed && item.badge && (
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        active
                          ? 'bg-black/25 text-black'
                          : item.isPendingAlert
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                          : 'bg-white/10 text-slate-300'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer User Info */}
          <div className="p-3 border-t border-slate-800 space-y-2">
            {!sidebarCollapsed ? (
              <>
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="w-8 h-8 rounded-xl bg-[#00E676]/20 text-[#00E676] font-bold flex items-center justify-center text-xs shrink-0">
                    {adminUser?.name?.charAt(0) || 'A'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">{adminUser?.name}</div>
                    <div className="text-[10px] text-[#00E676] font-mono uppercase">Administrator</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={onExit}
                    className="py-1.5 px-2 rounded-xl bg-white/5 hover:bg-white/10 border border-slate-800 text-[11px] font-semibold text-slate-300 hover:text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    title="View public live site"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Public Site</span>
                  </button>

                  <button
                    onClick={handleAdminLogout}
                    className="py-1.5 px-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-[11px] font-semibold text-rose-400 hover:text-rose-300 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    title="Sign out of Admin"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Logout</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <button
                  onClick={onExit}
                  className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                  title="View public live site"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
                <button
                  onClick={handleAdminLogout}
                  className="w-10 h-10 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 flex items-center justify-center cursor-pointer"
                  title="Sign out of Admin"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Right-Hand Scrollable Content Panel */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          
          {/* Desktop Top Header Bar */}
          <header className="hidden lg:flex items-center justify-between px-6 h-16 border-b border-slate-800 bg-[#0F172A]/90 backdrop-blur-md sticky top-0 z-30">
            <div className="flex items-center gap-3">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Workspace / <strong className="text-white capitalize">{adminTab.replace('-', ' ')}</strong>
              </div>
              {liveMatchesCount > 0 && (
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-mono font-bold">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  <span>{liveMatchesCount} MATCH IN PROGRESS</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => loadAdminData()}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-slate-800 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Refresh Live Data"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#00E676]" />
                <span>Sync Data</span>
              </button>

              <button
                onClick={onExit}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-slate-800 text-xs font-bold text-slate-200 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#00E676]" />
                <span>Public Site</span>
              </button>
            </div>
          </header>

          {/* Real-time Metric Summary Cards (Overview-only on mobile for clean focus; always visible on lg desktop) */}
          <div className={`px-3 sm:px-6 pt-3 sm:pt-5 pb-1 ${adminTab === 'overview' ? 'block' : 'hidden lg:block'}`}>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-4">
              
              {/* Card 1: Total Registered Teams */}
              <div 
                onClick={() => setAdminTab('teams')}
                className={`p-3 sm:p-4 rounded-2xl bg-[#1E293B]/80 hover:bg-[#1E293B] border transition-all cursor-pointer group ${
                  adminTab === 'teams' ? 'border-[#00E676] shadow-lg shadow-[#00E676]/10' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Total Teams</span>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#00E676]/10 text-[#00E676] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black font-mono text-white mt-1.5 sm:mt-2">
                  {adminStats.teamsCount || teams.length}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                  <span className="text-[#00E676] font-bold">{adminStats.approvedTeamsCount || adminTeams.filter(t => t.verificationStatus === 'approved').length}</span>
                  <span>accredited</span>
                </div>
              </div>

              {/* Card 2: Pending Approvals */}
              <div 
                onClick={() => setAdminTab('teams')}
                className={`p-3 sm:p-4 rounded-2xl bg-[#1E293B]/80 hover:bg-[#1E293B] border transition-all cursor-pointer group ${
                  pendingCount > 0 ? 'border-amber-500/40 bg-amber-500/5' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Pending Review</span>
                  <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${
                    pendingCount > 0 ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'
                  }`}>
                    <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black font-mono text-white mt-1.5 sm:mt-2 flex items-center gap-1.5 flex-wrap">
                  <span>{pendingCount}</span>
                  {pendingCount > 0 && (
                    <span className="text-[9px] sm:text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 animate-pulse">
                      Action Req.
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {pendingCount > 0 ? 'Awaiting accreditation' : 'All teams reviewed'}
                </div>
              </div>

              {/* Card 3: Total Players */}
              <div 
                onClick={() => setAdminTab('squads')}
                className={`p-3 sm:p-4 rounded-2xl bg-[#1E293B]/80 hover:bg-[#1E293B] border transition-all cursor-pointer group ${
                  adminTab === 'squads' ? 'border-sky-500 shadow-lg shadow-sky-500/10' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Total Players</span>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black font-mono text-white mt-1.5 sm:mt-2">
                  {adminStats.playersCount || (adminTeams.reduce((sum, t) => sum + (t.squadCount || 0), 0) || '350+')}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  Squad directory size
                </div>
              </div>

              {/* Card 4: Active Fixtures */}
              <div 
                onClick={() => setAdminTab('fixtures')}
                className={`p-3 sm:p-4 rounded-2xl bg-[#1E293B]/80 hover:bg-[#1E293B] border transition-all cursor-pointer group ${
                  adminTab === 'fixtures' ? 'border-indigo-500 shadow-lg shadow-indigo-500/10' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Fixtures</span>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black font-mono text-white mt-1.5 sm:mt-2 flex items-center gap-1.5 flex-wrap">
                  <span>{fixtures.length}</span>
                  {liveMatchesCount > 0 && (
                    <span className="text-[9px] sm:text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse">
                      {liveMatchesCount} LIVE
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {fixtures.filter(f => f.status === 'FT').length} matches concluded
                </div>
              </div>

              {/* Card 5: Gallery & Media Photos */}
              <div 
                onClick={() => setAdminTab('media')}
                className={`p-3 sm:p-4 rounded-2xl bg-[#1E293B]/80 hover:bg-[#1E293B] border transition-all cursor-pointer group ${
                  adminTab === 'media' ? 'border-[#00E676] shadow-lg shadow-[#00E676]/10' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Media & Photos</span>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black font-mono text-white mt-1.5 sm:mt-2">
                  {adminStats.mediaCount || '15+'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  Cloudinary assets
                </div>
              </div>

              {/* Card 6: Social Media Reels & Feeds */}
              <div 
                onClick={() => setAdminTab('social')}
                className={`p-3 sm:p-4 rounded-2xl bg-[#1E293B]/80 hover:bg-[#1E293B] border transition-all cursor-pointer group ${
                  adminTab === 'social' ? 'border-[#00E676] shadow-lg shadow-[#00E676]/10' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Social Feeds</span>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Radio className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black font-mono text-white mt-1.5 sm:mt-2">
                  AUTO
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  YouTube & IG Sync
                </div>
              </div>

            </div>
          </div>

          {/* Main Tab Content */}
          <main className="px-3 sm:px-6 py-3 sm:py-4 flex-1 space-y-5 sm:space-y-6 pb-28 lg:pb-12">

            {/* Mobile Quick Section Switcher Strip */}
            <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
              {sidebarNavItems.map(item => {
                const Icon = item.icon;
                const active = adminTab === item.id || (item.id === 'teams' && adminTab === 'clubs') || (item.id === 'settings' && (adminTab === 'transfer' || adminTab === 'system'));
                const shortLabelMap = {
                  overview: 'Overview',
                  teams: 'Approvals',
                  squads: 'Squads',
                  fixtures: 'Fixtures',
                  operator: 'Live Ops',
                  trash: 'Trash',
                  social: 'Social',
                  media: 'Media',
                  settings: 'Settings'
                };
                return (
                  <button
                    key={item.id}
                    onClick={() => setAdminTab(item.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 border shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#00E676] text-black border-[#00E676] shadow-md shadow-[#00E676]/20 font-black'
                        : 'bg-[#121622] border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{shortLabelMap[item.id] || item.label}</span>
                    {item.isLive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                    )}
                    {item.isPendingAlert && (
                      <span className={`text-[9px] font-mono font-black px-1.5 py-0.2 rounded-full ${active ? 'bg-black/20 text-black' : 'bg-amber-500/20 text-amber-300'}`}>
                        {pendingCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            
            {/* ========================================================= */}
            {/* OVERVIEW WORKSPACE */}
            {/* ========================================================= */}
            {adminTab === 'overview' && (
              <div className="space-y-6">
                
                {/* Executive Welcome Hero */}
                <div className="relative overflow-hidden bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#0B1120] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-[#00E676]/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/3" />
                  <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-2xl">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E676]/15 border border-[#00E676]/30 text-[#00E676] text-xs font-mono font-bold tracking-wide">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>EXECUTIVE TOURNAMENT CONTROL</span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-display font-black text-white tracking-tight">
                        Skouted Youth Championship 2026/27
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Welcome, <strong className="text-white">{adminUser.name}</strong>. Real-time pitch-side operations, 2-leg algorithmic tournament scheduling, club accreditation, and centralized media command.
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-2 text-xs font-mono">
                        <span className="px-2.5 py-1 rounded-lg bg-black/40 border border-slate-800 text-slate-300">
                          Season: <strong className="text-[#00E676]">{leagueSettings?.seasonPhase?.replace('_', ' ').toUpperCase() || 'PRE SEASON'}</strong>
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-black/40 border border-slate-800 text-slate-300">
                          Transfer Window: <strong className={leagueSettings?.transferWindowStatus === 'open' ? 'text-[#00E676]' : 'text-slate-400'}>
                            {leagueSettings?.transferWindowStatus === 'open' ? 'OPEN' : 'CLOSED'}
                          </strong>
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-black/40 border border-slate-800 text-slate-300">
                          Squad Ceiling: <strong className="text-white">35 Max</strong>
                        </span>
                      </div>
                    </div>

                    {/* Quick Launchpad Buttons */}
                    <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full sm:w-auto shrink-0">
                      <button
                        onClick={() => {
                          setAutoScheduleErrMsg('');
                          setAutoScheduleSuccessMsg('');
                          setShowAutoScheduleModal(true);
                        }}
                        className="px-5 py-3 rounded-2xl bg-gradient-to-r from-[#00E676] to-[#00C853] hover:from-[#34f195] hover:to-[#00E676] text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-xl shadow-[#00E676]/25 transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                      >
                        <Wand2 className="w-4 h-4 text-black" />
                        <span>Generate 2-Leg Schedule</span>
                      </button>

                      <button
                        onClick={() => setAdminTab('operator')}
                        className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 border border-slate-700 transition-all cursor-pointer"
                      >
                        <Radio className="w-4 h-4 text-[#00E676]" />
                        <span>Launch Operator Pad</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Two Column Grid: Pending Review Queue & Live/Upcoming Match Spotlight */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* 1. Pending Approvals Queue */}
                  <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-sm text-white">Pending Team Approvals</h3>
                          <p className="text-[11px] text-slate-400">Clubs awaiting official accreditation review</p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setTeamStatusFilter('pending');
                          setAdminTab('teams');
                        }}
                        className="text-xs font-bold text-[#00E676] hover:underline"
                      >
                        View All ({pendingCount}) →
                      </button>
                    </div>

                    {pendingTeams.length === 0 ? (
                      <div className="py-8 text-center space-y-2">
                        <div className="w-10 h-10 rounded-full bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center mx-auto text-[#00E676]">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div className="text-xs font-bold text-white">All Teams Accredited</div>
                        <p className="text-[11px] text-slate-400">No registered clubs are currently awaiting administrative review.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {pendingTeams.slice(0, 3).map(t => (
                          <div key={t._id} className="p-3.5 rounded-2xl bg-[#0F172A] border border-slate-800 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 p-1 flex items-center justify-center shrink-0">
                                {t.logo ? (
                                  <img src={t.logo} alt="" className="w-full h-full object-contain" />
                                ) : (
                                  <span className="font-mono font-black text-xs text-[#00E676]">{t.shortCode || 'FC'}</span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-xs text-white truncate">{t.name}</div>
                                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                  Mgr: {t.managerName || 'Manager'} • {t.homeGround || 'Ground'}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => handleApproveTeam(t._id)}
                                disabled={verifyingTeamId === t._id}
                                className="p-2 rounded-xl bg-[#00E676] hover:bg-[#00c968] text-black font-extrabold text-xs transition-all shadow cursor-pointer disabled:opacity-50"
                                title="Approve Team"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleOpenRejectModal(t)}
                                disabled={verifyingTeamId === t._id}
                                className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 transition-all cursor-pointer"
                                title="Reject Registration"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 2. Match Operations Spotlight */}
                  <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676]">
                          <Radio className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-sm text-white">Live Match Spotlight</h3>
                          <p className="text-[11px] text-slate-400">Current active fixture or next scheduled match</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setAdminTab('fixtures')}
                        className="text-xs font-bold text-[#00E676] hover:underline"
                      >
                        All Fixtures →
                      </button>
                    </div>

                    {(() => {
                      const live = fixtures.find(f => f.status.includes('HALF') || f.status === 'HT');
                      const target = live || fixtures[0];

                      if (!target) {
                        return (
                          <div className="py-8 text-center space-y-2">
                            <Calendar className="w-8 h-8 text-slate-600 mx-auto" />
                            <div className="text-xs font-bold text-white">No Fixtures Scheduled</div>
                            <p className="text-[11px] text-slate-400">Use the 2-Leg Engine to generate tournament fixtures.</p>
                          </div>
                        );
                      }

                      return (
                        <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                            <span>{target.stage} • Leg {target.leg || 1} • {target.venue}</span>
                            <span className={`px-2 py-0.5 rounded-full font-bold ${
                              target.status.includes('HALF') || target.status === 'HT'
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse'
                                : 'bg-white/10 text-slate-300'
                            }`}>
                              {target.status}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 items-center text-center py-2">
                            <div className="space-y-1">
                              <div className="font-bold text-xs text-white truncate">{target.homeTeam?.name || 'Home'}</div>
                              <div className="text-[10px] font-mono text-slate-400">{target.homeTeam?.shortCode}</div>
                            </div>

                            <div className="text-2xl font-mono font-black text-white">
                              {target.homeScore ?? 0} : {target.awayScore ?? 0}
                            </div>

                            <div className="space-y-1">
                              <div className="font-bold text-xs text-white truncate">{target.awayTeam?.name || 'Away'}</div>
                              <div className="text-[10px] font-mono text-slate-400">{target.awayTeam?.shortCode}</div>
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              setSelectedFixtureId(target._id);
                              setAdminTab('operator');
                            }}
                            className="w-full py-2.5 rounded-xl bg-[#00E676]/15 hover:bg-[#00E676]/25 border border-[#00E676]/30 text-[#00E676] font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                          >
                            <Radio className="w-3.5 h-3.5" />
                            <span>Open in Pitch-side Operator Pad</span>
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                </div>

              </div>
            )}

            {/* ========================================================= */}
            {/* SQUAD DIRECTORY & ROSTER OVERVIEW */}
            {/* ========================================================= */}
            {adminTab === 'squads' && (
              <div className="space-y-5">
                <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-base text-white tracking-tight">Squad Directory & Player Accreditation</h3>
                        <p className="text-xs text-slate-400">Browse official squads, inspect athlete eligibility, and print match sheets.</p>
                      </div>
                    </div>

                    <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
                      <strong className="text-[#00E676]">{adminTeams.length}</strong> Participating Clubs
                    </span>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Select Club to Inspect Squad Roster:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                      {adminTeams.map(t => {
                        const isSelected = selectedTeamForRoster?._id === t._id;
                        return (
                          <button
                            key={t._id}
                            onClick={() => handleOpenRoster(t)}
                            className={`min-h-[56px] p-3 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#00E676]/15 border-[#00E676] text-white shadow-lg shadow-[#00E676]/10'
                                : 'bg-[#0F172A] border-slate-800 hover:border-slate-700 text-slate-300'
                            }`}
                          >
                            <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 p-1 flex items-center justify-center shrink-0">
                              {t.logo ? (
                                <img src={t.logo} alt="" className="w-full h-full object-contain" />
                              ) : (
                                <span className="font-mono font-black text-[11px] text-[#00E676]">{t.shortCode || 'FC'}</span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-xs truncate">{t.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono flex items-center justify-between">
                                <span>{t.shortCode}</span>
                                <span className="text-[#00E676] font-bold">{t.squadCount ?? 0} players</span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
        
        {/* ========================================================= */}
        {/* 1. MATCHDAY OPERATOR PAD (Pitch-side console) */}
        {/* ========================================================= */}
        {adminTab === 'operator' && (
          <div className="space-y-4">
            
            {/* Fixture Selector Strip */}
            <div className="bg-[#121520] border border-[#222738] rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300 shrink-0">
                <Radio className="w-4 h-4 text-rose-500 animate-pulse" />
                <span>Select Target Match:</span>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 sm:justify-end">
                <div className="relative sm:w-52">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={operatorFixtureSearch}
                    onChange={(e) => setOperatorFixtureSearch(e.target.value)}
                    placeholder="Filter club or week..."
                    className="w-full min-h-[42px] bg-[#090B10] border border-[#232838] rounded-xl pl-8 pr-7 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
                  />
                  {operatorFixtureSearch && (
                    <button
                      type="button"
                      onClick={() => setOperatorFixtureSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <select
                  value={selectedFixtureId}
                  onChange={(e) => setSelectedFixtureId(e.target.value)}
                  className="min-h-[42px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-rose-500 flex-1 sm:max-w-md"
                >
                  {fixtures.length === 0 ? (
                    <option value="">No fixtures scheduled yet</option>
                  ) : (
                    fixtures
                      .filter(f => {
                        if (f._id === selectedFixtureId) return true;
                        const tokens = operatorFixtureSearch
                          .toLowerCase()
                          .replace(/\b(vs|v)\b/g, ' ')
                          .split(/[\s,/|-]+/)
                          .filter(Boolean);
                        if (!tokens.length) return true;
                        const hay = `${f.homeTeam?.name || ''} ${f.homeTeam?.shortCode || ''} ${f.awayTeam?.name || ''} ${f.awayTeam?.shortCode || ''} ${f.stage || ''} week ${f.matchday || ''} md ${f.matchday || ''} ${f.status || ''} ${f.date || ''}`.toLowerCase();
                        return tokens.every(tok => hay.includes(tok));
                      })
                      .map(f => (
                        <option key={f._id} value={f._id}>
                          [{f.status}] {f.homeTeam?.shortCode || f.homeTeam?.name || 'Home'} vs {f.awayTeam?.shortCode || f.awayTeam?.name || 'Away'} ({f.homeScore ?? 0}-{f.awayScore ?? 0}) • Wk {f.matchday || 1}
                        </option>
                      ))
                  )}
                </select>
              </div>
            </div>

            {!activeFixture ? (
              <div className="glass-card rounded-3xl p-10 sm:p-12 text-center text-slate-400 space-y-3">
                <Calendar className="w-10 h-10 mx-auto text-slate-600" />
                <h4 className="font-bold text-white text-base">No Match Selected</h4>
                <p className="text-xs">Schedule fixtures first in the "Fixtures & Schedule" tab to begin matchday operations.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 lg:items-start gap-4">
                
                {/* 1. Scoreboard, Clock Strip & Period Switcher (Order 1 on mobile, Left 2 Cols Row 1 on Desktop) */}
                <div className="lg:col-span-2 order-1 bg-[#131622] border border-[#232838] rounded-3xl p-4 sm:p-6 shadow-xl relative overflow-hidden space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/5 text-[10px] sm:text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                    <span className="truncate">{activeFixture.stage} • {activeFixture.venue}</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 font-bold shrink-0">
                      {activeFixture.status}
                    </span>
                  </div>

                  {/* Teams & Scoreline Row */}
                  <div className="grid grid-cols-3 items-center gap-2 py-2 sm:py-4 text-center">
                    {/* Home */}
                    <div className="flex flex-col items-center min-w-0">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#1C2030] border border-[#2B3145] p-2 flex items-center justify-center mb-1.5 shadow-lg">
                        {activeFixture.homeTeam?.logo ? (
                          <img src={activeFixture.homeTeam.logo} alt="" className="w-full h-full object-contain" />
                        ) : (
                          <span className="font-black text-xs sm:text-sm text-[#00E676]">{activeFixture.homeTeam?.shortCode || 'HOM'}</span>
                        )}
                      </div>
                      <h4 className="font-extrabold text-xs sm:text-sm text-white line-clamp-1 w-full px-1">{activeFixture.homeTeam?.name || 'Home'}</h4>
                      <span className="text-[10px] sm:text-[11px] font-mono text-slate-400">{activeFixture.homeTeam?.shortCode}</span>
                      
                      {/* Quick +/- score */}
                      <div className="flex items-center gap-2 mt-2.5">
                        <button
                          onClick={() => handleQuickScore(-1, 0)}
                          className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 text-slate-300 font-bold flex items-center justify-center cursor-pointer transition-all"
                          aria-label="Decrement Home Score"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleQuickScore(1, 0)}
                          className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-[#00E676] hover:bg-[#00c968] active:scale-95 text-black font-extrabold flex items-center justify-center shadow shadow-[#00E676]/25 cursor-pointer transition-all"
                          aria-label="Increment Home Score"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Center Score Digits & Compact Minute Badge */}
                    <div className="flex flex-col items-center justify-center">
                      <div className="text-3xl sm:text-5xl font-mono font-black text-white tracking-wider flex items-center gap-1.5 sm:gap-2">
                        <span>{activeFixture.homeScore || 0}</span>
                        <span className="text-slate-600">:</span>
                        <span>{activeFixture.awayScore || 0}</span>
                      </div>
                      
                      <div className={`mt-2.5 flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full border text-xs font-mono font-bold transition-all shadow-inner ${
                        activeFixture.isClockRunning
                          ? 'bg-[#00E676]/10 border-[#00E676]/30 text-[#00E676]'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      }`}>
                        <Clock className={`w-3.5 h-3.5 ${activeFixture.isClockRunning ? 'animate-spin text-[#00E676]' : 'text-amber-400'}`} />
                        <span className="text-sm font-black tracking-wider">{activeFixture.minute || 0}'</span>
                        <span className={`w-2 h-2 rounded-full ${activeFixture.isClockRunning ? 'bg-[#00E676] animate-ping' : 'bg-amber-400'}`} />
                        <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider">
                          {activeFixture.isClockRunning ? 'LIVE' : 'PAUSED'}
                        </span>
                      </div>
                    </div>

                    {/* Away */}
                    <div className="flex flex-col items-center min-w-0">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#1C2030] border border-[#2B3145] p-2 flex items-center justify-center mb-1.5 shadow-lg">
                        {activeFixture.awayTeam?.logo ? (
                          <img src={activeFixture.awayTeam.logo} alt="" className="w-full h-full object-contain" />
                        ) : (
                          <span className="font-black text-xs sm:text-sm text-[#00E676]">{activeFixture.awayTeam?.shortCode || 'AWY'}</span>
                        )}
                      </div>
                      <h4 className="font-extrabold text-xs sm:text-sm text-white line-clamp-1 w-full px-1">{activeFixture.awayTeam?.name || 'Away'}</h4>
                      <span className="text-[10px] sm:text-[11px] font-mono text-slate-400">{activeFixture.awayTeam?.shortCode}</span>
                      
                      {/* Quick +/- score */}
                      <div className="flex items-center gap-2 mt-2.5">
                        <button
                          onClick={() => handleQuickScore(0, -1)}
                          className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 text-slate-300 font-bold flex items-center justify-center cursor-pointer transition-all"
                          aria-label="Decrement Away Score"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleQuickScore(0, 1)}
                          className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-[#00E676] hover:bg-[#00c968] active:scale-95 text-black font-extrabold flex items-center justify-center shadow shadow-[#00E676]/25 cursor-pointer transition-all"
                          aria-label="Increment Away Score"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Dedicated Full-Width Match Clock Control Strip */}
                  <div className="bg-[#0B0E17] border border-white/5 rounded-2xl p-3 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      {/* Play / Pause Toggle Button */}
                      <button
                        onClick={handleToggleClock}
                        className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all shadow flex items-center justify-center gap-2 cursor-pointer ${
                          activeFixture.isClockRunning
                            ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40'
                            : 'bg-[#00E676] hover:bg-[#00c864] text-black font-black'
                        }`}
                        title={activeFixture.isClockRunning ? 'Pause match timer' : 'Start match timer'}
                      >
                        {activeFixture.isClockRunning ? (
                          <>
                            <Pause className="w-3.5 h-3.5 fill-current" />
                            <span>Pause Timer</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Start Timer</span>
                          </>
                        )}
                      </button>

                      {/* Direct Exact Minute Setter */}
                      <div className="flex items-center gap-1.5 font-mono">
                        <input
                          type="number"
                          min="0"
                          max="130"
                          placeholder={`${activeFixture.minute || 0}'`}
                          value={directMinuteInput}
                          onChange={(e) => setDirectMinuteInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && directMinuteInput !== '') {
                              handleSetMinute(directMinuteInput);
                              setDirectMinuteInput('');
                            }
                          }}
                          className="flex-1 sm:w-20 min-h-[42px] bg-black/50 border border-white/15 rounded-xl px-3 py-1.5 text-center text-xs text-white placeholder-slate-500 font-bold focus:outline-none focus:border-[#00E676]"
                          title="Type minute and hit Set"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (directMinuteInput !== '') {
                              handleSetMinute(directMinuteInput);
                              setDirectMinuteInput('');
                            }
                          }}
                          className="min-h-[42px] px-4 py-1.5 rounded-xl bg-[#00E676] hover:bg-[#00c864] text-black font-extrabold uppercase tracking-wider text-xs shadow cursor-pointer shrink-0"
                        >
                          Set Min
                        </button>
                      </div>
                    </div>

                    {/* Quick Adjust Minute Stepper */}
                    <div className="grid grid-cols-4 gap-1.5 text-xs font-mono font-bold">
                      <button onClick={() => handleMinuteAdjust(-5)} className="min-h-[40px] px-2 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white cursor-pointer" title="Rewind 5 minutes">
                        -5m
                      </button>
                      <button onClick={() => handleMinuteAdjust(-1)} className="min-h-[40px] px-2 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white cursor-pointer" title="Rewind 1 minute">
                        -1m
                      </button>
                      <button onClick={() => handleMinuteAdjust(1)} className="min-h-[40px] px-2 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white cursor-pointer" title="Forward 1 minute">
                        +1m
                      </button>
                      <button onClick={() => handleMinuteAdjust(5)} className="min-h-[40px] px-2 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white cursor-pointer" title="Forward 5 minutes">
                        +5m
                      </button>
                    </div>
                  </div>

                  {/* Period Switcher Toolbar */}
                  <div className="pt-3 border-t border-white/5">
                    <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2 font-bold">
                      Switch Match Period:
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-bold font-mono">
                      {[
                        { id: '1ST HALF', label: '1st Half' },
                        { id: 'HT', label: 'Half Time (HT)' },
                        { id: '2ND HALF', label: '2nd Half' },
                        { id: 'FT', label: 'Full Time (FT)' },
                        { id: 'PENS', label: 'Shootout', spanFullMobile: true }
                      ].map(period => (
                        <button
                          key={period.id}
                          onClick={() => handlePeriodSwitch(period.id)}
                          className={`min-h-[42px] py-2.5 px-2 rounded-xl text-center transition-all border cursor-pointer ${
                            period.spanFullMobile ? 'col-span-2 sm:col-span-1' : ''
                          } ${
                            activeFixture.status === period.id
                              ? 'bg-rose-500 border-rose-500 text-white shadow-md shadow-rose-500/20'
                              : 'bg-[#090B10] border-[#222738] text-slate-400 hover:text-white'
                          }`}
                        >
                          {period.label}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>

                {/* 2. Pitch-side Event Recorder Card (Order 2 on mobile right below Scoreboard; Right Col spanning 2 rows on Desktop) */}
                <div className="lg:col-span-1 lg:row-span-2 order-2 space-y-4">
                  <div className="bg-[#131622] border border-[#232838] rounded-3xl p-4 sm:p-5 space-y-4 shadow-xl">
                    <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                      <Radio className="w-4 h-4 text-rose-500" />
                      <h4 className="font-extrabold text-sm text-white">Event Recorder</h4>
                    </div>

                    {eventSuccessMsg && (
                      <div className="p-3 bg-[#00E676]/10 border border-[#00E676]/30 text-[#00E676] text-xs rounded-xl flex items-center gap-2">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>{eventSuccessMsg}</span>
                      </div>
                    )}

                    <form onSubmit={handleLogEventSubmit} className="space-y-3.5">
                      
                      {/* One-Tap Event Type Grid */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Event Type
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { id: 'GOAL', label: '⚽ Goal' },
                            { id: 'SUB_IN', label: '🔄 Sub' },
                            { id: 'YELLOW_CARD', label: '🟨 Yellow' },
                            { id: 'RED_CARD', label: '🟥 Red' },
                            { id: 'OWN_GOAL', label: '🥅 Own Goal' },
                            { id: 'VAR', label: '📺 VAR' }
                          ].map(evtOpt => (
                            <button
                              key={evtOpt.id}
                              type="button"
                              onClick={() => setEventType(evtOpt.id)}
                              className={`min-h-[44px] py-2 px-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer flex items-center justify-center text-center ${
                                eventType === evtOpt.id
                                  ? 'bg-[#00E676]/20 border-[#00E676] text-[#00E676] shadow-sm shadow-[#00E676]/20'
                                  : 'bg-[#090B10] border-[#232838] text-slate-300 hover:text-white'
                              }`}
                            >
                              {evtOpt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Team Selector */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Team
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setEventTeamId(activeFixture.homeTeam?._id || activeFixture.homeTeam)}
                            className={`min-h-[44px] py-2.5 px-2 rounded-xl text-xs font-bold truncate border cursor-pointer transition-all ${
                              eventTeamId === (activeFixture.homeTeam?._id || activeFixture.homeTeam)
                                ? 'bg-[#00E676] text-black border-[#00E676]'
                                : 'bg-[#090B10] border-[#232838] text-slate-300'
                            }`}
                          >
                            {activeFixture.homeTeam?.name || 'Home'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEventTeamId(activeFixture.awayTeam?._id || activeFixture.awayTeam)}
                            className={`min-h-[44px] py-2.5 px-2 rounded-xl text-xs font-bold truncate border cursor-pointer transition-all ${
                              eventTeamId === (activeFixture.awayTeam?._id || activeFixture.awayTeam)
                                ? 'bg-[#00E676] text-black border-[#00E676]'
                                : 'bg-[#090B10] border-[#232838] text-slate-300'
                            }`}
                          >
                            {activeFixture.awayTeam?.name || 'Away'}
                          </button>
                        </div>
                      </div>

                      {/* Substitution Dual Selector (IN & OUT) */}
                      {eventType === 'SUB_IN' ? (
                        <div className="p-3 rounded-2xl bg-[#090B10] border border-[#2A3144] space-y-3 shadow-inner">
                          <div className="flex items-center justify-between border-b border-white/5 pb-2">
                            <span className="text-[11px] font-extrabold text-white flex items-center gap-1.5 uppercase tracking-wider">
                              <ArrowRightLeft className="w-3.5 h-3.5 text-[#00E676]" />
                              <span>Official Substitution Pair</span>
                            </span>
                            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">
                              Match Action
                            </span>
                          </div>

                          {/* Player Coming ON (IN) */}
                          <div className="space-y-1">
                            <label className="flex items-center justify-between text-[11px] font-bold text-[#00E676]">
                              <span className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-[#00E676] animate-pulse"></span>
                                <span>Player Coming ON (IN) *</span>
                              </span>
                              <span className="text-[9px] font-mono text-emerald-400/90 bg-emerald-500/15 px-1.5 py-0.2 rounded border border-emerald-500/30">
                                Substitute
                              </span>
                            </label>
                            <select
                              value={subInPlayerId}
                              onChange={(e) => setSubInPlayerId(e.target.value)}
                              className="w-full min-h-[44px] bg-[#121522] border border-[#00E676]/40 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#00E676] font-medium"
                            >
                              <option value="">-- Select Player Entering (IN) --</option>
                              {activeTeamSquad.map(p => (
                                <option key={p._id} value={p._id}>
                                  #{p.jerseyNumber} {p.firstName} {p.lastName} ({p.position})
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Player Going OFF (OUT) */}
                          <div className="space-y-1">
                            <label className="flex items-center justify-between text-[11px] font-bold text-rose-400">
                              <span className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                                <span>Player Going OFF (OUT) *</span>
                              </span>
                              <span className="text-[9px] font-mono text-rose-400/90 bg-rose-500/15 px-1.5 py-0.2 rounded border border-rose-500/30">
                                Starter Leaving
                              </span>
                            </label>
                            <select
                              value={subOutPlayerId}
                              onChange={(e) => setSubOutPlayerId(e.target.value)}
                              className="w-full min-h-[44px] bg-[#121522] border border-rose-500/40 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 font-medium"
                            >
                              <option value="">-- Select Player Leaving (OUT) --</option>
                              {activeTeamSquad.map(p => (
                                <option key={p._id} value={p._id}>
                                  #{p.jerseyNumber} {p.firstName} {p.lastName} ({p.position})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ) : (
                        /* Standard Single Player Selector */
                        <div>
                          <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Player
                          </label>
                          <select
                            value={eventPlayerId}
                            onChange={(e) => setEventPlayerId(e.target.value)}
                            className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 font-medium"
                          >
                            <option value="">-- Select Squad Player --</option>
                            {activeTeamSquad.map(p => (
                              <option key={p._id} value={p._id}>
                                #{p.jerseyNumber} {p.firstName} {p.lastName} ({p.position})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Assist Player (only for Goal) */}
                      {eventType === 'GOAL' && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Assist By (Optional)
                          </label>
                          <select
                            value={assistPlayerId}
                            onChange={(e) => setAssistPlayerId(e.target.value)}
                            className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 font-medium"
                          >
                            <option value="">-- No Assist / Solo --</option>
                            {activeTeamSquad.map(p => (
                              <option key={p._id} value={p._id}>
                                #{p.jerseyNumber} {p.firstName} {p.lastName} ({p.position})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Minute */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Minute
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="130"
                          value={eventMinute}
                          onChange={(e) => setEventMinute(e.target.value)}
                          className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-rose-500"
                        />
                      </div>

                      {/* Note */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Description Note
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Header from corner kick"
                          value={eventDescription}
                          onChange={(e) => setEventDescription(e.target.value)}
                          className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={eventLoading}
                        className="w-full min-h-[48px] py-3.5 rounded-xl bg-[#00E676] hover:bg-[#00c968] text-black font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-[#00E676]/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 mt-2"
                      >
                        <Check className="w-4 h-4" />
                        <span>{eventLoading ? 'Recording...' : 'Log & Broadcast Event'}</span>
                      </button>

                    </form>
                  </div>
                </div>

                {/* 3. Match In-Game Events Timeline (Order 3 on mobile; Left 2 Cols Row 2 on Desktop) */}
                <div className="lg:col-span-2 order-3 bg-[#131622] border border-[#232838] rounded-3xl p-4 sm:p-5 space-y-3 shadow-xl">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                      <Flame className="w-4 h-4 text-[#FFB800]" />
                      <span>Live Event Feed ({fixtureEvents.length})</span>
                    </h4>
                    {feedSuccessMsg && (
                      <span className="text-[11px] font-bold text-[#00E676] bg-[#00E676]/10 border border-[#00E676]/25 px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        <span>{feedSuccessMsg}</span>
                      </span>
                    )}
                  </div>

                  {fixtureEvents.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      No match events logged yet. Use the Event Recorder to log goals, cards, and subs.
                    </div>
                  ) : (
                    <div className="divide-y divide-white/5 space-y-2">
                      {fixtureEvents.map((evt, idx) => {
                        const isSub = evt.type === 'SUB_IN' || evt.type === 'SUB_OUT' || evt.type === 'SUBSTITUTION';
                        const isGoal = evt.type === 'GOAL';
                        const isEditing = editingEventId === evt._id;
                        const inPlayer = evt.inPlayer || evt.player;
                        const outPlayer = evt.outPlayer || evt.assistPlayer;
                        const evtSquad = isEditing ? getSquadForEvent(evt) : [];

                        if (isEditing) {
                          return (
                            <div key={evt._id || idx} className="pt-2.5">
                              <div className="bg-[#0B0E17] border border-[#00E676]/40 rounded-2xl p-3 sm:p-4 space-y-3 shadow-lg">
                                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[11px] font-extrabold text-[#00E676] uppercase tracking-wider">
                                      Edit {isSub ? '🔄 SUB' : isGoal ? '⚽ GOAL' : evt.type === 'OWN_GOAL' ? '🥅 Own Goal' : evt.type === 'YELLOW_CARD' ? '🟨 Yellow Card' : evt.type === 'RED_CARD' ? '🟥 Red Card' : evt.type}
                                    </span>
                                    <span className="text-[10px] font-mono text-slate-300 bg-white/5 border border-white/10 px-2 py-0.5 rounded">
                                      {evt.team?.shortCode || evt.team?.name || 'Club'}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={handleCancelEditEvent}
                                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                                    title="Cancel edit"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                  {/* Time / Minute */}
                                  <div className="sm:col-span-3">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                      Time (Min)
                                    </label>
                                    <div className="relative">
                                      <input
                                        type="number"
                                        min="0"
                                        max="130"
                                        value={editEventForm.minute}
                                        onChange={(e) => setEditEventForm(prev => ({ ...prev, minute: e.target.value }))}
                                        className="w-full min-h-[40px] bg-[#131622] border border-[#2A3144] rounded-xl pl-3 pr-7 py-2 text-xs text-white font-mono font-bold focus:outline-none focus:border-[#00E676]"
                                      />
                                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[#00E676]">'</span>
                                    </div>
                                  </div>

                                  {isSub ? (
                                    <>
                                      <div className="sm:col-span-4">
                                        <label className="block text-[10px] font-bold text-[#00E676] uppercase tracking-wider mb-1">
                                          Player IN
                                        </label>
                                        <select
                                          value={editEventForm.inPlayerId}
                                          onChange={(e) => setEditEventForm(prev => ({ ...prev, inPlayerId: e.target.value }))}
                                          className="w-full min-h-[40px] bg-[#131622] border border-[#00E676]/40 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                                        >
                                          <option value="">-- Select Player IN --</option>
                                          {evtSquad.map(p => (
                                            <option key={p._id} value={p._id} disabled={String(p._id) === editEventForm.outPlayerId}>
                                              #{p.jerseyNumber ?? '?'} {p.firstName} {p.lastName} ({p.position})
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                      <div className="sm:col-span-5">
                                        <label className="block text-[10px] font-bold text-rose-400 uppercase tracking-wider mb-1">
                                          Player OUT
                                        </label>
                                        <select
                                          value={editEventForm.outPlayerId}
                                          onChange={(e) => setEditEventForm(prev => ({ ...prev, outPlayerId: e.target.value }))}
                                          className="w-full min-h-[40px] bg-[#131622] border border-rose-500/40 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                                        >
                                          <option value="">-- Select Player OUT --</option>
                                          {evtSquad.map(p => (
                                            <option key={p._id} value={p._id} disabled={String(p._id) === editEventForm.inPlayerId}>
                                              #{p.jerseyNumber ?? '?'} {p.firstName} {p.lastName} ({p.position})
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    </>
                                  ) : (
                                    <>
                                      {/* Scorer / Event Player */}
                                      <div className={isGoal ? 'sm:col-span-5' : 'sm:col-span-9'}>
                                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                          {isGoal ? 'Goal Scorer' : evt.type === 'OWN_GOAL' ? 'Player (Own Goal)' : 'Player'}
                                        </label>
                                        <select
                                          value={editEventForm.playerId}
                                          onChange={(e) => {
                                            const nextScorer = e.target.value;
                                            setEditEventForm(prev => ({
                                              ...prev,
                                              playerId: nextScorer,
                                              assistPlayerId: isGoal && prev.assistPlayerId === nextScorer ? '' : prev.assistPlayerId
                                            }));
                                          }}
                                          className="w-full min-h-[40px] bg-[#131622] border border-[#2A3144] rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                                        >
                                          <option value="">-- Select Squad Player --</option>
                                          {evtSquad.map(p => (
                                            <option key={p._id} value={p._id}>
                                              #{p.jerseyNumber ?? '?'} {p.firstName} {p.lastName} ({p.position})
                                            </option>
                                          ))}
                                        </select>
                                      </div>

                                      {/* Assist Player (only for GOAL) */}
                                      {isGoal && (
                                        <div className="sm:col-span-4">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                            Assist By (Optional)
                                          </label>
                                          <select
                                            value={editEventForm.assistPlayerId}
                                            onChange={(e) => setEditEventForm(prev => ({ ...prev, assistPlayerId: e.target.value }))}
                                            className="w-full min-h-[40px] bg-[#131622] border border-[#2A3144] rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                                          >
                                            <option value="">-- No Assist / Solo --</option>
                                            {evtSquad.map(p => (
                                              <option key={p._id} value={p._id} disabled={Boolean(editEventForm.playerId) && String(p._id) === editEventForm.playerId}>
                                                #{p.jerseyNumber ?? '?'} {p.firstName} {p.lastName} ({p.position})
                                              </option>
                                            ))}
                                          </select>
                                        </div>
                                      )}
                                    </>
                                  )}

                                  {/* Optional Note (non-sub events) */}
                                  {!isSub && (
                                    <div className="sm:col-span-12">
                                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                        Note (Optional)
                                      </label>
                                      <input
                                        type="text"
                                        placeholder="e.g. Header from corner kick, Penalty..."
                                        value={editEventForm.description}
                                        onChange={(e) => setEditEventForm(prev => ({ ...prev, description: e.target.value }))}
                                        className="w-full min-h-[38px] bg-[#131622] border border-[#2A3144] rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#00E676]"
                                      />
                                    </div>
                                  )}
                                </div>

                                {editEventError && (
                                  <div className="text-[11px] font-medium text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2 flex items-center gap-1.5">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{editEventError}</span>
                                  </div>
                                )}

                                <div className="flex items-center justify-end gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={handleCancelEditEvent}
                                    disabled={editEventSaving}
                                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold border border-white/10 transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveEditEvent(evt)}
                                    disabled={editEventSaving}
                                    className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[#00E676] hover:bg-[#00c968] text-black text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-[#00E676]/20 transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>{editEventSaving ? 'Saving...' : 'Save Changes'}</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={evt._id || idx} className="pt-2.5 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
                            <div className="flex items-center gap-2 min-w-0 flex-wrap">
                              <span className="font-mono font-black text-[#00E676] bg-[#00E676]/10 border border-[#00E676]/20 px-2 py-0.5 rounded text-[11px] shrink-0">
                                {evt.minute}'
                              </span>
                              
                              {isSub ? (
                                <div className="flex items-center gap-2 flex-wrap min-w-0">
                                  <span className="font-bold text-white shrink-0 flex items-center gap-1 bg-white/5 border border-white/10 px-2 py-0.5 rounded-md">
                                    <span className="text-xs">🔄</span>
                                    <span>SUB</span>
                                  </span>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {inPlayer && (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00E676] bg-[#00E676]/10 border border-[#00E676]/30 px-2 py-0.5 rounded-lg">
                                        <span>🟢 IN:</span>
                                        <span>#{inPlayer.jerseyNumber || '?'} {inPlayer.firstName || ''} {inPlayer.lastName || ''}</span>
                                      </span>
                                    )}
                                    {outPlayer && (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400 bg-rose-500/10 border border-rose-500/30 px-2 py-0.5 rounded-lg">
                                        <span>🔴 OUT:</span>
                                        <span>#{outPlayer.jerseyNumber || '?'} {outPlayer.firstName || ''} {outPlayer.lastName || ''}</span>
                                      </span>
                                    )}
                                    {!inPlayer && !outPlayer && (
                                      <span className="text-slate-300 font-medium">{evt.description || 'Substitution'}</span>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <span className="font-bold text-white shrink-0">
                                    {evt.type === 'GOAL' && '⚽ GOAL'}
                                    {evt.type === 'YELLOW_CARD' && '🟨 Yellow Card'}
                                    {evt.type === 'RED_CARD' && '🟥 Red Card'}
                                    {evt.type === 'VAR' && '📺 VAR Check'}
                                    {evt.type === 'VAR_DECISION' && '📺 VAR Decision'}
                                    {evt.type === 'OWN_GOAL' && '🥅 Own Goal'}
                                    {evt.type === 'PENALTY_MISSED' && '❌ Penalty Missed'}
                                  </span>
                                  <span className="text-slate-300 truncate font-medium">
                                    {evt.player
                                      ? `${evt.player.jerseyNumber != null ? `#${evt.player.jerseyNumber} ` : ''}${evt.player.firstName} ${evt.player.lastName}`
                                      : (evt.description || 'Squad')}
                                  </span>
                                  {evt.assistPlayer && (
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      (Assist: {evt.assistPlayer.jerseyNumber != null ? `#${evt.assistPlayer.jerseyNumber} ` : ''}{evt.assistPlayer.firstName} {evt.assistPlayer.lastName})
                                    </span>
                                  )}
                                </>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                              <span className="text-[10px] text-slate-400 font-mono">
                                {evt.team?.shortCode || evt.team?.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStartEditEvent(evt)}
                                className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-[#00E676] text-[11px] font-mono border border-white/10 flex items-center gap-1 transition-colors cursor-pointer"
                                title="Edit event player, assist & minute"
                              >
                                <Edit2 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteEvent(evt)}
                                className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 flex items-center justify-center transition-colors cursor-pointer"
                                title="Delete event"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>
            )}

          </div>
        )}

        {/* ========================================================= */}
        {/* 2. FIXTURES & SCHEDULE MANAGEMENT */}
        {/* ========================================================= */}
        {adminTab === 'fixtures' && (
          <div className="space-y-4 sm:space-y-6">

            {/* Compact Top Fixture Actions Bar (Mobile & Desktop — keeps fixture finder immediately visible) */}
            <div className="bg-[#131622] border border-[#232838] rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#00E676]" />
                  <h3 className="font-extrabold text-sm sm:text-base text-white">Fixtures &amp; Schedule</h3>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded-lg bg-black/40 border border-white/10 text-slate-300">
                    <strong className="text-[#00E676]">{teams.length}</strong> Clubs
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-black/40 border border-white/10 text-slate-300">
                    <strong className="text-white">{fixtures.length}</strong> Matches
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAutoScheduleErrMsg('');
                    setAutoScheduleSuccessMsg('');
                    setShowAutoScheduleModal(true);
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#00E676] to-[#00C853] hover:from-[#34f195] hover:to-[#00E676] text-black font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-[#00E676]/20 cursor-pointer transition-all"
                >
                  <Wand2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Auto-Schedule</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowManualFixtureForm(prev => !prev)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
                    showManualFixtureForm
                      ? 'bg-white/15 border-white/25 text-white'
                      : 'bg-[#090B10] border-[#232838] text-slate-200 hover:text-white hover:border-white/20'
                  }`}
                >
                  <Plus className={`w-3.5 h-3.5 shrink-0 transition-transform ${showManualFixtureForm ? 'rotate-45 text-rose-400' : 'text-[#00E676]'}`} />
                  <span>{showManualFixtureForm ? 'Hide Scheduler' : 'Add Match'}</span>
                </button>
              </div>
            </div>

            {/* Fixture Creator Form (Collapsible on Mobile & Desktop, auto-open when 0 fixtures) */}
            <div className={`${(showManualFixtureForm || fixtures.length === 0) ? 'block' : 'hidden'} bg-[#131622] border border-[#232838] rounded-3xl p-4 sm:p-6 shadow-xl space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#00E676]" />
                  <h3 className="font-extrabold text-base text-white">Manual Fixture Scheduler</h3>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setAutoScheduleErrMsg('');
                      setAutoScheduleSuccessMsg('');
                      setShowAutoScheduleModal(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#00E676]/10 hover:bg-[#00E676]/20 border border-[#00E676]/30 text-[#00E676] font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Auto-Schedule Wizard</span>
                  </button>
                  <span className="text-[11px] text-slate-400 font-mono">Auto Manager Notice Enabled</span>
                </div>
              </div>

              {createFixtureMsg && (
                <div className="p-3 bg-[#00E676]/10 border border-[#00E676]/30 text-[#00E676] text-xs rounded-xl flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{createFixtureMsg}</span>
                </div>
              )}

              {createFixtureErr && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{createFixtureErr}</span>
                </div>
              )}

              <form onSubmit={handleCreateFixtureSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Home Team */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Home Team *
                    </label>
                    <select
                      value={homeTeamId}
                      onChange={(e) => setHomeTeamId(e.target.value)}
                      required
                      className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#00E676]"
                    >
                      <option value="">-- Select Home Club --</option>
                      {teams.map(t => (
                        <option key={t._id} value={t._id}>
                          {t.name} ({t.shortCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Away Team */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Away Team *
                    </label>
                    <select
                      value={awayTeamId}
                      onChange={(e) => setAwayTeamId(e.target.value)}
                      required
                      className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#00E676]"
                    >
                      <option value="">-- Select Away Club --</option>
                      {teams.map(t => (
                        <option key={t._id} value={t._id}>
                          {t.name} ({t.shortCode})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Stage</label>
                    <input
                      type="text"
                      required
                      value={stage}
                      onChange={(e) => setStage(e.target.value)}
                      placeholder="Week 1"
                      className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Matchday</label>
                    <input
                      type="number"
                      min="1"
                      max="22"
                      required
                      value={matchday}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(22, Number(e.target.value)));
                        setMatchday(val);
                        if (!stage || stage.startsWith('Week ') || stage.startsWith('Matchday ')) {
                          setStage(`Week ${val}`);
                        }
                      }}
                      placeholder="1-22"
                      className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-[#00E676]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Match Leg</label>
                    <select
                      value={leg}
                      onChange={(e) => setLeg(Number(e.target.value))}
                      className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                    >
                      <option value={1}>Leg 1 (Home)</option>
                      <option value={2}>Leg 2 (Away)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Date</label>
                    <input
                      type="date"
                      required
                      value={matchDate}
                      onChange={(e) => setMatchDate(e.target.value)}
                      className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Kickoff Time</label>
                    <input
                      type="time"
                      required
                      value={matchTime}
                      onChange={(e) => setMatchTime(e.target.value)}
                      className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Venue</label>
                    <input
                      type="text"
                      required
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      className="w-full min-h-[44px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={createFixtureLoading || teams.length < 2}
                  className="w-full sm:w-auto min-h-[44px] btn-primary py-2.5 px-6 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#00E676]/20 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{createFixtureLoading ? 'Dispatching...' : 'Schedule & Notify Managers'}</span>
                </button>
              </form>
            </div>

            {/* Existing Fixtures List */}
            {(() => {
              // Build sorted club list from teams + fixture references
              const clubMap = new Map();
              for (const t of teams) {
                if (t?._id) {
                  clubMap.set(String(t._id), {
                    id: String(t._id),
                    name: t.name || 'Club',
                    shortCode: t.shortCode || t.name || 'CLB',
                    logo: t.logo || ''
                  });
                }
              }
              for (const f of fixtures) {
                for (const side of [f.homeTeam, f.awayTeam]) {
                  if (side && typeof side === 'object' && side._id && !clubMap.has(String(side._id))) {
                    clubMap.set(String(side._id), {
                      id: String(side._id),
                      name: side.name || 'Club',
                      shortCode: side.shortCode || side.name || 'CLB',
                      logo: side.logo || ''
                    });
                  }
                }
              }
              const clubOptions = Array.from(clubMap.values()).sort((a, b) =>
                (a.shortCode || a.name).localeCompare(b.shortCode || b.name)
              );

              const clubCountMap = {};
              for (const f of fixtures) {
                const hId = String(f.homeTeam?._id || f.homeTeam || '');
                const aId = String(f.awayTeam?._id || f.awayTeam || '');
                if (hId) clubCountMap[hId] = (clubCountMap[hId] || 0) + 1;
                if (aId) clubCountMap[aId] = (clubCountMap[aId] || 0) + 1;
              }

              const searchTokens = adminFixtureSearch
                .trim()
                .toLowerCase()
                .replace(/\b(vs|v)\b/g, ' ')
                .split(/[\s,/|-]+/)
                .filter(Boolean);

              const filteredAdminFixtures = fixtures.filter(f => {
                const hId = String(f.homeTeam?._id || f.homeTeam || '');
                const aId = String(f.awayTeam?._id || f.awayTeam || '');

                const matchClub = adminFixtureClubFilter === 'ALL' ||
                  hId === adminFixtureClubFilter ||
                  aId === adminFixtureClubFilter;

                const matchOpponent = adminFixtureClubFilter === 'ALL' ||
                  adminFixtureOpponentFilter === 'ALL' ||
                  (hId === adminFixtureClubFilter && aId === adminFixtureOpponentFilter) ||
                  (aId === adminFixtureClubFilter && hId === adminFixtureOpponentFilter);

                const searchableText = [
                  f.homeTeam?.name || '',
                  f.homeTeam?.shortCode || '',
                  f.awayTeam?.name || '',
                  f.awayTeam?.shortCode || '',
                  f.venue || '',
                  f.stage || '',
                  f.matchday ? `week ${f.matchday} wk ${f.matchday} matchday ${f.matchday} md ${f.matchday}` : '',
                  f.leg ? `leg ${f.leg}` : '',
                  f.date || '',
                  f.status || ''
                ].join(' ').toLowerCase();

                const matchSearch = searchTokens.length === 0 ||
                  searchTokens.every(tok => searchableText.includes(tok));

                const isLive = f.status?.includes('HALF') || f.status === 'HT';
                const isDisrupted = ['POSTPONED', 'RESCHEDULED', 'CANCELLED', 'ABANDONED'].includes(f.status);
                const matchStatus = adminFixtureStatusFilter === 'ALL' ||
                  (adminFixtureStatusFilter === 'LIVE' && isLive) ||
                  (adminFixtureStatusFilter === 'UPCOMING' && f.status === 'UPCOMING') ||
                  (adminFixtureStatusFilter === 'FT' && f.status === 'FT') ||
                  (adminFixtureStatusFilter === 'POSTPONED' && isDisrupted);

                const matchWeek = adminFixtureWeekFilter === 'ALL' ||
                  String(f.matchday || '') === adminFixtureWeekFilter ||
                  (f.stage || '').toLowerCase() === `week ${adminFixtureWeekFilter}`;

                const matchLeg = adminFixtureLegFilter === 'ALL' ||
                  String(f.leg || (Number(f.matchday) > 11 ? 2 : 1)) === adminFixtureLegFilter;

                return matchClub && matchOpponent && matchSearch && matchStatus && matchWeek && matchLeg;
              });

              const selectedClubObj = adminFixtureClubFilter !== 'ALL' ? clubMap.get(adminFixtureClubFilter) : null;
              const selectedOpponentObj = adminFixtureOpponentFilter !== 'ALL' ? clubMap.get(adminFixtureOpponentFilter) : null;
              const hasActiveFilters = Boolean(
                adminFixtureSearch.trim() ||
                adminFixtureClubFilter !== 'ALL' ||
                adminFixtureOpponentFilter !== 'ALL' ||
                adminFixtureStatusFilter !== 'ALL' ||
                adminFixtureWeekFilter !== 'ALL' ||
                adminFixtureLegFilter !== 'ALL'
              );
              const perPage = adminFixtureClubFilter !== 'ALL' ? 25 : ADMIN_FIXTURES_PER_PAGE;

              const selectClubFilter = (clubId) => {
                if (clubId === 'ALL' || clubId === adminFixtureClubFilter) {
                  setAdminFixtureClubFilter('ALL');
                  setAdminFixtureOpponentFilter('ALL');
                } else {
                  setAdminFixtureClubFilter(clubId);
                  if (adminFixtureOpponentFilter === clubId) {
                    setAdminFixtureOpponentFilter('ALL');
                  }
                }
                setAdminFixturesPage(1);
              };

              const clearAllFixtureFilters = () => {
                setAdminFixtureSearch('');
                setAdminFixtureClubFilter('ALL');
                setAdminFixtureOpponentFilter('ALL');
                setAdminFixtureStatusFilter('ALL');
                setAdminFixtureWeekFilter('ALL');
                setAdminFixtureLegFilter('ALL');
                setAdminFixturesPage(1);
              };

              return (
                <div className="bg-[#131622] border border-[#232838] rounded-3xl p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-extrabold text-sm text-white">
                        {selectedClubObj
                          ? selectedOpponentObj
                            ? `${selectedClubObj.shortCode} vs ${selectedOpponentObj.shortCode} (${filteredAdminFixtures.length})`
                            : `${selectedClubObj.name} Fixtures (${filteredAdminFixtures.length})`
                          : `All Scheduled Fixtures (${filteredAdminFixtures.length}${filteredAdminFixtures.length !== fixtures.length ? ` of ${fixtures.length}` : ''})`}
                      </h4>
                      {selectedClubObj && !selectedOpponentObj && (
                        <span className="text-[10px] font-mono text-slate-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded-lg">
                          Leg 1: {filteredAdminFixtures.filter(f => (f.leg || 1) === 1).length} • Leg 2: {filteredAdminFixtures.filter(f => f.leg === 2).length}
                        </span>
                      )}
                    </div>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearAllFixtureFilters}
                        className="self-start sm:self-auto px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <X className="w-3 h-3" />
                        <span>Clear Filters</span>
                      </button>
                    )}
                  </div>

                  {/* Easy Club Finder + Search + Week + Leg + Status Filter Bar */}
                  {fixtures.length > 0 && (
                    <div className="space-y-3 pb-3 border-b border-white/5">
                      {/* 1-Tap Club Quick-Picker Chips */}
                      {clubOptions.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <span className="flex items-center gap-1.5">
                              <Shield className="w-3 h-3 text-[#00E676]" />
                              <span>Quick Club Filter (1-Tap)</span>
                            </span>
                            {selectedClubObj && (
                              <span className="text-[#00E676] font-mono normal-case">
                                Showing {selectedClubObj.shortCode}{selectedOpponentObj ? ` vs ${selectedOpponentObj.shortCode}` : ''}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                            <button
                              type="button"
                              onClick={() => selectClubFilter('ALL')}
                              className={`min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-all shrink-0 ${
                                adminFixtureClubFilter === 'ALL'
                                  ? 'bg-[#00E676] border-[#00E676] text-black shadow-md shadow-[#00E676]/20'
                                  : 'bg-[#090B10] border-[#222735] text-slate-300 hover:text-white hover:border-white/20'
                              }`}
                            >
                              All Clubs ({fixtures.length})
                            </button>
                            {clubOptions.map(c => {
                              const isSelected = adminFixtureClubFilter === c.id;
                              const isOpponent = adminFixtureOpponentFilter === c.id;
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => selectClubFilter(c.id)}
                                  title={`Show all fixtures for ${c.name}`}
                                  className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-all shrink-0 flex items-center gap-1.5 ${
                                    isSelected
                                      ? 'bg-[#00E676] border-[#00E676] text-black shadow-md shadow-[#00E676]/25'
                                      : isOpponent
                                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                                      : 'bg-[#090B10] border-[#222735] text-slate-300 hover:text-white hover:border-[#00E676]/40'
                                  }`}
                                >
                                  {c.logo ? (
                                    <img src={c.logo} alt="" className="w-4 h-4 rounded-full object-contain bg-black/30 shrink-0" />
                                  ) : (
                                    <Shield className="w-3.5 h-3.5 shrink-0 opacity-70" />
                                  )}
                                  <span>{c.shortCode}</span>
                                  <span className={`text-[10px] font-mono ${isSelected ? 'text-black/70' : 'text-slate-500'}`}>
                                    {clubCountMap[c.id] || 0}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Search + Club / Opponent / Week Dropdowns */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2">
                        <div className="relative sm:col-span-2 lg:col-span-4">
                          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                          <input
                            type="text"
                            value={adminFixtureSearch}
                            onChange={(e) => {
                              setAdminFixtureSearch(e.target.value);
                              setAdminFixturesPage(1);
                            }}
                            placeholder="Search club, 'VIA vs TFA', week, or date..."
                            className="w-full min-h-[42px] bg-[#090B10] border border-[#232838] rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00E676]"
                          />
                          {adminFixtureSearch && (
                            <button
                              type="button"
                              onClick={() => {
                                setAdminFixtureSearch('');
                                setAdminFixturesPage(1);
                              }}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Club Dropdown */}
                        <select
                          value={adminFixtureClubFilter}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setAdminFixtureClubFilter(nextVal);
                            if (nextVal === 'ALL' || adminFixtureOpponentFilter === nextVal) {
                              setAdminFixtureOpponentFilter('ALL');
                            }
                            setAdminFixturesPage(1);
                          }}
                          className="w-full lg:col-span-3 min-h-[42px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                        >
                          <option value="ALL">Filter by Club (All)</option>
                          {clubOptions.map(c => (
                            <option key={c.id} value={c.id}>
                              {c.shortCode} — {c.name}
                            </option>
                          ))}
                        </select>

                        {/* Head-to-Head Opponent Dropdown */}
                        <select
                          value={adminFixtureOpponentFilter}
                          disabled={adminFixtureClubFilter === 'ALL'}
                          onChange={(e) => {
                            setAdminFixtureOpponentFilter(e.target.value);
                            setAdminFixturesPage(1);
                          }}
                          className="w-full lg:col-span-3 min-h-[42px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 disabled:opacity-45 disabled:cursor-not-allowed"
                          title={adminFixtureClubFilter === 'ALL' ? 'Pick a club first to check Head-to-Head' : 'Filter Head-to-Head against a specific opponent'}
                        >
                          <option value="ALL">
                            {adminFixtureClubFilter === 'ALL' ? 'vs Opponent (pick club first)' : `vs Any Opponent`}
                          </option>
                          {clubOptions
                            .filter(c => c.id !== adminFixtureClubFilter)
                            .map(c => (
                              <option key={c.id} value={c.id}>
                                vs {c.shortCode} — {c.name}
                              </option>
                            ))}
                        </select>

                        {/* Week Dropdown */}
                        <select
                          value={adminFixtureWeekFilter}
                          onChange={(e) => {
                            setAdminFixtureWeekFilter(e.target.value);
                            setAdminFixturesPage(1);
                          }}
                          className="w-full lg:col-span-2 min-h-[42px] bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                        >
                          <option value="ALL">All Weeks</option>
                          {Array.from({ length: 22 }, (_, i) => i + 1).map(w => (
                            <option key={w} value={String(w)}>Week {w}</option>
                          ))}
                        </select>
                      </div>

                      {/* Status & Leg Pills */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                          {[
                            { id: 'ALL', label: 'All' },
                            { id: 'LIVE', label: 'Live Now' },
                            { id: 'UPCOMING', label: 'Upcoming' },
                            { id: 'FT', label: 'Full Time' },
                            { id: 'POSTPONED', label: 'Outstanding / Hold' }
                          ].map(st => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => {
                                setAdminFixtureStatusFilter(st.id);
                                setAdminFixturesPage(1);
                              }}
                              className={`min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-all ${
                                adminFixtureStatusFilter === st.id
                                  ? 'bg-[#00E676]/20 border-[#00E676] text-[#00E676]'
                                  : 'bg-[#090B10] border-[#222735] text-slate-400 hover:text-white'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {[
                            { id: 'ALL', label: 'All Legs' },
                            { id: '1', label: 'Leg 1' },
                            { id: '2', label: 'Leg 2' }
                          ].map(lg => (
                            <button
                              key={lg.id}
                              type="button"
                              onClick={() => {
                                setAdminFixtureLegFilter(lg.id);
                                setAdminFixturesPage(1);
                              }}
                              className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-all ${
                                adminFixtureLegFilter === lg.id
                                  ? 'bg-blue-500/20 border-blue-400 text-blue-300'
                                  : 'bg-[#090B10] border-[#222735] text-slate-400 hover:text-white'
                              }`}
                            >
                              {lg.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {filteredAdminFixtures.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500 space-y-2">
                      <p>
                        {fixtures.length === 0
                          ? 'No fixtures scheduled yet. Use the scheduler above to add tournament matches.'
                          : 'No fixtures match your active club or search filters.'}
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={clearAllFixtureFilters}
                          className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 text-xs font-bold cursor-pointer"
                        >
                          Reset All Filters
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-white/5 space-y-4">
                        {filteredAdminFixtures.slice((adminFixturesPage - 1) * perPage, adminFixturesPage * perPage).map(f => {
                        const homeLineupLocked = f.homeLineup?.isLocked;
                        const awayLineupLocked = f.awayLineup?.isLocked;
                        const homeStartersCount = f.homeLineup?.startingXI?.length || 0;
                        const awayStartersCount = f.awayLineup?.startingXI?.length || 0;

                        // 3-Hour Cutoff Detection
                        const hasValidDate = Boolean(f.date && /^\d{4}-\d{2}-\d{2}/.test(f.date));
                        const fixtureDateTime = hasValidDate ? new Date(`${f.date}T${f.time || '16:00'}:00`) : null;
                        const now = new Date();
                        const diffHours = fixtureDateTime ? (fixtureDateTime - now) / (1000 * 60 * 60) : 999;
                        const isUpcoming = f.status === 'UPCOMING';
                        const isCutoffPeriod = hasValidDate && isUpcoming && diffHours > 0 && diffHours <= 3;
                        const isOverdueLineup = hasValidDate && isUpcoming && diffHours <= 0;
                        const cutoffAlert = (isCutoffPeriod || isOverdueLineup) && (!homeLineupLocked || !awayLineupLocked);
                        const reminderState = lineupReminderStatus[f._id];
                        const isOutstanding = f.status === 'POSTPONED' && !f.date;

                        return (
                          <div key={f._id} className="pt-4 pb-1 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2 text-xs font-bold text-white flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => selectClubFilter(String(f.homeTeam?._id || f.homeTeam || 'ALL'))}
                                    title="Tap to filter matches for this club"
                                    className={`text-left hover:underline cursor-pointer transition-colors ${
                                      String(f.homeTeam?._id || f.homeTeam || '') === adminFixtureClubFilter
                                        ? 'text-white bg-[#00E676]/20 border border-[#00E676]/50 px-1.5 py-0.5 rounded-md'
                                        : 'text-[#00E676]'
                                    }`}
                                  >
                                    {f.homeTeam?.name || 'Home'}
                                  </button>
                                  <span className="font-mono text-slate-500">
                                    {f.status === 'FT' || f.status?.includes('HALF') || f.status === 'HT'
                                      ? `${f.homeScore ?? 0} - ${f.awayScore ?? 0}`
                                      : 'vs'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => selectClubFilter(String(f.awayTeam?._id || f.awayTeam || 'ALL'))}
                                    title="Tap to filter matches for this club"
                                    className={`text-left hover:underline cursor-pointer transition-colors ${
                                      String(f.awayTeam?._id || f.awayTeam || '') === adminFixtureClubFilter
                                        ? 'text-white bg-[#00E676]/20 border border-[#00E676]/50 px-1.5 py-0.5 rounded-md'
                                        : 'text-[#00E676]'
                                    }`}
                                  >
                                    {f.awayTeam?.name || 'Away'}
                                  </button>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                                    f.status.includes('HALF') || f.status === 'HT'
                                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse font-bold'
                                      : f.status === 'FT'
                                      ? 'bg-slate-800 text-slate-400'
                                      : f.status === 'POSTPONED'
                                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold'
                                      : f.status === 'RESCHEDULED'
                                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold'
                                      : f.status === 'CANCELLED' || f.status === 'ABANDONED'
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold'
                                      : 'bg-white/10 text-slate-300'
                                  }`}>
                                    {isOutstanding ? 'OUTSTANDING (POSTPONED)' : f.status}
                                  </span>
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-slate-400">
                                    {f.stage && /^matchday\s*\d+$/i.test(f.stage.trim())
                                      ? f.stage.replace(/^matchday/i, 'Week')
                                      : (f.stage || `Week ${f.matchday || 1}`)}
                                  </span>
                                  {f.matchday && (
                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#00E676]/10 text-[#00E676] font-bold border border-[#00E676]/20">
                                      Matchday {f.matchday}
                                    </span>
                                  )}
                                  {f.leg && (
                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-bold border border-blue-500/20">
                                      Leg {f.leg}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-2 flex-wrap">
                                  {f.date ? (
                                    <span>📅 {f.date}{f.time ? ` at ${f.time}` : ''}</span>
                                  ) : (
                                    <span className="text-amber-300 font-bold">⏳ Date TBD — Outstanding Fixture</span>
                                  )}
                                  <span>•</span>
                                  <span>📍 {f.venue}</span>
                                  {f.originalDate && f.originalDate !== f.date && (
                                    <span className="text-[10px] text-cyan-400 font-mono">
                                      (Was {f.originalDate} {f.originalTime || ''})
                                    </span>
                                  )}
                                </div>
                                {f.postponedReason && (
                                  <div className="text-[11px] font-mono text-amber-300/90 flex items-center gap-1.5 mt-1 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20 w-fit">
                                    <span>⚠️ Notice:</span>
                                    <span>{f.postponedReason}</span>
                                  </div>
                                )}
                              </div>

                              <div className="grid grid-cols-2 sm:flex sm:items-center sm:flex-wrap gap-2 w-full sm:w-auto">
                                <button
                                  onClick={() => handleOpenRescheduleModal(f)}
                                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-amber-300 hover:text-amber-200 border border-amber-500/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                                  title="Shift, postpone, or reschedule this match"
                                >
                                  <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                  <span className="truncate">Reschedule</span>
                                </button>

                                <button
                                  onClick={() => handleOpenInspectLineups(f)}
                                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#1C2030] hover:bg-[#252B40] text-xs font-bold text-slate-200 hover:text-white border border-[#2B3145] flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                                  title="Inspect both teams' Starting XI & Bench"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#00E676] shrink-0" />
                                  <span className="truncate">Lineups</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setSelectedFixtureId(f._id);
                                    setAdminTab('operator');
                                  }}
                                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300 hover:text-white border border-white/10 flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <span>Operator Pad →</span>
                                </button>

                                <button
                                  onClick={() => handleDeleteFixture(f._id)}
                                  className="min-h-[40px] px-3 sm:p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
                                  title="Delete Fixture"
                                >
                                  <Trash2 className="w-4 h-4 shrink-0" />
                                  <span className="sm:hidden">Delete</span>
                                </button>
                              </div>
                            </div>

                            {/* Starting XI Submission Status Bar */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-[#090B10] border border-[#1E2332] text-xs">
                              <div className="flex items-center gap-3 sm:gap-4 flex-wrap text-[11px]">
                                {/* Home Status */}
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-slate-400">{f.homeTeam?.shortCode || 'Home'}:</span>
                                  {homeLineupLocked ? (
                                    <span className="inline-flex items-center gap-1 text-[#00E676] font-mono font-bold">
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Locked ({homeStartersCount}/11)
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-amber-400 font-mono font-semibold">
                                      <Clock className="w-3.5 h-3.5" /> Pending Lineup
                                    </span>
                                  )}
                                </div>

                                <span className="text-slate-700">|</span>

                                {/* Away Status */}
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-slate-400">{f.awayTeam?.shortCode || 'Away'}:</span>
                                  {awayLineupLocked ? (
                                    <span className="inline-flex items-center gap-1 text-[#00E676] font-mono font-bold">
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Locked ({awayStartersCount}/11)
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-amber-400 font-mono font-semibold">
                                      <Clock className="w-3.5 h-3.5" /> Pending Lineup
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Quick Resend Lineup Reminder Email Button */}
                              {(!homeLineupLocked || !awayLineupLocked) && (
                                <button
                                  onClick={() => handleSendLineupReminder(f._id)}
                                  disabled={reminderState?.loading}
                                  className="w-full sm:w-auto min-h-[38px] sm:min-h-0 px-3 py-2 sm:py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                                  title="Dispatches direct Resend notification to team manager"
                                >
                                  <Mail className="w-3 h-3 text-amber-400" />
                                  <span>{reminderState?.loading ? 'Sending Notice...' : 'Resend Lineup Reminder Email'}</span>
                                </button>
                              )}
                            </div>

                            {/* Cutoff Flag Notice */}
                            {cutoffAlert && (
                              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-lg shadow-rose-500/10">
                                <div className="flex items-center gap-2">
                                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 animate-bounce" />
                                  <span className="font-bold">
                                    🚨 3-Hour Pre-Match Cutoff Active: Lineup missing from {(!homeLineupLocked && !awayLineupLocked) ? 'BOTH teams' : !homeLineupLocked ? (f.homeTeam?.name || 'Home Club') : (f.awayTeam?.name || 'Away Club')}!
                                  </span>
                                </div>
                                <button
                                  onClick={() => handleSendLineupReminder(f._id)}
                                  disabled={reminderState?.loading}
                                  className="w-full sm:w-auto min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:py-1 rounded-lg bg-rose-500 text-white font-extrabold text-[10px] uppercase tracking-wider hover:bg-rose-400 transition-all shrink-0 cursor-pointer flex items-center justify-center"
                                >
                                  Send Urgent Cutoff Alert
                                </button>
                              </div>
                            )}

                            {/* Lineup Reminder Status Banner */}
                            {reminderState?.msg && (
                              <div className="p-2.5 rounded-xl bg-[#00E676]/10 border border-[#00E676]/30 text-[#00E676] text-xs flex items-center gap-2">
                                <Check className="w-3.5 h-3.5 shrink-0" />
                                <span>{reminderState.msg}</span>
                              </div>
                            )}
                            {reminderState?.err && (
                              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{reminderState.err}</span>
                              </div>
                            )}

                          </div>
                        );
                      })}
                    </div>

                    <Pagination
                      currentPage={adminFixturesPage}
                      totalPages={Math.ceil(filteredAdminFixtures.length / perPage)}
                      totalItems={filteredAdminFixtures.length}
                      onPageChange={setAdminFixturesPage}
                      label="fixtures"
                    />
                  </>
                  )}
                </div>
              );
            })()}

          </div>
        )}

        {/* ========================================================= */}
        {/* 3. TEAMS DIRECTORY & SQUAD EXPLORER */}
        {/* ========================================================= */}
        {(adminTab === 'teams' || adminTab === 'clubs') && (
          <div className="space-y-5">
            
            {/* Header & Filter Controls Card */}
            <div className="bg-[#131622] border border-[#232838] rounded-3xl p-4 sm:p-6 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/5">
                <div>
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-[#00E676]" />
                    <h3 className="font-extrabold text-base text-white tracking-tight">Team Directory & Squad Explorer</h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Official participating clubs, player accreditation oversight, and pitch-side match sheets.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-300">
                    <strong className="text-white">{adminTeams.length}</strong> Clubs Registered
                  </span>
                  <button
                    onClick={() => setAdminTab('trash')}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    title="View Trashed Clubs & Deleted Records"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>Trash Bin {trashData?.counts?.teams > 0 ? `(${trashData.counts.teams})` : ''}</span>
                  </button>
                  <button
                    onClick={() => fetchFilteredTeams(teamSearch)}
                    disabled={adminTeamsLoading}
                    className="min-w-[38px] min-h-[38px] p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 cursor-pointer transition-all flex items-center justify-center"
                    title="Refresh Team Directory"
                  >
                    <RefreshCw className={`w-4 h-4 ${adminTeamsLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Status Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {[
                  { id: 'All', label: 'All Clubs', count: adminTeams.length },
                  { id: 'pending', label: 'Pending Verification', count: adminTeams.filter(t => (t.verificationStatus || (t.status === 'Verified' ? 'approved' : 'pending')) === 'pending').length, isPending: true },
                  { id: 'approved', label: 'Approved Clubs', count: adminTeams.filter(t => (t.verificationStatus || (t.status === 'Verified' ? 'approved' : 'pending')) === 'approved').length, isApproved: true },
                  { id: 'locked', label: 'Locked Clubs', count: adminTeams.filter(t => t.isLocked).length, isLockedFilter: true },
                  { id: 'rejected', label: 'Rejected', count: adminTeams.filter(t => t.verificationStatus === 'rejected').length, isRejected: true }
                ].map(filterTab => {
                  const isActive = teamStatusFilter === filterTab.id;
                  return (
                    <button
                      key={filterTab.id}
                      onClick={() => {
                        setTeamStatusFilter(filterTab.id);
                        setAdminTeamsPage(1);
                        fetchFilteredTeams(teamSearch, filterTab.id);
                      }}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 border cursor-pointer ${
                        isActive
                          ? filterTab.isPending
                            ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-md shadow-amber-500/10 font-black'
                            : filterTab.isLockedFilter
                            ? 'bg-rose-500/20 border-rose-500/60 text-rose-300 shadow-md shadow-rose-500/10 font-black'
                            : filterTab.isRejected
                            ? 'bg-rose-500/20 border-rose-500/60 text-rose-300 shadow-md shadow-rose-500/10 font-black'
                            : 'bg-[#00E676]/20 border-[#00E676] text-[#00E676] shadow-md shadow-[#00E676]/15 font-black'
                          : 'bg-[#141720] border-[#222735] text-slate-400 hover:text-white hover:border-slate-600'
                      }`}
                    >
                      {filterTab.isPending && filterTab.count > 0 && (
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                      )}
                      {filterTab.isLockedFilter && filterTab.count > 0 && (
                        <Lock className="w-3 h-3 text-rose-400" />
                      )}
                      <span>{filterTab.label}</span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        isActive
                          ? filterTab.isPending
                            ? 'bg-amber-500/30 text-amber-200'
                            : filterTab.isLockedFilter || filterTab.isRejected
                            ? 'bg-rose-500/30 text-rose-200'
                            : 'bg-[#00E676]/30 text-white'
                          : 'bg-white/5 text-slate-400'
                      }`}>
                        {filterTab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={teamSearch}
                  onChange={(e) => {
                    setTeamSearch(e.target.value);
                    setAdminTeamsPage(1);
                    fetchFilteredTeams(e.target.value, teamStatusFilter);
                  }}
                  placeholder="Search by club name or short code (e.g. Telu FC, TLU)..."
                  className="w-full bg-[#090B10] border border-[#232838] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00E676] transition-colors"
                />
                {teamSearch && (
                  <button
                    onClick={() => {
                      setTeamSearch('');
                      setAdminTeamsPage(1);
                      fetchFilteredTeams('', teamStatusFilter);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Verification Alert Toast */}
            {teamVerificationToast && (
              <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs transition-all shadow-lg animate-in fade-in slide-in-from-top-2 ${
                teamVerificationToast.type === 'success'
                  ? 'bg-[#00E676]/15 border-[#00E676]/30 text-[#00E676]'
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
              }`}>
                <div className="flex items-center gap-2.5">
                  {teamVerificationToast.type === 'success' ? (
                    <ShieldCheck className="w-5 h-5 shrink-0 text-[#00E676]" />
                  ) : (
                    <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
                  )}
                  <div>
                    <strong className="block text-white font-bold">
                      {teamVerificationToast.type === 'success' ? 'Verification Updated' : 'Action Failed'}
                    </strong>
                    <span className="opacity-90">{teamVerificationToast.msg}</span>
                  </div>
                </div>
                <button
                  onClick={() => setTeamVerificationToast(null)}
                  className="text-current opacity-70 hover:opacity-100 p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Team Directory Grid */}
            {adminTeamsLoading ? (
              <div className="p-12 text-center text-slate-400 space-y-3">
                <div className="w-8 h-8 rounded-full border-2 border-[#00E676] border-t-transparent animate-spin mx-auto" />
                <p className="text-xs font-mono">Loading Team Directory & Roster Stats...</p>
              </div>
            ) : adminTeams.length === 0 ? (
              <div className="glass-card rounded-3xl p-12 text-center text-slate-400 space-y-3">
                <Users className="w-10 h-10 mx-auto text-slate-600" />
                <h4 className="font-bold text-white text-base">No Clubs Matching Criteria</h4>
                <p className="text-xs">Adjust your search keyword or verification status to view clubs.</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {adminTeams.slice((adminTeamsPage - 1) * ADMIN_TEAMS_PER_PAGE, adminTeamsPage * ADMIN_TEAMS_PER_PAGE).map(t => {
                  const verificationStatus = t.verificationStatus || (t.status === 'Verified' ? 'approved' : 'pending');
                  const isApproved = verificationStatus === 'approved';
                  const isPending = verificationStatus === 'pending';
                  const isRejected = verificationStatus === 'rejected';

                  const isLineupLocked = t.lineupStatus === 'Lineup Locked';
                  const isPendingLineup = t.lineupStatus === 'Pending Lineup';

                  return (
                    <div
                      key={t._id}
                      className={`rounded-2xl p-4 sm:p-5 transition-all space-y-4 shadow-lg group border ${
                        t.isLocked
                          ? 'bg-[#15101a] hover:bg-[#18121f] border-rose-500/60 shadow-rose-950/30 ring-1 ring-rose-500/25'
                          : 'bg-[#121520] hover:bg-[#141824] border-[#222738] hover:border-[#2C344B]'
                      }`}
                    >
                      {/* Top Header */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-12 h-12 rounded-xl border p-1.5 flex items-center justify-center shrink-0 shadow-inner transition-colors ${
                            t.isLocked
                              ? 'bg-[#20141f] border-rose-500/40 text-rose-300'
                              : 'bg-[#1A1E2C] border-white/10 group-hover:border-[#00E676]/40'
                          }`}>
                            {t.logo ? (
                              <img src={t.logo} alt="" className="w-full h-full object-contain" />
                            ) : (
                              <span className={`font-mono font-black text-sm ${t.isLocked ? 'text-rose-400' : 'text-[#00E676]'}`}>
                                {t.shortCode || 'FC'}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm text-white truncate">{t.name}</h4>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-slate-300 shrink-0">
                                {t.shortCode}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-1.5">
                              <span className="truncate">{t.homeGround || 'Home Ground'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Status Badges */}
                        <div className="flex flex-row sm:flex-col items-center sm:items-end gap-1.5 flex-wrap shrink-0">
                          {t.isLocked && (
                            <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 bg-rose-500/25 text-rose-300 border border-rose-500/50 shadow-sm shadow-rose-500/20 animate-pulse">
                              <Lock className="w-3.5 h-3.5 text-rose-400" />
                              <span>LOCKED</span>
                            </span>
                          )}

                          {isApproved ? (
                            <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#00E676]" />
                              <span>Approved ✓</span>
                            </span>
                          ) : isRejected ? (
                            <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 bg-rose-500/20 text-rose-300 border border-rose-500/40">
                              <XCircle className="w-3.5 h-3.5 text-rose-400" />
                              <span>Rejected</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/10 animate-pulse">
                              <Clock className="w-3.5 h-3.5 text-amber-400" />
                              <span>Pending Review</span>
                            </span>
                          )}

                          {/* Lineup Status Badge */}
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full flex items-center gap-1 ${
                            isLineupLocked
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold'
                              : isPendingLineup
                              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 font-semibold'
                              : 'bg-white/5 text-slate-400'
                          }`}>
                            <Clock className="w-3 h-3" />
                            <span>{t.lineupStatus || 'No Match'}</span>
                          </span>
                        </div>
                      </div>

                      {/* Rejection Reason notice if rejected */}
                      {isRejected && t.rejectionReason && (
                        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 leading-relaxed flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                          <div>
                            <strong className="block text-white text-[11px] uppercase tracking-wider font-bold">Rejection Reason:</strong>
                            <span className="text-[11px]">{t.rejectionReason}</span>
                          </div>
                        </div>
                      )}

                      {/* Lock notice if locked */}
                      {t.isLocked && t.lockedReason && (
                        <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 leading-relaxed flex items-start gap-2">
                          <Lock className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                          <div>
                            <strong className="block text-rose-300 text-[11px] uppercase tracking-wider font-bold">Administration Lock Notice:</strong>
                            <span className="text-[11px] text-rose-100">{t.lockedReason}</span>
                          </div>
                        </div>
                      )}

                      {/* Squad Count & Manager Info Strip */}
                      <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[#090B10] border border-[#1E2332] text-xs">
                        <div className="space-y-0.5">
                          <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Registered Squad</div>
                          <div className="flex items-center gap-1.5 text-white font-mono font-bold text-sm">
                            <Users className="w-4 h-4 text-[#00E676]" />
                            <span>{t.squadCount ?? 0} Players</span>
                          </div>
                        </div>

                        <div className="space-y-0.5">
                          <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Team Manager</div>
                          <div className="text-slate-200 font-semibold truncate text-[11px]">
                            {t.managerName || 'Manager'}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono truncate">
                            {t.managerEmail}
                          </div>
                        </div>
                      </div>

                      {/* Verification Quick Action Bar */}
                      <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isPending && (
                            <>
                              <button
                                onClick={() => handleApproveTeam(t._id)}
                                disabled={verifyingTeamId === t._id}
                                className="min-h-[38px] py-2 px-3.5 rounded-xl bg-[#00E676] hover:bg-[#00c968] active:scale-[0.98] text-black font-black text-xs flex items-center gap-1.5 transition-all shadow-md shadow-[#00E676]/20 cursor-pointer disabled:opacity-50"
                              >
                                {verifyingTeamId === t._id ? (
                                  <div className="w-3.5 h-3.5 rounded-full border-2 border-black border-t-transparent animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                <span>Approve Team</span>
                              </button>

                              <button
                                onClick={() => handleOpenRejectModal(t)}
                                disabled={verifyingTeamId === t._id}
                                className="min-h-[38px] py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}

                          {isApproved && (
                            <>
                              <button
                                onClick={() => handleRevokeTeam(t._id)}
                                disabled={verifyingTeamId === t._id}
                                className="min-h-[38px] py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                                title="Return team to pending review"
                              >
                                {verifyingTeamId === t._id ? (
                                  <div className="w-3 h-3 rounded-full border border-current border-t-transparent animate-spin" />
                                ) : (
                                  <RefreshCw className="w-3 h-3 text-slate-400" />
                                )}
                                <span>Revoke / Set Pending</span>
                              </button>

                              <button
                                onClick={() => handleOpenRejectModal(t)}
                                disabled={verifyingTeamId === t._id}
                                className="min-h-[38px] py-2 px-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-medium text-xs flex items-center gap-1 transition-all cursor-pointer"
                                title="Reject club accreditation"
                              >
                                <XCircle className="w-3 h-3" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}

                          {isRejected && (
                            <>
                              <button
                                onClick={() => handleApproveTeam(t._id)}
                                disabled={verifyingTeamId === t._id}
                                className="min-h-[38px] py-2 px-3.5 rounded-xl bg-[#00E676] hover:bg-[#00c968] text-black font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-[#00E676]/20 cursor-pointer"
                              >
                                {verifyingTeamId === t._id ? (
                                  <div className="w-3.5 h-3.5 rounded-full border-2 border-black border-t-transparent animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                <span>Approve Team</span>
                              </button>

                              <button
                                onClick={() => handleRevokeTeam(t._id)}
                                disabled={verifyingTeamId === t._id}
                                className="min-h-[38px] py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 font-medium text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                <Clock className="w-3 h-3 text-slate-400" />
                                <span>Reset to Pending</span>
                              </button>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Lock / Unlock Toggle Button */}
                          {t.isLocked ? (
                            <button
                              onClick={() => handleUnlockTeam(t._id)}
                              disabled={verifyingTeamId === t._id}
                              className="min-h-[38px] py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 hover:text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm disabled:opacity-50"
                              title="Unlock club to restore manager editing & matchday submissions"
                            >
                              {verifyingTeamId === t._id ? (
                                <div className="w-3.5 h-3.5 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
                              ) : (
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                              )}
                              <span>Unlock Team</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => handleOpenLockModal(t)}
                              disabled={verifyingTeamId === t._id}
                              className="min-h-[38px] py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 hover:text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm disabled:opacity-50"
                              title="Lock team from adding players, editing rosters, or submitting lineups"
                            >
                              <Lock className="w-3.5 h-3.5 text-rose-400" />
                              <span>Lock Team</span>
                            </button>
                          )}

                          <button
                            onClick={() => handleLoginAsTeam(t)}
                            disabled={loggingInAsTeamId === t._id}
                            className="min-h-[38px] py-2 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 hover:text-indigo-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm disabled:opacity-50"
                            title={`Login directly as ${t.name} manager`}
                          >
                            {loggingInAsTeamId === t._id ? (
                              <div className="w-3.5 h-3.5 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                            ) : (
                              <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
                            )}
                            <span>Login as Team</span>
                          </button>

                          <button
                            onClick={() => handleOpenRoster(t)}
                            className="min-h-[38px] py-2 px-3 rounded-xl bg-[#00E676]/15 hover:bg-[#00E676]/25 border border-[#00E676]/30 text-[#00E676] font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>Squad ({t.squadCount ?? 0})</span>
                          </button>

                          <button
                            onClick={async () => {
                              if (!selectedTeamRoster || selectedTeamForRoster?._id !== t._id) {
                                const res = await api.getAdminTeamPlayers(t._id);
                                if (res.success) setSelectedTeamRoster(res.data?.players || []);
                              }
                              setPrintableSheetTeam(t);
                            }}
                            className="min-w-[38px] min-h-[38px] p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition-all cursor-pointer flex items-center justify-center"
                            title="Print official match sheet"
                          >
                            <Printer className="w-4 h-4 text-slate-400" />
                          </button>

                          <button
                            onClick={() => setDeletingTeam(t)}
                            className="min-w-[38px] min-h-[38px] p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-400 hover:text-rose-300 transition-all cursor-pointer flex items-center justify-center"
                            title={`Delete ${t.name} (Move to Trash)`}
                          >
                            <Trash2 className="w-4 h-4 text-rose-400" />
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>

              <Pagination
                currentPage={adminTeamsPage}
                totalPages={Math.ceil(adminTeams.length / ADMIN_TEAMS_PER_PAGE)}
                totalItems={adminTeams.length}
                onPageChange={setAdminTeamsPage}
                label="clubs"
              />
            </>
            )}

          </div>
        )}

        {/* ========================================================= */}
        {/* 3B. TRANSFER WINDOW & SQUAD CAPACITY ENGINE */}
        {/* ========================================================= */}
        {(adminTab === 'settings' || adminTab === 'transfer') && (
          <div className="space-y-6">
            
            {/* Header Hero Banner */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#121B28] via-[#101726] to-[#0A0D15] border border-[#2B354F] rounded-3xl p-6 sm:p-7 shadow-2xl">
              <div className="absolute top-0 right-0 w-80 h-80 bg-[#00E676]/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/3" />
              <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E676]/15 border border-[#00E676]/30 text-[#00E676] text-xs font-mono font-bold tracking-wide">
                    <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                    <span>OFFICIAL ROSTER & TRANSFER ENGINE</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-display font-black text-white tracking-tight">
                    Roster Capacity & Mid-Season Transfer Window
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Automated transfer window state machine with Leg 1 completion hooks, 35-player hard squad caps, registration cutoffs, and automated email broadcasts via Resend.
                  </p>
                </div>

                {/* Primary Quick Toggle Button */}
                <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full sm:w-auto shrink-0">
                  <button
                    onClick={handleToggleTransferWindow}
                    disabled={settingsUpdating}
                    className={`px-5 py-3.5 rounded-2xl font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-xl transition-all cursor-pointer disabled:opacity-50 ${
                      leagueSettings?.transferWindowStatus === 'open'
                        ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/20'
                        : 'bg-gradient-to-r from-[#00E676] to-[#00C853] hover:from-[#34f195] hover:to-[#00E676] text-black shadow-[#00E676]/25'
                    }`}
                  >
                    <ArrowRightLeft className="w-4 h-4" />
                    <span>
                      {settingsUpdating
                        ? 'Updating Engine...'
                        : leagueSettings?.transferWindowStatus === 'open'
                        ? 'Close Transfer Window'
                        : '⚡ Open Transfer Window Now'}
                    </span>
                  </button>
                  <span className="text-[11px] text-center text-slate-400 font-mono">
                    {leagueSettings?.transferWindowStatus === 'open'
                      ? 'Registration currently unlocked for all clubs'
                      : 'Player registration locked once cutoff lapses'}
                  </span>
                </div>
              </div>
            </div>

            {/* 4 Status Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* Card 1: Window Status */}
              <div className="p-4 rounded-2xl bg-[#121622] border border-[#232838] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Transfer Window</span>
                  <span className={`w-2.5 h-2.5 rounded-full ${
                    leagueSettings?.transferWindowStatus === 'open' ? 'bg-[#00E676] animate-ping' : 'bg-slate-600'
                  }`} />
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-lg font-black font-display uppercase ${
                    leagueSettings?.transferWindowStatus === 'open' ? 'text-[#00E676]' : 'text-slate-400'
                  }`}>
                    {leagueSettings?.transferWindowStatus === 'open' ? 'OPEN' : 'CLOSED'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {leagueSettings?.transferWindowStatus === 'open'
                    ? 'Clubs can add new players up to 35 maximum'
                    : 'Additions blocked until mid-season window'}
                </p>
              </div>

              {/* Card 2: Registration Lock */}
              <div className="p-4 rounded-2xl bg-[#121622] border border-[#232838] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Registration Gate</span>
                  <Lock className={`w-3.5 h-3.5 ${leagueSettings?.registrationLocked ? 'text-amber-400' : 'text-[#00E676]'}`} />
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-lg font-black font-display uppercase ${
                    leagueSettings?.registrationLocked ? 'text-amber-400' : 'text-[#00E676]'
                  }`}>
                    {leagueSettings?.registrationLocked ? 'LOCKED' : 'UNLOCKED'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {leagueSettings?.registrationLocked
                    ? 'Player additions locked on team dashboards'
                    : 'Approved clubs are eligible to add players'}
                </p>
              </div>

              {/* Card 3: Season Phase */}
              <div className="p-4 rounded-2xl bg-[#121622] border border-[#232838] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Season Phase</span>
                  <Trophy className="w-3.5 h-3.5 text-blue-400" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black font-mono uppercase text-white truncate">
                    {leagueSettings?.seasonPhase?.replace('_', ' ') || 'PRE SEASON'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {leagueSettings?.seasonPhase === 'mid_season_break'
                    ? 'Leg 1 completed • Mid-season recess'
                    : leagueSettings?.seasonPhase === 'leg_1'
                    ? 'Leg 1 underway • Initial cutoff active'
                    : leagueSettings?.seasonPhase === 'leg_2'
                    ? 'Leg 2 underway • Registrations locked'
                    : 'Tournament pre-season stage'}
                </p>
              </div>

              {/* Card 4: Squad Hard Cap */}
              <div className="p-4 rounded-2xl bg-[#121622] border border-[#232838] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Max Squad Limit</span>
                  <Users className="w-3.5 h-3.5 text-[#00E676]" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-black font-mono text-[#00E676]">
                    {leagueSettings?.maxSquadSize || 35} Players
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Hard cap: 36th player rejected across API & portal
                </p>
              </div>

            </div>

            {/* Main Operations Controls Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              
              {/* Left Column: Direct Manual Controls */}
              <div className="bg-[#131622] border border-[#232838] rounded-3xl p-5 sm:p-6 shadow-xl space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <Settings2 className="w-4 h-4 text-[#00E676]" />
                    <h4 className="font-extrabold text-sm text-white">Manual Admin Overrides</h4>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Real-time socket sync</span>
                </div>

                {/* 1. Transfer Window Toggle */}
                <div className="p-4 rounded-2xl bg-[#090B10] border border-[#232838] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-xs text-white">Transfer Window (Open / Closed)</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Status: <strong className={leagueSettings?.transferWindowStatus === 'open' ? 'text-[#00E676]' : 'text-slate-300'}>
                        {leagueSettings?.transferWindowStatus === 'open' ? 'OPEN' : 'CLOSED'}
                      </strong>
                    </div>
                  </div>
                  <button
                    onClick={handleToggleTransferWindow}
                    disabled={settingsUpdating}
                    className={`w-full sm:w-auto min-h-[40px] px-3.5 py-2.5 sm:py-1.5 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                      leagueSettings?.transferWindowStatus === 'open'
                        ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30'
                        : 'bg-[#00E676]/20 hover:bg-[#00E676]/30 text-[#00E676] border border-[#00E676]/30'
                    }`}
                  >
                    {leagueSettings?.transferWindowStatus === 'open' ? 'Close Window' : 'Open Window'}
                  </button>
                </div>

                {/* 2. Registration Lock Toggle */}
                <div className="p-4 rounded-2xl bg-[#090B10] border border-[#232838] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-xs text-white">Player Registration Lock</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Status: <strong className={leagueSettings?.registrationLocked ? 'text-amber-400' : 'text-[#00E676]'}>
                        {leagueSettings?.registrationLocked ? 'LOCKED' : 'UNLOCKED'}
                      </strong>
                    </div>
                  </div>
                  <button
                    onClick={handleToggleRegistrationLock}
                    disabled={settingsUpdating}
                    className={`w-full sm:w-auto min-h-[40px] px-3.5 py-2.5 sm:py-1.5 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                      leagueSettings?.registrationLocked
                        ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {leagueSettings?.registrationLocked ? 'Unlock Registration' : 'Lock Registration'}
                  </button>
                </div>

                {/* 3. Window Closing Date Picker */}
                <div className="p-4 rounded-2xl bg-[#090B10] border border-[#232838] space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <label className="font-bold text-xs text-white">Window Closing Date</label>
                    <span className="text-[10px] font-mono text-slate-400">
                      Current: {leagueSettings?.transferWindowClosesAt ? new Date(leagueSettings.transferWindowClosesAt).toLocaleDateString() : 'Not Set'}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="date"
                      value={transferWindowClosingDate}
                      onChange={(e) => setTransferWindowClosingDate(e.target.value)}
                      className="flex-1 min-h-[42px] bg-[#121622] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                    />
                    <button
                      onClick={() => handleUpdateLeagueSettings({ transferWindowClosesAt: transferWindowClosingDate ? new Date(transferWindowClosingDate) : null })}
                      disabled={settingsUpdating}
                      className="min-h-[42px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors cursor-pointer"
                    >
                      Save Date
                    </button>
                  </div>
                </div>

                {/* 4. Season Phase Dropdown */}
                <div className="p-4 rounded-2xl bg-[#090B10] border border-[#232838] space-y-2">
                  <label className="font-bold text-xs text-white">Current Season Phase</label>
                  <select
                    value={leagueSettings?.seasonPhase || 'pre_season'}
                    onChange={(e) => handleUpdateLeagueSettings({ seasonPhase: e.target.value })}
                    disabled={settingsUpdating}
                    className="w-full bg-[#121622] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                  >
                    <option value="pre_season">Pre-Season (Initial Registration Window)</option>
                    <option value="leg_1">Leg 1 (Matches Underway • Initial Cutoff Active)</option>
                    <option value="mid_season_break">Mid-Season Break (Transfer Window Active)</option>
                    <option value="leg_2">Leg 2 (Fixtures Resumed • Registrations Locked)</option>
                    <option value="completed">Championship Completed</option>
                  </select>
                </div>

              </div>

              {/* Right Column: Resend Broadcast & Automated State Machine */}
              <div className="bg-[#131622] border border-[#232838] rounded-3xl p-5 sm:p-6 shadow-xl space-y-5 flex flex-col justify-between">
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-white/5">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#00E676]" />
                      <h4 className="font-extrabold text-sm text-white">Manager Email Broadcast Engine</h4>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">Resend API Integration</span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    Dispatch official email notifications to all 12 accredited club managers from <strong className="text-white">Skouted Youth League &lt;tournaments@skoutedyouthleague.com&gt;</strong> with live squad counts, the 35-player ceiling, and direct dashboard access links.
                  </p>

                  <div className="p-3.5 sm:p-4 rounded-2xl bg-[#090B10] border border-white/5 space-y-2.5 text-xs text-slate-300 font-mono">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5">
                      <span className="text-slate-400">Sender Address:</span>
                      <span className="text-white font-bold break-all">tournaments@skoutedyouthleague.com</span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5">
                      <span className="text-slate-400">Email Subject:</span>
                      <span className="text-emerald-400 truncate sm:max-w-[200px]" title="Transfer Window Officially Open | Skouted Youth League Championship">
                        Transfer Window Officially Open | ...
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5">
                      <span className="text-slate-400">Eligible Recipients:</span>
                      <span className="text-white">{adminTeams.filter(t => (t.verificationStatus === 'approved' || (t.status === 'Verified' && t.verificationStatus !== 'rejected'))).length || 12} Verified Clubs</span>
                    </div>
                  </div>

                  <button
                    onClick={handleBroadcastTransferWindow}
                    disabled={broadcastLoading}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#00E676] to-[#00C853] hover:from-[#34f195] hover:to-[#00E676] text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-[#00E676]/25 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {broadcastLoading ? (
                      <>
                        <div className="w-4 h-4 rounded-full border-2 border-black border-t-transparent animate-spin" />
                        <span>Dispatching via Resend...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Broadcast Announcement to All Club Managers</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Automated Leg 1 Hook Info Box */}
                <div className="p-4 rounded-2xl bg-[#0A0E18] border border-[#232838] space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Sparkles className="w-4 h-4 text-[#00E676]" />
                    <span>Automated Leg 1 Completion Hook</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    When the final fixture of Matchday 11 (the conclusion of Leg 1 for all 12 teams) is marked as <strong className="text-white">Full Time (FT)</strong>, the backend automatically transitions <code className="text-[#00E676]">transferWindowStatus</code> to <code className="text-[#00E676]">'open'</code>, sets <code className="text-[#00E676]">registrationLocked = false</code>, updates <code className="text-[#00E676]">seasonPhase = 'mid_season_break'</code>, and dispatches individual manager emails.
                  </p>
                </div>

              </div>

            </div>

            {/* Official Social Media Channels Configuration Card */}
            <div className="bg-[#131622] border border-[#232838] rounded-3xl p-5 sm:p-6 shadow-xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-white/5 gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#00E676]" />
                  <h3 className="font-extrabold text-base text-white">Official Social Media Links Configuration</h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Broadcasts live across website header, footer & community pages</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Facebook URL */}
                <div className="p-4 rounded-2xl bg-[#090B10] border border-[#232838] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-xs text-white flex items-center gap-2">
                      <SocialIcon platform="facebook" className="w-4 h-4 text-[#1877F2]" />
                      <span>Facebook URL</span>
                    </label>
                    <a
                      href={socialInputs.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Test</span>
                    </a>
                  </div>
                  <input
                    type="url"
                    value={socialInputs.facebook}
                    onChange={(e) => setSocialInputs(prev => ({ ...prev, facebook: e.target.value }))}
                    placeholder="https://facebook.com/..."
                    className="w-full bg-[#121622] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                  />
                </div>

                {/* Instagram URL */}
                <div className="p-4 rounded-2xl bg-[#090B10] border border-[#232838] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-xs text-white flex items-center gap-2">
                      <SocialIcon platform="instagram" className="w-4 h-4 text-[#E1306C]" />
                      <span>Instagram URL</span>
                    </label>
                    <a
                      href={socialInputs.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Test</span>
                    </a>
                  </div>
                  <input
                    type="url"
                    value={socialInputs.instagram}
                    onChange={(e) => setSocialInputs(prev => ({ ...prev, instagram: e.target.value }))}
                    placeholder="https://instagram.com/..."
                    className="w-full bg-[#121622] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                  />
                </div>

                {/* YouTube URL */}
                <div className="p-4 rounded-2xl bg-[#090B10] border border-[#232838] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-xs text-white flex items-center gap-2">
                      <SocialIcon platform="youtube" className="w-4 h-4 text-[#FF0000]" />
                      <span>YouTube Channel URL</span>
                    </label>
                    <a
                      href={socialInputs.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Test</span>
                    </a>
                  </div>
                  <input
                    type="url"
                    value={socialInputs.youtube}
                    onChange={(e) => setSocialInputs(prev => ({ ...prev, youtube: e.target.value }))}
                    placeholder="https://youtube.com/@..."
                    className="w-full bg-[#121622] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  onClick={() => handleUpdateLeagueSettings({ socialLinks: socialInputs })}
                  disabled={settingsUpdating}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00E676] to-[#00C853] hover:from-[#34f195] hover:to-[#00E676] text-black font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#00E676]/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Save Social Media Links</span>
                </button>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================= */}
        {/* 4. DIAGNOSTICS & SYSTEM SYNC */}
        {/* ========================================================= */}
        {(adminTab === 'settings' || adminTab === 'system') && (
          <div className="space-y-4">
            <div className="bg-[#131622] border border-[#232838] rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-[#00E676]" />
                <span>Tournament Operations Diagnostics</span>
              </h3>

              {syncMsg && (
                <div className="p-3 bg-[#00E676]/10 border border-[#00E676]/30 text-[#00E676] text-xs rounded-xl flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{syncMsg}</span>
                </div>
              )}

              {/* Automated Tournament Engine Controls */}
              <div className="p-4 rounded-2xl bg-[#090B10] border border-[#232838] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#00E676]" />
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Automated Tournament Fixture Engine</h4>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30 font-bold self-start sm:self-auto">
                    ALGORITHMIC ENGINE ACTIVE
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Run the Berger round-robin polygon scheduling engine to automatically generate balanced match schedules for the 12-Club Youth League Championship (22 matchdays, Home & Away) with automated pitch and time slot allocation.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      setAutoScheduleErrMsg('');
                      setAutoScheduleSuccessMsg('');
                      setShowAutoScheduleModal(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#00E676] hover:bg-[#00c968] text-black font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#00E676]/20 cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Launch Auto-Scheduler Wizard</span>
                  </button>
                </div>
              </div>

              {/* Transfer Window Quick Access Card in System tab */}
              <div className="p-4 rounded-2xl bg-[#090B10] border border-[#232838] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-[#00E676]" />
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Transfer Window & Roster Engine</h4>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold self-start sm:self-auto ${
                    leagueSettings?.transferWindowStatus === 'open'
                      ? 'bg-[#00E676]/15 border-[#00E676]/30 text-[#00E676]'
                      : 'bg-white/5 border-white/10 text-slate-400'
                  }`}>
                    {leagueSettings?.transferWindowStatus === 'open' ? 'WINDOW OPEN' : 'WINDOW CLOSED'}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Manage the official mid-season transfer window, registration cutoffs, 35-player squad hard cap, and automated Leg 1 completion hooks.
                </p>
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <button
                    onClick={() => setAdminTab('transfer')}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 border border-white/15 cursor-pointer"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                    <span>Open Transfer Window Engine</span>
                  </button>
                  <button
                    onClick={handleToggleTransferWindow}
                    disabled={settingsUpdating}
                    className={`px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                      leagueSettings?.transferWindowStatus === 'open'
                        ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30'
                        : 'bg-[#00E676]/20 hover:bg-[#00E676]/30 text-[#00E676] border border-[#00E676]/30'
                    }`}
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>{leagueSettings?.transferWindowStatus === 'open' ? 'Close Window' : 'Open Window'}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#090B10] border border-[#232838] space-y-3">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">League Standings Table Calculation</h4>
                <p className="text-xs text-slate-400">
                  Force a full recalculation of points (PTS), goals (GF/GA/GD), and form guides (W/D/L) across all finished fixtures (`FT`).
                </p>
                <button
                  onClick={handleRecalculateStandings}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 border border-white/15 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Recalculate Table &amp; Player Stats</span>
                </button>
              </div>



            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* AUTOMATED SOCIAL FEED & CHANNELS MANAGER */}
        {/* ========================================================= */}
        {adminTab === 'social' && (
          <AdminSocialManager />
        )}

        {/* ========================================================= */}
        {/* 6. MEDIA, PODCASTS & SPONSORS MANAGER */}
        {/* ========================================================= */}
        {adminTab === 'media' && (
          <AdminMediaManager />
        )}

        {/* ========================================================= */}
        {/* 7. TRASH & RECYCLE BIN / RECOVERY MANAGER */}
        {/* ========================================================= */}
        {adminTab === 'trash' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header & Controls */}
            <div className="bg-[#10131C] border border-slate-800 rounded-3xl p-4 sm:p-6 lg:p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/5 rounded-full blur-3xl pointer-events-none" />
              <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold uppercase tracking-wider mb-2.5 sm:mb-3">
                    <Trash2 className="w-3.5 h-3.5" />
                    Recycle Bin & Safe Recovery
                  </div>
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-white tracking-tight">
                    Deleted Records Archive
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl leading-relaxed">
                    Safely inspect teams, fixtures, and squad players removed from the active system. You can restore records instantly or purge them permanently.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                  <button
                    onClick={loadTrashData}
                    disabled={trashLoading}
                    className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/50 text-slate-200 text-xs sm:text-sm font-semibold transition-all hover:scale-[1.02] cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${trashLoading ? 'animate-spin text-[#00E676]' : ''}`} />
                    <span>Refresh</span>
                  </button>

                  <button
                    onClick={() => setShowEmptyTrashModal(true)}
                    disabled={trashLoading || (trashData.counts.total === 0)}
                    className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs sm:text-sm font-bold transition-all hover:scale-[1.02] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>Empty Trash ({trashData.counts.total || 0})</span>
                  </button>
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 mt-5 pt-5 border-t border-slate-800/80">
                {[
                  { id: 'all', label: 'All Items', count: trashData.counts.total },
                  { id: 'teams', label: 'Deleted Teams', count: trashData.counts.teams },
                  { id: 'fixtures', label: 'Deleted Fixtures', count: trashData.counts.fixtures },
                  { id: 'players', label: 'Deleted Players', count: trashData.counts.players }
                ].map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setTrashCategoryFilter(cat.id);
                      setTrashTeamsPage(1);
                      setTrashFixturesPage(1);
                      setTrashPlayersPage(1);
                    }}
                    className={`min-h-[38px] whitespace-nowrap shrink-0 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      trashCategoryFilter === cat.id
                        ? 'bg-[#00E676] text-black shadow-lg shadow-[#00E676]/20'
                        : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      trashCategoryFilter === cat.id ? 'bg-black/20 text-black' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {cat.count || 0}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Content Lists */}
            {trashLoading ? (
              <div className="bg-[#10131C] border border-slate-800 rounded-3xl p-12 text-center">
                <div className="w-8 h-8 rounded-full border-2 border-[#00E676] border-t-transparent animate-spin mx-auto mb-4" />
                <p className="text-slate-400 text-sm font-medium">Loading trash archives...</p>
              </div>
            ) : trashData.counts.total === 0 ? (
              <div className="bg-[#10131C] border border-slate-800 rounded-3xl p-16 text-center">
                <div className="w-16 h-16 rounded-3xl bg-slate-800/50 border border-slate-700/50 flex items-center justify-center text-slate-400 mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8 text-[#00E676]" />
                </div>
                <h3 className="text-xl font-bold text-white mb-1">Recycle Bin is Empty</h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  No deleted clubs, fixtures, or players in trash. Whenever items are deleted from the portal, they will be kept here safely for recovery.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {/* 1. DELETED TEAMS SECTION */}
                {(trashCategoryFilter === 'all' || trashCategoryFilter === 'teams') && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Shield className="w-5 h-5 text-indigo-400" />
                        <h3 className="text-lg font-bold text-white">Deleted Clubs & Teams</h3>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-bold">
                          {trashData.teams.length}
                        </span>
                      </div>
                    </div>

                    {trashData.teams.length === 0 ? (
                      <div className="bg-[#10131C]/60 border border-slate-800/60 rounded-2xl p-6 text-center text-slate-400 text-xs">
                        No deleted teams currently in trash.
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {trashData.teams.slice((trashTeamsPage - 1) * TRASH_PER_PAGE, trashTeamsPage * TRASH_PER_PAGE).map(team => (
                          <div
                            key={team._id}
                            className="bg-[#10131C] border border-slate-800/80 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between transition-all"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-3 mb-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                                    {team.logo ? (
                                      <img src={team.logo} alt={team.name} className="w-full h-full object-cover" />
                                    ) : (
                                      <Shield className="w-5 h-5 text-slate-500" />
                                    )}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-white text-base leading-snug">{team.name}</h4>
                                    <p className="text-xs text-slate-400">{team.category || 'Standard Club'}</p>
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/20">
                                  Deleted
                                </span>
                              </div>

                              <div className="space-y-1.5 text-xs text-slate-400 bg-slate-900/60 rounded-xl p-3 mb-4">
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Manager:</span>
                                  <span className="text-slate-300 font-medium">{team.managerName || 'None'}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Contact:</span>
                                  <span className="text-slate-300 font-mono text-[11px] truncate max-w-[170px]">{team.contactEmail || team.managerPhone || 'N/A'}</span>
                                </div>
                                {team.deletedAt && (
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Deleted On:</span>
                                    <span className="text-rose-400/80 font-mono text-[11px]">{new Date(team.deletedAt).toLocaleDateString()}</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                              <button
                                onClick={() => handleRestoreTeamAction(team._id, team.name)}
                                disabled={restoringItemId === team._id}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#00E676]/15 hover:bg-[#00E676]/25 border border-[#00E676]/30 text-[#00E676] text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                              >
                                <RotateCcw className={`w-3.5 h-3.5 ${restoringItemId === team._id ? 'animate-spin' : ''}`} />
                                <span>{restoringItemId === team._id ? 'Restoring...' : 'Restore Team'}</span>
                              </button>

                              <button
                                onClick={() => setPermanentDeleteItem({ type: 'team', id: team._id, name: team.name })}
                                className="inline-flex items-center justify-center p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-xs font-semibold transition-all cursor-pointer hover:border-rose-500/40"
                                title="Delete Permanently"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <Pagination
                        currentPage={trashTeamsPage}
                        totalPages={Math.ceil(trashData.teams.length / TRASH_PER_PAGE)}
                        totalItems={trashData.teams.length}
                        onPageChange={setTrashTeamsPage}
                        label="teams"
                      />
                    </>
                    )}
                  </div>
                )}

                {/* 2. DELETED FIXTURES SECTION */}
                {(trashCategoryFilter === 'all' || trashCategoryFilter === 'fixtures') && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-amber-400" />
                        <h3 className="text-lg font-bold text-white">Deleted Fixtures</h3>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-bold">
                          {trashData.fixtures.length}
                        </span>
                      </div>
                    </div>

                    {trashData.fixtures.length === 0 ? (
                      <div className="bg-[#10131C]/60 border border-slate-800/60 rounded-2xl p-6 text-center text-slate-400 text-xs">
                        No deleted fixtures currently in trash.
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {trashData.fixtures.slice((trashFixturesPage - 1) * TRASH_PER_PAGE, trashFixturesPage * TRASH_PER_PAGE).map(fix => (
                          <div
                            key={fix._id}
                            className="bg-[#10131C] border border-slate-800/80 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between transition-all"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="text-xs text-amber-400 font-bold">{fix.stage || `Matchday ${fix.matchday || 1}`}</span>
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/20">
                                  Deleted
                                </span>
                              </div>

                              <div className="font-bold text-white text-sm mb-3">
                                {fix.homeTeam?.name || 'TBD'} vs {fix.awayTeam?.name || 'TBD'}
                              </div>

                              <div className="space-y-1 text-xs text-slate-400 bg-slate-900/60 rounded-xl p-3 mb-4">
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Date:</span>
                                  <span className="text-slate-300">{fix.date ? new Date(fix.date).toLocaleDateString() : 'N/A'}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Venue:</span>
                                  <span className="text-slate-300 truncate max-w-[160px]">{fix.venue || 'Stadium'}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                              <button
                                onClick={() => handleRestoreFixtureAction(fix._id, `${fix.homeTeam?.name || 'TBD'} vs ${fix.awayTeam?.name || 'TBD'}`)}
                                disabled={restoringItemId === fix._id}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#00E676]/15 hover:bg-[#00E676]/25 border border-[#00E676]/30 text-[#00E676] text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                              >
                                <RotateCcw className={`w-3.5 h-3.5 ${restoringItemId === fix._id ? 'animate-spin' : ''}`} />
                                <span>{restoringItemId === fix._id ? 'Restoring...' : 'Restore Fixture'}</span>
                              </button>

                              <button
                                onClick={() => setPermanentDeleteItem({ type: 'fixture', id: fix._id, name: `${fix.homeTeam?.name || 'Home'} vs ${fix.awayTeam?.name || 'Away'}` })}
                                className="inline-flex items-center justify-center p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-xs font-semibold transition-all cursor-pointer hover:border-rose-500/40"
                                title="Delete Permanently"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <Pagination
                        currentPage={trashFixturesPage}
                        totalPages={Math.ceil(trashData.fixtures.length / TRASH_PER_PAGE)}
                        totalItems={trashData.fixtures.length}
                        onPageChange={setTrashFixturesPage}
                        label="fixtures"
                      />
                    </>
                    )}
                  </div>
                )}

                {/* 3. DELETED PLAYERS SECTION */}
                {(trashCategoryFilter === 'all' || trashCategoryFilter === 'players') && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-emerald-400" />
                        <h3 className="text-lg font-bold text-white">Deleted Squad Players</h3>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-bold">
                          {trashData.players.length}
                        </span>
                      </div>
                    </div>

                    {trashData.players.length === 0 ? (
                      <div className="bg-[#10131C]/60 border border-slate-800/60 rounded-2xl p-6 text-center text-slate-400 text-xs">
                        No deleted squad players currently in trash.
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {trashData.players.slice((trashPlayersPage - 1) * TRASH_PER_PAGE, trashPlayersPage * TRASH_PER_PAGE).map(player => (
                          <div
                            key={player._id}
                            className="bg-[#10131C] border border-slate-800/80 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between transition-all"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-3 mb-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                                    {player.photo ? (
                                      <img src={player.photo} alt={player.firstName} className="w-full h-full object-cover" />
                                    ) : (
                                      <User className="w-5 h-5 text-slate-500" />
                                    )}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-white text-sm leading-snug">
                                      {player.firstName} {player.lastName}
                                    </h4>
                                    <p className="text-xs text-slate-400">
                                      #{player.jerseyNumber || '-'} • {player.position || 'Player'}
                                    </p>
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/20">
                                  Deleted
                                </span>
                              </div>

                              <div className="space-y-1 text-xs text-slate-400 bg-slate-900/60 rounded-xl p-3 mb-4">
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Club / Team:</span>
                                  <span className="text-slate-300 font-medium">{player.team?.name || 'Unassigned'}</span>
                                </div>
                                {player.deletedAt && (
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Deleted On:</span>
                                    <span className="text-rose-400/80 font-mono text-[11px]">{new Date(player.deletedAt).toLocaleDateString()}</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                              <button
                                onClick={() => handleRestorePlayerAction(player._id, `${player.firstName} ${player.lastName}`)}
                                disabled={restoringItemId === player._id}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#00E676]/15 hover:bg-[#00E676]/25 border border-[#00E676]/30 text-[#00E676] text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                              >
                                <RotateCcw className={`w-3.5 h-3.5 ${restoringItemId === player._id ? 'animate-spin' : ''}`} />
                                <span>{restoringItemId === player._id ? 'Restoring...' : 'Restore Player'}</span>
                              </button>

                              <button
                                onClick={() => setPermanentDeleteItem({ type: 'player', id: player._id, name: `${player.firstName} ${player.lastName}` })}
                                className="inline-flex items-center justify-center p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-xs font-semibold transition-all cursor-pointer hover:border-rose-500/40"
                                title="Delete Permanently"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <Pagination
                        currentPage={trashPlayersPage}
                        totalPages={Math.ceil(trashData.players.length / TRASH_PER_PAGE)}
                        totalItems={trashData.players.length}
                        onPageChange={setTrashPlayersPage}
                        label="players"
                      />
                    </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </main>

        </div>
      </div>

      {/* 4. Mobile Sticky Quick-Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0F172A]/95 backdrop-blur-md border-t border-slate-800 px-1.5 pt-1.5 flex items-center justify-around safe-bottom shadow-[0_-10px_30px_rgba(0,0,0,0.45)]">
        {[
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'teams', label: 'Teams', icon: ShieldCheck, badge: pendingCount > 0 ? pendingCount : null },
          { id: 'operator', label: 'Live Ops', icon: Radio, isLive: liveMatchesCount > 0, isCenterAccent: true },
          { id: 'fixtures', label: 'Fixtures', icon: CalendarDays },
          { id: 'menu', label: 'More', icon: Menu, isMenu: true }
        ].map(action => {
          const Icon = action.icon;
          const active = !action.isMenu && (adminTab === action.id || (action.id === 'teams' && adminTab === 'clubs'));
          return (
            <button
              key={action.id}
              onClick={() => {
                if (action.isMenu) {
                  setMobileDrawerOpen(true);
                } else {
                  setAdminTab(action.id);
                }
              }}
              className={`flex-1 min-h-[50px] flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer relative ${
                active ? 'text-[#00E676]' : 'text-slate-400 hover:text-white'
              }`}
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-0.5 rounded-full bg-[#00E676]" />
              )}
              <div className={`relative ${
                action.isCenterAccent
                  ? `p-1.5 rounded-xl transition-colors ${active ? 'bg-[#00E676]/20 text-[#00E676]' : 'bg-white/5 text-slate-300'}`
                  : ''
              }`}>
                <Icon className="w-5 h-5" />
                {action.badge && (
                  <span className="absolute -top-1.5 -right-2 px-1 py-0.2 rounded-full bg-amber-500 text-black text-[9px] font-mono font-black leading-tight">
                    {action.badge}
                  </span>
                )}
                {action.isLive && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                )}
              </div>
              <span className="text-[10px] font-bold mt-0.5 truncate max-w-full">{action.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: ROSTER INSPECTOR MODAL */}
      {/* ========================================================= */}
      {selectedTeamForRoster && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto no-print">
          <div className="bg-[#10131C] border-t sm:border border-[#232838] w-full max-w-4xl rounded-t-3xl sm:rounded-3xl p-4 sm:p-7 shadow-2xl space-y-4 sm:space-y-5 my-0 sm:my-auto max-h-[92dvh] flex flex-col safe-bottom">
            
            {/* Modal Header */}
            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3 pr-10 sm:pr-0 min-w-0">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#1C2030] border border-white/10 p-1 flex items-center justify-center shrink-0">
                  {selectedTeamForRoster.logo ? (
                    <img src={selectedTeamForRoster.logo} alt="" className="w-full h-full object-contain" />
                  ) : (
                    <span className="font-black text-sm text-[#00E676]">{selectedTeamForRoster.shortCode}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <h3 className="font-extrabold text-sm sm:text-base text-white truncate">{selectedTeamForRoster.name}</h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-slate-300 shrink-0">
                      {selectedTeamForRoster.shortCode}
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border shrink-0 ${
                      (selectedTeamForRoster.status === 'Verified' || selectedTeamForRoster.isVerified)
                        ? 'bg-[#00E676]/15 text-[#00E676] border-[#00E676]/30'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}>
                      {(selectedTeamForRoster.status === 'Verified' || selectedTeamForRoster.isVerified) ? 'Verified' : 'Pending OTP'}
                    </span>
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-400 font-mono mt-0.5 truncate">
                    Manager: {selectedTeamForRoster.managerName} • {selectedTeamForRoster.managerEmail}
                  </div>
                </div>
              </div>

              {/* Header Actions */}
              <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                {/* Admin Direct Verify Action (Bypass OTP) */}
                <button
                  onClick={() => handleVerifyTeam(
                    selectedTeamForRoster._id,
                    (selectedTeamForRoster.status === 'Verified' || selectedTeamForRoster.isVerified) ? 'Pending Verification' : 'Verified'
                  )}
                  disabled={verifyingTeamId === selectedTeamForRoster._id}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border ${
                    (selectedTeamForRoster.status === 'Verified' || selectedTeamForRoster.isVerified)
                      ? 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                      : 'bg-[#00E676] hover:bg-[#00c968] text-black font-extrabold border-[#00E676] shadow-lg shadow-[#00E676]/20'
                  }`}
                  title="Toggle team verification without requiring manager OTP"
                >
                  {verifyingTeamId === selectedTeamForRoster._id ? (
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {(selectedTeamForRoster.status === 'Verified' || selectedTeamForRoster.isVerified)
                      ? 'Set Pending'
                      : 'Verify Club'}
                  </span>
                </button>

                <button
                  onClick={() => setShowAdminAddPlayerModal(true)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#00E676] hover:bg-[#00c968] text-black font-extrabold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-[#00E676]/20"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Player</span>
                </button>

                <button
                  onClick={() => setPrintableSheetTeam(selectedTeamForRoster)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border border-white/10"
                >
                  <Printer className="w-3.5 h-3.5 text-[#00E676]" />
                  <span>Match Sheet</span>
                </button>

                <button
                  onClick={() => handleLoginAsTeam(selectedTeamForRoster)}
                  disabled={loggingInAsTeamId === selectedTeamForRoster._id}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm disabled:opacity-50"
                  title="Switch and login to Team Portal as this club manager"
                >
                  {loggingInAsTeamId === selectedTeamForRoster._id ? (
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                  ) : (
                    <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
                  )}
                  <span>Login as Team</span>
                </button>

                <button
                  onClick={() => setSelectedTeamForRoster(null)}
                  className="absolute top-0 right-0 sm:static w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  aria-label="Close Roster Inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Squad Stats Bar */}
            <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-[#090B10] border border-[#1E2332] text-xs shrink-0">
              <div className="text-center">
                <div className="text-[10px] uppercase font-bold text-slate-500">Total Registered</div>
                <div className="text-base font-bold text-white font-mono mt-0.5">
                  {selectedTeamRoster.length} Players
                </div>
              </div>
              <div className="text-center border-x border-white/5">
                <div className="text-[10px] uppercase font-bold text-slate-500">Accredited & Eligible</div>
                <div className="text-base font-bold text-[#00E676] font-mono mt-0.5">
                  {selectedTeamRoster.filter(p => p.status === 'Eligible' && p.isEligible !== false).length}
                </div>
              </div>
              <div className="text-center">
                <div className="text-[10px] uppercase font-bold text-slate-500">Suspended / Ineligible</div>
                <div className="text-base font-bold text-rose-400 font-mono mt-0.5">
                  {selectedTeamRoster.filter(p => p.status === 'Suspended' || p.isEligible === false).length}
                </div>
              </div>
            </div>

            {/* Squad Filters */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Filter squad by name or jersey #..."
                  value={rosterSearch}
                  onChange={(e) => {
                    setRosterSearch(e.target.value);
                    setAdminRosterPage(1);
                  }}
                  className="w-full bg-[#090B10] border border-[#232838] rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00E676]"
                />
              </div>

              {/* Position Filter Pills */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {['All', 'GK', 'DEF', 'MID', 'FWD'].map(pos => (
                  <button
                    key={pos}
                    onClick={() => {
                      setRosterPositionFilter(pos);
                      setAdminRosterPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                      rosterPositionFilter === pos
                        ? 'bg-[#00E676] text-black font-extrabold'
                        : 'bg-[#181C28] text-slate-400 hover:text-white border border-white/5'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <select
                value={rosterStatusFilter}
                onChange={(e) => {
                  setRosterStatusFilter(e.target.value);
                  setAdminRosterPage(1);
                }}
                className="bg-[#090B10] border border-[#232838] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#00E676]"
              >
                <option value="All">All Eligibility</option>
                <option value="Eligible">Eligible Only</option>
                <option value="Suspended">Suspended Only</option>
              </select>
            </div>

            {/* Player Squad Table / List (Scrollable) */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {rosterLoading ? (
                <div className="py-12 text-center text-slate-400">
                  <div className="w-7 h-7 rounded-full border-2 border-[#00E676] border-t-transparent animate-spin mx-auto mb-2" />
                  <span className="text-xs font-mono">Fetching full team roster...</span>
                </div>
              ) : selectedTeamRoster.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  No players registered in this squad yet.
                </div>
              ) : (
                (() => {
                  const filtered = selectedTeamRoster.filter(p => {
                    const matchSearch =
                      !rosterSearch ||
                      `${p.firstName} ${p.lastName}`.toLowerCase().includes(rosterSearch.toLowerCase()) ||
                      p.jerseyNumber?.toString() === rosterSearch.trim();
                    const matchPos =
                      rosterPositionFilter === 'All' || p.position === rosterPositionFilter;
                    const matchStatus =
                      rosterStatusFilter === 'All' ||
                      (rosterStatusFilter === 'Eligible' && p.status === 'Eligible' && p.isEligible !== false) ||
                      (rosterStatusFilter === 'Suspended' && (p.status === 'Suspended' || p.isEligible === false));
                    return matchSearch && matchPos && matchStatus;
                  });

                  if (filtered.length === 0) {
                    return (
                      <div className="py-8 text-center text-slate-500 text-xs">
                        No players match the applied search or filter.
                      </div>
                    );
                  }

                  const paginatedRoster = filtered.slice(
                    (adminRosterPage - 1) * ADMIN_ROSTER_PER_PAGE,
                    adminRosterPage * ADMIN_ROSTER_PER_PAGE
                  );

                  return (
                    <>
                      <div className="space-y-2">
                        {paginatedRoster.map(p => {
                    const isEligible = p.status === 'Eligible' && p.isEligible !== false;
                    const role = p.role || 'Squad Player';

                    // Position badge colors
                    const posColor =
                      p.position === 'GK'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : p.position === 'DEF'
                        ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                        : p.position === 'MID'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/30';

                    return (
                      <div
                        key={p._id}
                        className="p-3 rounded-2xl bg-[#090B10] hover:bg-[#121622] border border-[#202536] hover:border-[#2C344B] flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
                      >
                        {/* Player Left: Photo, Jersey, Name, Position (Clickable to view full details) */}
                        <div
                          onClick={() => setSelectedPlayerForDetails(p)}
                          className="flex items-center gap-3 flex-1 cursor-pointer group/player"
                          title="Click to view full player details & tournament stats"
                        >
                          {/* Profile Photo */}
                          <div className="w-11 h-11 rounded-xl bg-[#1C2030] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center group-hover/player:border-[#00E676]/50 transition-colors shadow-inner">
                            {p.photo ? (
                              <img src={p.photo} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <User className="w-5 h-5 text-slate-500" />
                            )}
                          </div>

                          {/* Jersey & Name */}
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-sm text-[#00E676]">
                                #{p.jerseyNumber}
                              </span>
                              <span className="font-bold text-sm text-white group-hover/player:text-[#00E676] transition-colors flex items-center gap-1.5">
                                {p.firstName} {p.lastName}
                                <span className="text-[10px] text-slate-500 font-normal font-sans group-hover/player:text-slate-300">
                                  (view details)
                                </span>
                              </span>
                              
                              {/* Role Badges */}
                              {role === 'Captain' && (
                                <span className="text-[10px] font-black px-1.5 py-0.2 rounded bg-amber-400 text-black uppercase tracking-wider">
                                  C
                                </span>
                              )}
                              {role === 'Vice Captain' && (
                                <span className="text-[10px] font-black px-1.5 py-0.2 rounded bg-cyan-400 text-black uppercase tracking-wider">
                                  VC
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-mono">
                              <span className={`px-1.5 py-0.2 rounded border text-[10px] font-bold ${posColor}`}>
                                {p.position}
                              </span>
                              <span>•</span>
                              <span>Age: {p.age || 'N/A'}</span>
                              <span>•</span>
                              <span>Registered {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : 'Active'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Player Right: Eligibility Status & Action Buttons */}
                        <div className="flex items-center gap-2 justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-white/5">
                          {/* Eligibility Badge */}
                          <div className="text-right">
                            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                              isEligible
                                ? 'bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30'
                                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}>
                              {isEligible ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                              <span>{isEligible ? 'Eligible' : 'Suspended'}</span>
                            </span>
                            {p.suspensionReason && !isEligible && (
                              <div className="text-[10px] text-rose-400/80 font-mono max-w-[140px] truncate" title={p.suspensionReason}>
                                {p.suspensionReason}
                              </div>
                            )}
                          </div>

                          {/* View Full Dossier Button */}
                          <button
                            onClick={() => setSelectedPlayerForDetails(p)}
                            className="min-w-[36px] min-h-[36px] p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 cursor-pointer flex items-center justify-center"
                            title="View Full Player Dossier & Tournament Statistics"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#00E676]" />
                          </button>

                          {/* Quick Toggle Eligibility Button */}
                          <button
                            onClick={() => handleToggleEligibility(p)}
                            className={`min-w-[36px] min-h-[36px] p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                              isEligible
                                ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/30'
                                : 'bg-[#00E676]/10 hover:bg-[#00E676]/20 text-[#00E676] border-[#00E676]/30'
                            }`}
                            title={isEligible ? 'Suspend player from matchday participation' : 'Restore player eligibility'}
                          >
                            {isEligible ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                            <span className="text-[10px] hidden sm:inline">
                              {isEligible ? 'Suspend' : 'Reinstate'}
                            </span>
                          </button>

                          {/* Quick Edit Info Button */}
                          <button
                            onClick={() => handleOpenQuickEdit(p)}
                            className="min-w-[36px] min-h-[36px] p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 cursor-pointer flex items-center justify-center"
                            title="Edit / Correct Player Name, Jersey, Position, Role"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete Player Button (Move to Trash) */}
                          <button
                            onClick={async () => {
                              if (window.confirm(`Move player ${p.firstName} ${p.lastName} to Trash?`)) {
                                try {
                                  const res = await api.trashAdminPlayer(p._id);
                                  if (res?.success) {
                                    setTeamVerificationToast({
                                      type: 'success',
                                      msg: `Player "${p.firstName} ${p.lastName}" moved to Trash.`
                                    });
                                    setTimeout(() => setTeamVerificationToast(null), 5000);
                                    if (selectedTeamForRoster?._id) {
                                      const squadRes = await api.getAdminTeamPlayers(selectedTeamForRoster._id);
                                      if (squadRes.success) setSelectedTeamRoster(squadRes.data?.players || []);
                                    }
                                    loadTrashData();
                                    loadAdminData();
                                  } else {
                                    setTeamVerificationToast({
                                      type: 'error',
                                      msg: res?.error || 'Failed to move player to trash'
                                    });
                                  }
                                } catch (err) {
                                  setTeamVerificationToast({
                                    type: 'error',
                                    msg: err.message
                                  });
                                }
                              }
                            }}
                            className="min-w-[36px] min-h-[36px] p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20 cursor-pointer transition-colors flex items-center justify-center"
                            title="Move player to Trash"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Pagination
                  currentPage={adminRosterPage}
                  totalPages={Math.ceil(filtered.length / ADMIN_ROSTER_PER_PAGE)}
                  totalItems={filtered.length}
                  onPageChange={setAdminRosterPage}
                  label="players"
                />
              </>
            );
          })()
              )}
            </div>

            {/* Modal Footer */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-500 shrink-0">
              <span className="font-mono">Skouted Youth League Roster Verification Protocol Active</span>
              <button
                onClick={() => setSelectedTeamForRoster(null)}
                className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
              >
                Done
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2A: ADMIN ADD PLAYER TO TEAM MODAL */}
      {/* ========================================================= */}
      <PlayerFormModal
        isOpen={showAdminAddPlayerModal}
        mode="add"
        team={selectedTeamForRoster}
        existingSquad={selectedTeamRoster}
        isAdmin={true}
        onClose={() => setShowAdminAddPlayerModal(false)}
        onSubmit={handleAddPlayerAdmin}
        isSubmitting={editPlayerLoading}
      />

      {/* ========================================================= */}
      {/* MODAL 2B: QUICK EDIT PLAYER MODAL */}
      {/* ========================================================= */}
      <PlayerFormModal
        isOpen={Boolean(editingPlayer)}
        mode="edit"
        player={editingPlayer}
        team={selectedTeamForRoster}
        existingSquad={selectedTeamRoster}
        isAdmin={true}
        onClose={() => setEditingPlayer(null)}
        onSubmit={handleSavePlayerEdit}
        isSubmitting={editPlayerLoading}
      />

      {/* ========================================================= */}
      {/* MODAL 3: MATCHDAY LINEUP INSPECTION MODAL */}
      {/* ========================================================= */}
      {inspectingFixtureLineups && (() => {
        const resolveTeamDetails = (teamRef, fallbackName = 'Club') => {
          const teamId = (typeof teamRef === 'object' && teamRef !== null) ? (teamRef._id || teamRef.id) : teamRef;
          const matchInTeams = (Array.isArray(teams) && teams.find(t => String(t._id || t.id) === String(teamId))) || null;
          const matchInAdminTeams = (Array.isArray(adminTeams) && adminTeams.find(t => String(t._id || t.id) === String(teamId))) || null;

          if (typeof teamRef === 'object' && teamRef !== null && teamRef.name) {
            return {
              ...teamRef,
              squad: (Array.isArray(teamRef.squad) && teamRef.squad.length > 0) ? teamRef.squad : (matchInTeams?.squad || matchInAdminTeams?.squad || []),
              logo: teamRef.logo || matchInTeams?.logo || matchInAdminTeams?.logo || '',
              shortCode: teamRef.shortCode || matchInTeams?.shortCode || matchInAdminTeams?.shortCode || '',
              homeKitColor: teamRef.homeKitColor || matchInTeams?.homeKitColor || matchInAdminTeams?.homeKitColor || '#00E676'
            };
          }

          if (matchInTeams) return matchInTeams;
          if (matchInAdminTeams) return matchInAdminTeams;

          return {
            _id: teamId,
            name: (typeof teamRef === 'object' && teamRef?.name) || fallbackName,
            shortCode: (typeof teamRef === 'object' && teamRef?.shortCode) || '',
            squad: [],
            logo: '',
            homeKitColor: '#00E676'
          };
        };

        const homeTeamObj = resolveTeamDetails(inspectingFixtureLineups.homeTeam, inspectingFixtureLineups.homeTeamName || 'Home Club');
        const awayTeamObj = resolveTeamDetails(inspectingFixtureLineups.awayTeam, inspectingFixtureLineups.awayTeamName || 'Away Club');

        const homeName = homeTeamObj.name || inspectingFixtureLineups.homeTeamName || 'Home Club';
        const awayName = awayTeamObj.name || inspectingFixtureLineups.awayTeamName || 'Away Club';
        const homeCode = (homeTeamObj.shortCode || '').trim();
        const awayCode = (awayTeamObj.shortCode || '').trim();

        const homeStarting = inspectingFixtureLineups.homeLineup?.startingXI || [];
        const homeBench = inspectingFixtureLineups.homeLineup?.bench || [];
        const homeFormation = inspectingFixtureLineups.homeLineup?.formation || '4-3-3';

        const awayStarting = inspectingFixtureLineups.awayLineup?.startingXI || [];
        const awayBench = inspectingFixtureLineups.awayLineup?.bench || [];
        const awayFormation = inspectingFixtureLineups.awayLineup?.formation || '4-3-3';

        const inspectorEvents = inspectingFixtureLineups?.events || inspectingFixtureLineups?.fixtureEvents || [];

        return (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-5 overflow-y-auto no-print">
            <div
              ref={lineupInspectRef}
              className="bg-[#10131C] border-t sm:border border-[#232838] w-full max-w-5xl rounded-t-3xl sm:rounded-3xl p-3.5 sm:p-6 shadow-2xl space-y-4 my-0 sm:my-auto max-h-[94dvh] flex flex-col safe-bottom"
            >
              
              {/* Modal Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-3">
                  <img src={leagueLogoAsset} alt="Skouted League" className="w-9 h-9 object-contain shrink-0 rounded-lg" />
                  <div>
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-[#00E676]" />
                      <h3 className="font-extrabold text-base text-white tracking-tight">Matchday Starting XI & Bench Inspection</h3>
                    </div>
                    <div className="text-xs text-slate-400 font-mono mt-0.5">
                      {homeName} vs {awayName}
                      {inspectingFixtureLineups.date ? ` • ${inspectingFixtureLineups.date}` : ''}
                      {inspectingFixtureLineups.time ? ` at ${inspectingFixtureLineups.time}` : ''}
                      {inspectingFixtureLineups.venue ? ` (${inspectingFixtureLineups.venue})` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap no-export">
                  {/* View Mode Toggle */}
                  <div className="flex items-center bg-[#090B10] p-1 rounded-xl border border-white/10 shrink-0">
                    <button
                      type="button"
                      onClick={() => setLineupModalViewMode('pitch')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        lineupModalViewMode === 'pitch'
                          ? 'bg-[#00E676] text-black shadow-md shadow-[#00E676]/20'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Pitch</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLineupModalViewMode('list')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        lineupModalViewMode === 'list'
                          ? 'bg-[#00E676] text-black shadow-md shadow-[#00E676]/20'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>List</span>
                    </button>
                  </div>

                  {/* Export & Share Controls */}
                  <div className="flex items-center gap-1 bg-[#090B10] p-1 rounded-xl border border-white/10 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleExportLineup('image')}
                      disabled={isExportingLineup}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-200 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                      title="Download high-resolution image (PNG)"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#00E676]" />
                      <span>{isExportingLineup && exportLineupType === 'image' ? 'Saving...' : 'Image'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportLineup('pdf')}
                      disabled={isExportingLineup}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-200 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                      title="Download official PDF sheet"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-400" />
                      <span>{isExportingLineup && exportLineupType === 'pdf' ? 'Building...' : 'PDF'}</span>
                    </button>

                    {typeof navigator !== 'undefined' && navigator.share && (
                      <button
                        type="button"
                        onClick={() => handleExportLineup('share')}
                        disabled={isExportingLineup}
                        className="px-2.5 py-1 rounded-lg bg-[#00E676]/15 hover:bg-[#00E676]/25 text-xs font-bold text-[#00E676] flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                        title="Share lineup to WhatsApp, Telegram, etc."
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share</span>
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => handleSendLineupReminder(inspectingFixtureLineups._id)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Mail className="w-3.5 h-3.5 text-amber-400" />
                    <span className="hidden sm:inline">Resend Reminder</span>
                  </button>

                  <button
                    onClick={() => setInspectingFixtureLineups(null)}
                    className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Side-by-Side Lineup Comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 overflow-y-auto pr-1">
                
                {/* ---------------- HOME TEAM COLUMN ---------------- */}
                <div className="p-4 rounded-2xl bg-[#090B10] border border-[#202536] space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <div className="flex items-center gap-2 min-w-0">
                      {homeTeamObj.logo && (
                        <img src={homeTeamObj.logo} alt="" className="w-5 h-5 rounded-full object-contain shrink-0" />
                      )}
                      <span className="font-bold text-white text-sm truncate">{homeName}</span>
                      {homeCode && (
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">({homeCode})</span>
                      )}
                    </div>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      inspectingFixtureLineups.homeLineup?.isLocked
                        ? 'bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30'
                        : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                    }`}>
                      {inspectingFixtureLineups.homeLineup?.isLocked ? '✅ Lineup Locked' : '⏳ Pending Submission'}
                    </span>
                  </div>

                  {lineupModalViewMode === 'pitch' ? (
                    <div className="space-y-3">
                      {/* 2D Grass Tactical Pitch */}
                      <div className="football-pitch w-full h-[430px] relative rounded-2xl overflow-hidden select-none border-2 border-white/20 shadow-2xl">
                        {/* Grass Striping */}
                        <div className="absolute inset-0 pitch-stripes pointer-events-none opacity-40"></div>
                        
                        {/* Boundaries & lines */}
                        <div className="absolute inset-2 border border-white/40 rounded-sm pointer-events-none"></div>
                        <div className="absolute top-1/2 left-2 right-2 h-0 border-t border-white/40 -translate-y-1/2 pointer-events-none"></div>
                        <div className="absolute top-1/2 left-1/2 w-24 h-24 border border-white/40 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
                        <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-white/80 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>

                        {/* Top & Bottom Penalty Boxes */}
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-48 h-20 border-b border-l border-r border-white/40 pointer-events-none"></div>
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-24 h-8 border-b border-l border-r border-white/40 pointer-events-none"></div>
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-48 h-20 border-t border-l border-r border-white/40 pointer-events-none"></div>
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-8 border-t border-l border-r border-white/40 pointer-events-none"></div>

                        {/* Formation Badge */}
                        <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm border border-white/20 text-[10px] font-mono font-bold text-[#00E676] z-10 pointer-events-none">
                          {homeFormation}
                        </div>

                        {homeStarting.length === 0 ? (
                          <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center space-y-2 z-20">
                            <Clock className="w-10 h-10 text-amber-400/80 animate-pulse" />
                            <h5 className="font-extrabold text-sm text-white">Lineup Pending Submission</h5>
                            <p className="text-xs text-slate-300 max-w-xs">
                              {homeName} has not locked in their Starting XI yet (0/11 submitted).
                            </p>
                          </div>
                        ) : (
                          homeStarting.map((slot, idx) => {
                            const { jerseyNumber, name, position, isCaptain, goals, raw } = resolveLineupPlayer(slot, homeTeamObj, inspectorEvents);
                            const coords = getSlotCoordinates(slot, idx, homeFormation);
                            const isGK = position === 'GK';

                            return (
                              <div
                                key={idx}
                                onClick={() => {
                                  setSelectedPlayerForDetails({
                                    ...raw,
                                    firstName: raw.firstName || name.split(' ')[0],
                                    lastName: raw.lastName || name.split(' ').slice(1).join(' ') || `#${jerseyNumber}`,
                                    jerseyNumber,
                                    position,
                                    team: homeTeamObj
                                  });
                                }}
                                className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer flex flex-col items-center group transition-transform duration-200 hover:scale-110 z-10"
                                style={{
                                  left: `${coords.x}%`,
                                  top: `${coords.y}%`
                                }}
                                title={`Click to view #${jerseyNumber} ${name} (${position}) profile`}
                              >
                                {/* Goal Balls Floating on Player Head */}
                                {goals > 0 && (
                                  <div 
                                    className="absolute -top-5 left-1/2 -translate-x-1/2 flex items-center justify-center gap-0.5 z-30 pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] animate-bounce"
                                    title={`Scored ${goals} ${goals > 1 ? 'goals' : 'goal'}!`}
                                  >
                                    {Array.from({ length: goals }).map((_, gIdx) => (
                                      <span key={gIdx} className="text-sm select-none filter drop-shadow">
                                        ⚽
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {/* Position Badge Above Circle */}
                                <span className="mb-0.5 px-1.5 py-0.2 rounded text-[9px] font-mono font-black uppercase tracking-wider bg-black/95 border border-white/25 text-[#00E676] shadow-md group-hover:border-[#00E676] transition-colors leading-tight">
                                  {position}
                                </span>

                                {/* Jersey circle */}
                                <div
                                  className="w-9 h-9 rounded-full border-2 border-white flex items-center justify-center font-black text-xs shadow-xl relative group-hover:ring-4 group-hover:ring-[#00E676]/60 transition-all"
                                  style={{
                                    backgroundColor: isGK ? '#FFB800' : (homeTeamObj.homeKitColor || '#00E676'),
                                    color: isGK ? '#000000' : '#07120B'
                                  }}
                                >
                                  {jerseyNumber}
                                  {isCaptain && (
                                    <span className="absolute -top-1.5 -right-1.5 bg-[#FFB800] text-black text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border border-black shadow">
                                      C
                                    </span>
                                  )}
                                </div>

                                {/* Name badge */}
                                <div className="mt-1 px-1.5 py-0.5 rounded bg-black/85 backdrop-blur-sm border border-white/20 text-[10px] font-semibold text-white tracking-tight whitespace-nowrap shadow max-w-[85px] truncate text-center group-hover:border-[#00E676]/60 transition-colors flex items-center justify-center gap-1">
                                  <span className="truncate">{name.split(' ').slice(-1)[0] || name}</span>
                                  {goals > 0 && (
                                    <span className="text-[10px] text-[#00E676] font-mono font-black shrink-0">
                                      ⚽{goals > 1 ? `x${goals}` : ''}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Substitutes Shelf */}
                      <div className="bg-[#121522] rounded-2xl p-3 border border-white/5 space-y-2">
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#00E676]" />
                            <span>Substitutes / Bench ({homeBench.length})</span>
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">Tap to inspect</span>
                        </div>
                        {homeBench.length === 0 ? (
                          <div className="p-2.5 rounded-xl bg-white/5 text-center text-xs text-slate-500">
                            No substitutes listed.
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {homeBench.map((slot, idx) => {
                              const { jerseyNumber, name, position, goals, raw } = resolveLineupPlayer(slot, homeTeamObj, inspectorEvents);
                              return (
                                <div
                                  key={idx}
                                  onClick={() => {
                                    setSelectedPlayerForDetails({
                                      ...raw,
                                      firstName: raw.firstName || name.split(' ')[0],
                                      lastName: raw.lastName || name.split(' ').slice(1).join(' ') || `#${jerseyNumber}`,
                                      jerseyNumber,
                                      position,
                                      team: homeTeamObj
                                    });
                                  }}
                                  className="px-2.5 py-1 rounded-xl bg-[#090B10] hover:bg-[#1A1F30] border border-white/10 hover:border-[#00E676]/40 flex items-center gap-1.5 text-xs text-slate-300 hover:text-white cursor-pointer transition-all group"
                                  title={`Inspect #${jerseyNumber} ${name} (${position})`}
                                >
                                  <span className="font-mono font-bold text-[#00E676] text-[10px]">#{jerseyNumber}</span>
                                  <span className="font-medium text-slate-200 truncate max-w-[105px]">{name.split(' ').slice(-1)[0] || name}</span>
                                  {goals > 0 && (
                                    <span className="text-xs shrink-0" title={`Scored ${goals} goal(s)`}>
                                      {'⚽'.repeat(goals)}
                                    </span>
                                  )}
                                  <span className="text-[9px] font-mono font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-1 rounded uppercase">{position || 'SUB'}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* List View */
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Starting XI ({homeStarting.length}/11)
                      </div>
                      {homeStarting.length === 0 ? (
                        <div className="p-4 rounded-xl bg-white/5 text-center text-xs text-slate-500">
                          No Starting XI submitted yet.
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {homeStarting.map((slot, idx) => {
                            const { jerseyNumber, name, position, isCaptain, goals, raw } = resolveLineupPlayer(slot, homeTeamObj, inspectorEvents);
                            return (
                              <div
                                key={idx}
                                onClick={() => {
                                  setSelectedPlayerForDetails({
                                    ...raw,
                                    firstName: raw.firstName || name.split(' ')[0],
                                    lastName: raw.lastName || name.split(' ').slice(1).join(' ') || `#${jerseyNumber}`,
                                    jerseyNumber,
                                    position,
                                    team: homeTeamObj
                                  });
                                }}
                                className="p-2 rounded-xl bg-[#121522] hover:bg-[#1A1F30] border border-white/5 hover:border-[#00E676]/40 flex items-center justify-between text-xs cursor-pointer transition-all group"
                                title="Click to view full player details & stats"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-6 text-center font-mono font-black text-[#00E676] shrink-0">#{jerseyNumber}</span>
                                  <span className="font-semibold text-white group-hover:text-[#00E676] transition-colors truncate">
                                    {name}
                                  </span>
                                  {goals > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-[#00E676]/15 border border-[#00E676]/30 text-xs font-mono font-bold text-[#00E676] flex items-center gap-0.5 shrink-0" title={`Scored ${goals} goal(s)`}>
                                      {'⚽'.repeat(goals)}
                                    </span>
                                  )}
                                  {isCaptain && (
                                    <span className="text-[9px] font-black bg-[#FFB800] text-black px-1.5 py-0.2 rounded font-mono shadow shrink-0">
                                      C
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30 uppercase">
                                    {position}
                                  </span>
                                  <Eye className="w-3 h-3 text-slate-500 group-hover:text-[#00E676] transition-colors" />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Bench */}
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pt-2">
                        Substitutes / Bench ({homeBench.length})
                      </div>
                      {homeBench.length === 0 ? (
                        <div className="p-3 rounded-xl bg-white/5 text-center text-xs text-slate-500">
                          No substitutes listed.
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {homeBench.map((slot, idx) => {
                            const { jerseyNumber, name, position, goals, raw } = resolveLineupPlayer(slot, homeTeamObj, inspectorEvents);
                            return (
                              <div
                                key={idx}
                                onClick={() => {
                                  setSelectedPlayerForDetails({
                                    ...raw,
                                    firstName: raw.firstName || name.split(' ')[0],
                                    lastName: raw.lastName || name.split(' ').slice(1).join(' ') || `#${jerseyNumber}`,
                                    jerseyNumber,
                                    position,
                                    team: homeTeamObj
                                  });
                                }}
                                className="p-2 rounded-xl bg-[#121522] hover:bg-[#1A1F30] border border-white/5 hover:border-[#00E676]/40 flex items-center justify-between text-xs text-slate-300 cursor-pointer transition-all group"
                                title="Click to view full player details & stats"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-6 text-center font-mono font-bold text-slate-400 shrink-0">#{jerseyNumber}</span>
                                  <span className="group-hover:text-white transition-colors truncate">{name}</span>
                                  {goals > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-[#00E676]/15 border border-[#00E676]/30 text-xs font-mono font-bold text-[#00E676] flex items-center gap-0.5 shrink-0" title={`Scored ${goals} goal(s)`}>
                                      {'⚽'.repeat(goals)}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 uppercase">
                                    {position || 'SUB'}
                                  </span>
                                  <Eye className="w-3 h-3 text-slate-500 group-hover:text-[#00E676] transition-colors" />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* ---------------- AWAY TEAM COLUMN ---------------- */}
                <div className="p-4 rounded-2xl bg-[#090B10] border border-[#202536] space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <div className="flex items-center gap-2 min-w-0">
                      {awayTeamObj.logo && (
                        <img src={awayTeamObj.logo} alt="" className="w-5 h-5 rounded-full object-contain shrink-0" />
                      )}
                      <span className="font-bold text-white text-sm truncate">{awayName}</span>
                      {awayCode && (
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">({awayCode})</span>
                      )}
                    </div>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      inspectingFixtureLineups.awayLineup?.isLocked
                        ? 'bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30'
                        : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                    }`}>
                      {inspectingFixtureLineups.awayLineup?.isLocked ? '✅ Lineup Locked' : '⏳ Pending Submission'}
                    </span>
                  </div>

                  {lineupModalViewMode === 'pitch' ? (
                    <div className="space-y-3">
                      {/* 2D Grass Tactical Pitch */}
                      <div className="football-pitch w-full h-[430px] relative rounded-2xl overflow-hidden select-none border-2 border-white/20 shadow-2xl">
                        {/* Grass Striping */}
                        <div className="absolute inset-0 pitch-stripes pointer-events-none opacity-40"></div>
                        
                        {/* Boundaries & lines */}
                        <div className="absolute inset-2 border border-white/40 rounded-sm pointer-events-none"></div>
                        <div className="absolute top-1/2 left-2 right-2 h-0 border-t border-white/40 -translate-y-1/2 pointer-events-none"></div>
                        <div className="absolute top-1/2 left-1/2 w-24 h-24 border border-white/40 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
                        <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-white/80 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>

                        {/* Top & Bottom Penalty Boxes */}
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-48 h-20 border-b border-l border-r border-white/40 pointer-events-none"></div>
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-24 h-8 border-b border-l border-r border-white/40 pointer-events-none"></div>
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-48 h-20 border-t border-l border-r border-white/40 pointer-events-none"></div>
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-8 border-t border-l border-r border-white/40 pointer-events-none"></div>

                        {/* Formation Badge */}
                        <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm border border-white/20 text-[10px] font-mono font-bold text-[#00E676] z-10 pointer-events-none">
                          {awayFormation}
                        </div>

                        {awayStarting.length === 0 ? (
                          <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center space-y-2 z-20">
                            <Clock className="w-10 h-10 text-amber-400/80 animate-pulse" />
                            <h5 className="font-extrabold text-sm text-white">Lineup Pending Submission</h5>
                            <p className="text-xs text-slate-300 max-w-xs">
                              {awayName} has not locked in their Starting XI yet (0/11 submitted).
                            </p>
                          </div>
                        ) : (
                          awayStarting.map((slot, idx) => {
                            const { jerseyNumber, name, position, isCaptain, goals, raw } = resolveLineupPlayer(slot, awayTeamObj, inspectorEvents);
                            const coords = getSlotCoordinates(slot, idx, awayFormation);
                            const isGK = position === 'GK';

                            return (
                              <div
                                key={idx}
                                onClick={() => {
                                  setSelectedPlayerForDetails({
                                    ...raw,
                                    firstName: raw.firstName || name.split(' ')[0],
                                    lastName: raw.lastName || name.split(' ').slice(1).join(' ') || `#${jerseyNumber}`,
                                    jerseyNumber,
                                    position,
                                    team: awayTeamObj
                                  });
                                }}
                                className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer flex flex-col items-center group transition-transform duration-200 hover:scale-110 z-10"
                                style={{
                                  left: `${coords.x}%`,
                                  top: `${coords.y}%`
                                }}
                                title={`Click to view #${jerseyNumber} ${name} (${position}) profile`}
                              >
                                {/* Goal Balls Floating on Player Head */}
                                {goals > 0 && (
                                  <div 
                                    className="absolute -top-5 left-1/2 -translate-x-1/2 flex items-center justify-center gap-0.5 z-30 pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] animate-bounce"
                                    title={`Scored ${goals} ${goals > 1 ? 'goals' : 'goal'}!`}
                                  >
                                    {Array.from({ length: goals }).map((_, gIdx) => (
                                      <span key={gIdx} className="text-sm select-none filter drop-shadow">
                                        ⚽
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {/* Position Badge Above Circle */}
                                <span className="mb-0.5 px-1.5 py-0.2 rounded text-[9px] font-mono font-black uppercase tracking-wider bg-black/95 border border-white/25 text-[#00E676] shadow-md group-hover:border-[#00E676] transition-colors leading-tight">
                                  {position}
                                </span>

                                {/* Jersey circle */}
                                <div
                                  className="w-9 h-9 rounded-full border-2 border-white flex items-center justify-center font-black text-xs shadow-xl relative group-hover:ring-4 group-hover:ring-[#00E676]/60 transition-all"
                                  style={{
                                    backgroundColor: isGK ? '#FFB800' : (awayTeamObj.homeKitColor || awayTeamObj.awayKitColor || '#3B82F6'),
                                    color: isGK ? '#000000' : '#FFFFFF'
                                  }}
                                >
                                  {jerseyNumber}
                                  {isCaptain && (
                                    <span className="absolute -top-1.5 -right-1.5 bg-[#FFB800] text-black text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border border-black shadow">
                                      C
                                    </span>
                                  )}
                                </div>

                                {/* Name badge */}
                                <div className="mt-1 px-1.5 py-0.5 rounded bg-black/85 backdrop-blur-sm border border-white/20 text-[10px] font-semibold text-white tracking-tight whitespace-nowrap shadow max-w-[85px] truncate text-center group-hover:border-[#00E676]/60 transition-colors flex items-center justify-center gap-1">
                                  <span className="truncate">{name.split(' ').slice(-1)[0] || name}</span>
                                  {goals > 0 && (
                                    <span className="text-[10px] text-[#00E676] font-mono font-black shrink-0">
                                      ⚽{goals > 1 ? `x${goals}` : ''}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Substitutes Shelf */}
                      <div className="bg-[#121522] rounded-2xl p-3 border border-white/5 space-y-2">
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#00E676]" />
                            <span>Substitutes / Bench ({awayBench.length})</span>
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">Tap to inspect</span>
                        </div>
                        {awayBench.length === 0 ? (
                          <div className="p-2.5 rounded-xl bg-white/5 text-center text-xs text-slate-500">
                            No substitutes listed.
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {awayBench.map((slot, idx) => {
                              const { jerseyNumber, name, position, goals, raw } = resolveLineupPlayer(slot, awayTeamObj, inspectorEvents);
                              return (
                                <div
                                  key={idx}
                                  onClick={() => {
                                    setSelectedPlayerForDetails({
                                      ...raw,
                                      firstName: raw.firstName || name.split(' ')[0],
                                      lastName: raw.lastName || name.split(' ').slice(1).join(' ') || `#${jerseyNumber}`,
                                      jerseyNumber,
                                      position,
                                      team: awayTeamObj
                                    });
                                  }}
                                  className="px-2.5 py-1 rounded-xl bg-[#090B10] hover:bg-[#1A1F30] border border-white/10 hover:border-[#00E676]/40 flex items-center gap-1.5 text-xs text-slate-300 hover:text-white cursor-pointer transition-all group"
                                  title={`Inspect #${jerseyNumber} ${name} (${position})`}
                                >
                                  <span className="font-mono font-bold text-[#00E676] text-[10px]">#{jerseyNumber}</span>
                                  <span className="font-medium text-slate-200 truncate max-w-[105px]">{name.split(' ').slice(-1)[0] || name}</span>
                                  {goals > 0 && (
                                    <span className="text-xs shrink-0" title={`Scored ${goals} goal(s)`}>
                                      {'⚽'.repeat(goals)}
                                    </span>
                                  )}
                                  <span className="text-[9px] font-mono font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-1 rounded uppercase">{position || 'SUB'}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* List View */
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Starting XI ({awayStarting.length}/11)
                      </div>
                      {awayStarting.length === 0 ? (
                        <div className="p-4 rounded-xl bg-white/5 text-center text-xs text-slate-500">
                          No Starting XI submitted yet.
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {awayStarting.map((slot, idx) => {
                            const { jerseyNumber, name, position, isCaptain, goals, raw } = resolveLineupPlayer(slot, awayTeamObj, inspectorEvents);
                            return (
                              <div
                                key={idx}
                                onClick={() => {
                                  setSelectedPlayerForDetails({
                                    ...raw,
                                    firstName: raw.firstName || name.split(' ')[0],
                                    lastName: raw.lastName || name.split(' ').slice(1).join(' ') || `#${jerseyNumber}`,
                                    jerseyNumber,
                                    position,
                                    team: awayTeamObj
                                  });
                                }}
                                className="p-2 rounded-xl bg-[#121522] hover:bg-[#1A1F30] border border-white/5 hover:border-[#00E676]/40 flex items-center justify-between text-xs cursor-pointer transition-all group"
                                title="Click to view full player details & stats"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-6 text-center font-mono font-black text-[#00E676] shrink-0">#{jerseyNumber}</span>
                                  <span className="font-semibold text-white group-hover:text-[#00E676] transition-colors truncate">
                                    {name}
                                  </span>
                                  {goals > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-[#00E676]/15 border border-[#00E676]/30 text-xs font-mono font-bold text-[#00E676] flex items-center gap-0.5 shrink-0" title={`Scored ${goals} goal(s)`}>
                                      {'⚽'.repeat(goals)}
                                    </span>
                                  )}
                                  {isCaptain && (
                                    <span className="text-[9px] font-black bg-[#FFB800] text-black px-1.5 py-0.2 rounded font-mono shadow shrink-0">
                                      C
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30 uppercase">
                                    {position}
                                  </span>
                                  <Eye className="w-3 h-3 text-slate-500 group-hover:text-[#00E676] transition-colors" />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Bench */}
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pt-2">
                        Substitutes / Bench ({awayBench.length})
                      </div>
                      {awayBench.length === 0 ? (
                        <div className="p-3 rounded-xl bg-white/5 text-center text-xs text-slate-500">
                          No substitutes listed.
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {awayBench.map((slot, idx) => {
                            const { jerseyNumber, name, position, goals, raw } = resolveLineupPlayer(slot, awayTeamObj, inspectorEvents);
                            return (
                              <div
                                key={idx}
                                onClick={() => {
                                  setSelectedPlayerForDetails({
                                    ...raw,
                                    firstName: raw.firstName || name.split(' ')[0],
                                    lastName: raw.lastName || name.split(' ').slice(1).join(' ') || `#${jerseyNumber}`,
                                    jerseyNumber,
                                    position,
                                    team: awayTeamObj
                                  });
                                }}
                                className="p-2 rounded-xl bg-[#121522] hover:bg-[#1A1F30] border border-white/5 hover:border-[#00E676]/40 flex items-center justify-between text-xs text-slate-300 cursor-pointer transition-all group"
                                title="Click to view full player details & stats"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-6 text-center font-mono font-bold text-slate-400 shrink-0">#{jerseyNumber}</span>
                                  <span className="group-hover:text-white transition-colors truncate">{name}</span>
                                  {goals > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-[#00E676]/15 border border-[#00E676]/30 text-xs font-mono font-bold text-[#00E676] flex items-center gap-0.5 shrink-0" title={`Scored ${goals} goal(s)`}>
                                      {'⚽'.repeat(goals)}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 uppercase">
                                    {position || 'SUB'}
                                  </span>
                                  <Eye className="w-3 h-3 text-slate-500 group-hover:text-[#00E676] transition-colors" />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

              </div>

              {/* Modal Footer */}
              <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2">
                <div className="text-[11px] font-mono text-slate-500">
                  Skouted Youth League • Official Matchday Starting XI & Bench Verification Record
                </div>
                <button
                  onClick={() => setInspectingFixtureLineups(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs cursor-pointer no-export"
                >
                  Close Inspector
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* MODAL 4: PRINTABLE OFFICIAL TEAM MATCH SHEET */}
      {/* ========================================================= */}
      {printableSheetTeam && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
          
          {/* Action Bar Floating (Hidden during print) */}
          <div className="fixed top-4 right-4 z-50 flex items-center gap-2 no-print bg-[#121522] p-2 rounded-2xl border border-white/15 shadow-2xl">
            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-[#00E676] hover:bg-[#00c968] text-black font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#00E676]/20 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Match Sheet (A4)</span>
            </button>
            <button
              onClick={() => setPrintableSheetTeam(null)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="Close Preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Printable Match Sheet Card */}
          <div
            id="printable-match-sheet"
            className="w-full max-w-4xl bg-white text-slate-900 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-6 my-auto max-h-[95vh] overflow-y-auto font-sans"
          >
            {/* Sheet Header */}
            <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-600">
                  OFFICIAL LEAGUE ACCREDITATION ROSTER
                </div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900 uppercase">
                  SKOUTED YOUTH LEAGUE 2026
                </h1>
                <div className="text-xs font-semibold text-slate-600 mt-0.5">
                  Official Matchday Squad Sheet & Pitch-side Verification Record
                </div>
              </div>
              <div className="text-right text-xs font-mono text-slate-600">
                <div>Printed: {new Date().toLocaleDateString()}</div>
                <div>Status: <span className="font-bold text-slate-900 uppercase">VERIFIED</span></div>
              </div>
            </div>

            {/* Club Details Box */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-500">Club Name</div>
                <div className="font-extrabold text-sm text-slate-900">{printableSheetTeam.name}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-500">Short Code</div>
                <div className="font-mono font-bold text-sm text-slate-900">
                  {printableSheetTeam.shortCode}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-500">Team Manager</div>
                <div className="font-bold text-slate-900">{printableSheetTeam.managerName || 'Verified Manager'}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-500">Manager Contact</div>
                <div className="font-mono text-slate-700">{printableSheetTeam.managerPhone || printableSheetTeam.managerEmail}</div>
              </div>
            </div>

            {/* Squad Table */}
            <div className="border border-slate-300 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-800 uppercase font-mono font-black text-[11px]">
                    <th className="py-2.5 px-3 w-12 text-center border-r border-slate-200">#</th>
                    <th className="py-2.5 px-3 border-r border-slate-200">Player Full Name</th>
                    <th className="py-2.5 px-2 w-14 text-center border-r border-slate-200">Pos</th>
                    <th className="py-2.5 px-2 w-24 text-center border-r border-slate-200">Role</th>
                    <th className="py-2.5 px-2 w-24 text-center border-r border-slate-200">Eligibility</th>
                    <th className="py-2.5 px-3 w-28 text-center border-r border-slate-200">Check-in (Init.)</th>
                    <th className="py-2.5 px-3 w-36 text-center">Referee Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-sans">
                  {(selectedTeamRoster.length > 0 ? selectedTeamRoster : []).map((player, idx) => {
                    const isEligible = player.status === 'Eligible' && player.isEligible !== false;
                    return (
                      <tr key={player._id || idx} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 text-center font-mono font-black border-r border-slate-200">
                          #{player.jerseyNumber}
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-900 border-r border-slate-200">
                          {player.firstName} {player.lastName}
                        </td>
                        <td className="py-2 px-2 text-center font-mono font-semibold border-r border-slate-200">
                          {player.position}
                        </td>
                        <td className="py-2 px-2 text-center font-mono text-[10px] border-r border-slate-200">
                          {player.role || 'Squad Player'}
                        </td>
                        <td className="py-2 px-2 text-center border-r border-slate-200">
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                            isEligible ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800 font-black'
                          }`}>
                            {isEligible ? 'ELIGIBLE' : 'SUSPENDED'}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200">
                          <div className="w-16 h-5 border-b border-dashed border-slate-400 mx-auto"></div>
                        </td>
                        <td className="py-2 px-3">
                          <div className="w-24 h-5 border-b border-dashed border-slate-400 mx-auto"></div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Official Sign-off Grid */}
            <div className="pt-4 border-t-2 border-slate-900 grid grid-cols-3 gap-6 text-xs text-slate-700">
              <div className="space-y-4">
                <div className="font-bold uppercase text-[10px] text-slate-500">Team Manager Signature</div>
                <div className="h-10 border-b border-slate-400"></div>
                <div className="text-[10px] text-slate-500 font-mono">Date: ____________________</div>
              </div>

              <div className="space-y-4">
                <div className="font-bold uppercase text-[10px] text-slate-500">Lead Match Referee Signature</div>
                <div className="h-10 border-b border-slate-400"></div>
                <div className="text-[10px] text-slate-500 font-mono">Date: ____________________</div>
              </div>

              <div className="space-y-4">
                <div className="font-bold uppercase text-[10px] text-slate-500">Match Commissioner Signature</div>
                <div className="h-10 border-b border-slate-400"></div>
                <div className="text-[10px] text-slate-500 font-mono">Date: ____________________</div>
              </div>
            </div>

            <div className="text-center text-[10px] text-slate-400 pt-2 font-mono">
              Skouted Youth League • Official Matchday Form • All rights reserved • Verification ID: {printableSheetTeam._id}
            </div>

          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 6: AUTOMATED TOURNAMENT FIXTURE GENERATOR MODAL */}
      {/* ========================================================= */}
      {showAutoScheduleModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto no-print">
          <div className="bg-[#10131C] border-t sm:border border-[#2B354F] w-full max-w-3xl rounded-t-3xl sm:rounded-3xl p-4 sm:p-7 shadow-2xl space-y-5 sm:space-y-6 my-0 sm:my-auto max-h-[92dvh] flex flex-col text-slate-100 safe-bottom">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676] shadow-lg shadow-[#00E676]/10">
                  <Wand2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-black text-lg text-white tracking-tight">
                      Automated Tournament Scheduler
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30 font-bold uppercase">
                      Algorithmic Engine
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Berger circle method • Balanced home/away rotation • Pitch & time slot distribution
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowAutoScheduleModal(false)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Error & Success Feedback Banners */}
            {autoScheduleErrMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2.5 shrink-0 shadow-lg shadow-rose-500/10">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{autoScheduleErrMsg}</span>
              </div>
            )}

            {autoScheduleSuccessMsg && (
              <div className="p-3.5 rounded-2xl bg-[#00E676]/15 border border-[#00E676]/40 text-[#00E676] text-xs flex items-center gap-2.5 shrink-0 shadow-lg shadow-[#00E676]/10">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="font-bold">{autoScheduleSuccessMsg}</span>
              </div>
            )}

            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto space-y-6 pr-1">
              
              {/* 1. Tournament Competition Mode */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#00E676]" />
                  <span>1. Select Tournament Competition Format</span>
                </label>

                <div className="grid grid-cols-1 gap-3">
                  {[
                    {
                      id: 'LEAGUE_22',
                      title: '12-Club Youth League Championship',
                      sub: '22 Matchdays (Round-Robin Home & Away)',
                      desc: 'Official 12-team youth league championship structure. Clubs face every opponent home & away across 22 sequential matchdays using the Berger rotation engine.',
                      badge: 'Official Competition Format'
                    }
                  ].map(mode => {
                    const isSelected = autoScheduleMode === mode.id || true;
                    return (
                      <div
                        key={mode.id}
                        onClick={() => setAutoScheduleMode(mode.id)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'bg-[#00E676]/10 border-[#00E676] shadow-lg shadow-[#00E676]/10 ring-1 ring-[#00E676]'
                            : 'bg-[#090B10] border-[#222738] hover:border-[#323B50]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-sm text-white">{mode.title}</span>
                            <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-extrabold ${
                              isSelected ? 'bg-[#00E676] text-black' : 'bg-white/10 text-slate-400'
                            }`}>
                              {mode.badge}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-[#00E676]">{mode.sub}</div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">{mode.desc}</p>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-bold">
                          <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                            isSelected ? 'border-[#00E676] bg-[#00E676]' : 'border-slate-600'
                          }`}>
                            {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
                          </div>
                          <span className={isSelected ? 'text-[#00E676]' : 'text-slate-500'}>
                            {isSelected ? 'Official Active Format' : 'Select'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Match Legs Configuration (Home & Away Engine) */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#00E676]" />
                  <span>2. Match Leg Engine Configuration</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: '2_LEGS',
                      title: '2 Legs (Home & Away)',
                      badge: 'Default • Official',
                      desc: 'Each club faces every opponent twice: Leg 1 (Home) and Leg 2 (Away with inverted home/away). Fixtures are scheduled so clubs never face the same opponent on consecutive matchdays.',
                      matchesPerClub: '22 Matches / Club (for 12 clubs)'
                    },
                    {
                      id: '1_LEG',
                      title: 'Single Leg (Neutral)',
                      badge: 'Single Meeting',
                      desc: 'Each club plays each opponent once in a single round-robin matchup at neutral or designated venues.',
                      matchesPerClub: '11 Matches / Club (for 12 clubs)'
                    }
                  ].map(legOption => {
                    const isSelected = autoScheduleLegs === legOption.id;
                    return (
                      <div
                        key={legOption.id}
                        onClick={() => setAutoScheduleLegs(legOption.id)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'bg-[#00E676]/10 border-[#00E676] shadow-lg shadow-[#00E676]/10 ring-1 ring-[#00E676]'
                            : 'bg-[#090B10] border-[#222738] hover:border-[#323B50]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-sm text-white">{legOption.title}</span>
                            <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-extrabold ${
                              isSelected ? 'bg-[#00E676] text-black' : 'bg-white/10 text-slate-400'
                            }`}>
                              {legOption.badge}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-[#00E676]">{legOption.matchesPerClub}</div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">{legOption.desc}</p>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-bold">
                          <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                            isSelected ? 'border-[#00E676] bg-[#00E676]' : 'border-slate-600'
                          }`}>
                            {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
                          </div>
                          <span className={isSelected ? 'text-[#00E676]' : 'text-slate-500'}>
                            {isSelected ? 'Active Mode' : 'Select'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. Schedule Timing & Matchday Progression */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-[#00E676]" />
                  <span>3. Matchday Calendar, Intervals & Weekend Distribution</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#090B10] border border-[#202536] p-4 rounded-2xl">
                  {/* Start Date */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Tournament Start Date
                    </label>
                    <input
                      type="date"
                      value={autoScheduleStartDate}
                      onChange={(e) => setAutoScheduleStartDate(e.target.value)}
                      className="w-full bg-[#121622] border border-[#2B3145] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">
                      {(() => {
                        try {
                          const d = new Date(`${autoScheduleStartDate}T12:00:00`);
                          const dayName = d.toLocaleDateString('en-US', { weekday: 'long' });
                          return `Week 1 kicks off on ${dayName}`;
                        } catch (e) {
                          return 'Matchday 1 will kick off on this date';
                        }
                      })()}
                    </span>
                  </div>

                  {/* Days Between Rounds */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Interval Between Matchdays (Days)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={autoScheduleDaysBetween}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value));
                        setAutoScheduleDaysBetween(val);
                        if (val === 7) setAutoScheduleWeekendSplit(true);
                      }}
                      className="w-full bg-[#121622] border border-[#2B3145] rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-[#00E676]"
                    />
                    
                    {/* Quick Interval Preset Chips */}
                    <div className="flex items-center gap-1.5 pt-1">
                      {[
                        { label: '3d (Fast)', val: 3, weekend: false },
                        { label: '7d (Weekly Weekend)', val: 7, weekend: true },
                        { label: '14d (Bi-weekly)', val: 14, weekend: true }
                      ].map(chip => (
                        <button
                          key={chip.val}
                          type="button"
                          onClick={() => {
                            setAutoScheduleDaysBetween(chip.val);
                            if (chip.weekend) setAutoScheduleWeekendSplit(true);
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors ${
                            autoScheduleDaysBetween === chip.val
                              ? 'bg-[#00E676] text-black font-extrabold'
                              : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
                          }`}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Weekend Matchday Split Configuration (Saturday & Sunday) */}
                <div className="bg-[#090B10] border border-[#202536] p-4 rounded-2xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <span>Weekend Distribution (Saturdays & Sundays)</span>
                        <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-bold ${
                          autoScheduleWeekendSplit ? 'bg-[#00E676]/20 text-[#00E676] border border-[#00E676]/30' : 'bg-white/10 text-slate-400'
                        }`}>
                          {autoScheduleWeekendSplit ? 'Weekend Split Active' : 'Single Day Mode'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Distribute each matchday's games across Saturday and Sunday with customized kickoff times.
                      </p>
                    </div>

                    <div className="flex items-center gap-1 bg-[#121622] p-1 rounded-xl border border-[#2B3145] shrink-0">
                      <button
                        type="button"
                        onClick={() => setAutoScheduleWeekendSplit(true)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                          autoScheduleWeekendSplit ? 'bg-[#00E676] text-black shadow-md' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Weekend Split
                      </button>
                      <button
                        type="button"
                        onClick={() => setAutoScheduleWeekendSplit(false)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                          !autoScheduleWeekendSplit ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Single Day
                      </button>
                    </div>
                  </div>

                  {autoScheduleWeekendSplit && (() => {
                    const matchesPerRound = Math.max(1, Math.floor((teams.length || 12) / 2));
                    return (
                      <div className="pt-2 space-y-4 border-t border-white/5">
                        {/* Number of matches per day */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between flex-wrap gap-1">
                            <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                              Matches Count Per Matchday ({matchesPerRound} Total Matches)
                            </label>
                            <span className="text-[10px] font-mono text-slate-400">
                              Saturday: <strong className="text-emerald-400">{autoScheduleSatMatches}</strong> • Sunday: <strong className="text-cyan-400">{autoScheduleSunMatches}</strong>
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-[#121622] border border-[#2B3145] p-3 rounded-xl space-y-1.5">
                              <label className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
                                <span>📅 Saturday Matches</span>
                              </label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min="0"
                                  max={matchesPerRound}
                                  value={autoScheduleSatMatches}
                                  onChange={(e) => {
                                    const val = Math.max(0, Math.min(matchesPerRound, Number(e.target.value)));
                                    setAutoScheduleSatMatches(val);
                                    setAutoScheduleSunMatches(matchesPerRound - val);
                                  }}
                                  className="w-full bg-[#090B10] border border-[#2B3145] rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-[#00E676]"
                                />
                                <span className="text-xs text-slate-400 shrink-0">games</span>
                              </div>
                            </div>

                            <div className="bg-[#121622] border border-[#2B3145] p-3 rounded-xl space-y-1.5">
                              <label className="text-[11px] font-bold text-cyan-400 flex items-center gap-1.5">
                                <span>📅 Sunday Matches</span>
                              </label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min="0"
                                  max={matchesPerRound}
                                  value={autoScheduleSunMatches}
                                  onChange={(e) => {
                                    const val = Math.max(0, Math.min(matchesPerRound, Number(e.target.value)));
                                    setAutoScheduleSunMatches(val);
                                    setAutoScheduleSatMatches(matchesPerRound - val);
                                  }}
                                  className="w-full bg-[#090B10] border border-[#2B3145] rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
                                />
                                <span className="text-xs text-slate-400 shrink-0">games</span>
                              </div>
                            </div>
                          </div>

                          {/* Quick Split Ratio Presets */}
                          <div className="flex items-center gap-1.5 flex-wrap pt-1">
                            <span className="text-[10px] text-slate-500 font-mono">Quick Split Presets:</span>
                            {[
                              { label: `Equal (${Math.ceil(matchesPerRound / 2)} Sat / ${matchesPerRound - Math.ceil(matchesPerRound / 2)} Sun)`, sat: Math.ceil(matchesPerRound / 2), sun: matchesPerRound - Math.ceil(matchesPerRound / 2) },
                              { label: `Sat Heavy (${Math.min(matchesPerRound, Math.ceil(matchesPerRound / 2) + 1)} Sat / ${Math.max(0, matchesPerRound - Math.ceil(matchesPerRound / 2) - 1)} Sun)`, sat: Math.min(matchesPerRound, Math.ceil(matchesPerRound / 2) + 1), sun: Math.max(0, matchesPerRound - Math.ceil(matchesPerRound / 2) - 1) },
                              { label: `Sun Heavy (${Math.max(0, Math.ceil(matchesPerRound / 2) - 1)} Sat / ${Math.min(matchesPerRound, matchesPerRound - Math.ceil(matchesPerRound / 2) + 1)} Sun)`, sat: Math.max(0, Math.ceil(matchesPerRound / 2) - 1), sun: Math.min(matchesPerRound, matchesPerRound - Math.ceil(matchesPerRound / 2) + 1) },
                              { label: `All Saturday (${matchesPerRound} Sat)`, sat: matchesPerRound, sun: 0 },
                              { label: `All Sunday (${matchesPerRound} Sun)`, sat: 0, sun: matchesPerRound }
                            ].map((preset, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setAutoScheduleSatMatches(preset.sat);
                                  setAutoScheduleSunMatches(preset.sun);
                                }}
                                className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors ${
                                  autoScheduleSatMatches === preset.sat && autoScheduleSunMatches === preset.sun
                                    ? 'bg-[#00E676] text-black font-extrabold'
                                    : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Kickoff Times for Saturday & Sunday */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/5">
                          {/* Saturday Kickoffs */}
                          <div className="space-y-2 bg-[#121622] border border-[#2B3145] p-3 rounded-xl">
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Saturday Kickoff Times</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => setAutoScheduleSatTimes(['10:00', '13:00', '15:30'])}
                                className="text-[9px] text-slate-500 hover:text-slate-300 font-mono"
                              >
                                Reset Default
                              </button>
                            </div>

                            <div className="flex flex-wrap gap-1.5 min-h-[30px]">
                              {autoScheduleSatTimes.map((ts, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#090B10] border border-emerald-500/30 text-xs font-mono text-emerald-300"
                                >
                                  {ts}
                                  {autoScheduleSatTimes.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => setAutoScheduleSatTimes(prev => prev.filter((_, i) => i !== idx))}
                                      className="text-slate-500 hover:text-rose-400 ml-1 cursor-pointer"
                                    >
                                      ×
                                    </button>
                                  )}
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center gap-1.5 pt-1">
                              <input
                                type="time"
                                value={newSatTimeSlotInput}
                                onChange={(e) => setNewSatTimeSlotInput(e.target.value)}
                                className="bg-[#090B10] border border-[#2B3145] rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-[#00E676] flex-1"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (newSatTimeSlotInput && !autoScheduleSatTimes.includes(newSatTimeSlotInput)) {
                                    setAutoScheduleSatTimes(prev => [...prev, newSatTimeSlotInput].sort());
                                  }
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 text-xs font-bold border border-emerald-500/30 shrink-0 cursor-pointer"
                              >
                                + Add Time
                              </button>
                            </div>
                          </div>

                          {/* Sunday Kickoffs */}
                          <div className="space-y-2 bg-[#121622] border border-[#2B3145] p-3 rounded-xl">
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-bold text-cyan-400 flex items-center gap-1.5 uppercase tracking-wider">
                                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                                <span>Sunday Kickoff Times</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => setAutoScheduleSunTimes(['13:00', '15:30', '18:00'])}
                                className="text-[9px] text-slate-500 hover:text-slate-300 font-mono"
                              >
                                Reset Default
                              </button>
                            </div>

                            <div className="flex flex-wrap gap-1.5 min-h-[30px]">
                              {autoScheduleSunTimes.map((ts, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#090B10] border border-cyan-500/30 text-xs font-mono text-cyan-300"
                                >
                                  {ts}
                                  {autoScheduleSunTimes.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => setAutoScheduleSunTimes(prev => prev.filter((_, i) => i !== idx))}
                                      className="text-slate-500 hover:text-rose-400 ml-1 cursor-pointer"
                                    >
                                      ×
                                    </button>
                                  )}
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center gap-1.5 pt-1">
                              <input
                                type="time"
                                value={newSunTimeSlotInput}
                                onChange={(e) => setNewSunTimeSlotInput(e.target.value)}
                                className="bg-[#090B10] border border-[#2B3145] rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-cyan-400 flex-1"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (newSunTimeSlotInput && !autoScheduleSunTimes.includes(newSunTimeSlotInput)) {
                                    setAutoScheduleSunTimes(prev => [...prev, newSunTimeSlotInput].sort());
                                  }
                                }}
                                className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 text-xs font-bold border border-cyan-500/30 shrink-0 cursor-pointer"
                              >
                                + Add Time
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* 4. Single Day Kickoff Time Slots (Fallback) & Stadium Venues */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Fallback Single Day Time Slots */}
                {!autoScheduleWeekendSplit ? (
                  <div className="space-y-2.5 bg-[#090B10] border border-[#202536] p-4 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#00E676]" />
                        <span>Daily Kickoff Time Slots</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setAutoScheduleTimeSlots(['10:00', '13:00', '15:30', '18:00'])}
                        className="text-[10px] text-slate-500 hover:text-slate-300 font-mono"
                      >
                        Reset Default
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {autoScheduleTimeSlots.map((ts, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#121622] border border-[#2B3145] text-xs font-mono text-slate-200"
                        >
                          {ts}
                          {autoScheduleTimeSlots.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setAutoScheduleTimeSlots(prev => prev.filter((_, i) => i !== idx))}
                              className="text-slate-500 hover:text-rose-400 ml-1"
                            >
                              ×
                            </button>
                          )}
                        </span>
                      ))}
                    </div>

                    {/* Add Custom Time Slot */}
                    <div className="flex items-center gap-1.5 pt-1">
                      <input
                        type="time"
                        id="newTimeSlotInput"
                        defaultValue="19:00"
                        className="bg-[#121622] border border-[#2B3145] rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-[#00E676]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById('newTimeSlotInput');
                          if (el && el.value && !autoScheduleTimeSlots.includes(el.value)) {
                            setAutoScheduleTimeSlots(prev => [...prev, el.value].sort());
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
                      >
                        + Add Time
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5 bg-[#090B10] border border-[#202536] p-4 rounded-2xl flex flex-col justify-between">
                    <div>
                      <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#00E676]" />
                        <span>Weekend Scheduling Guarantee</span>
                      </label>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        Matches are automatically sequenced so that Saturday matches kick off at their specified Saturday times, and Sunday matches kick off at Sunday times.
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 text-[11px] text-slate-300 font-mono space-y-1">
                      <div className="text-emerald-400 font-semibold">✓ Saturday: {autoScheduleSatMatches} matches ({autoScheduleSatTimes.join(', ')})</div>
                      <div className="text-cyan-400 font-semibold">✓ Sunday: {autoScheduleSunMatches} matches ({autoScheduleSunTimes.join(', ')})</div>
                    </div>
                  </div>
                )}

                {/* Venues */}
                <div className="space-y-2.5 bg-[#090B10] border border-[#202536] p-4 rounded-2xl">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-[#00E676]" />
                      <span>Venues / Pitches</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setAutoScheduleVenues(['Lekan Salami Stadium, Adamasingba, Ibadan', 'Legacy Arena Pitch 1'])}
                      className="text-[10px] text-slate-500 hover:text-slate-300 font-mono"
                    >
                      Reset Default
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {autoScheduleVenues.map((v, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#121622] border border-[#2B3145] text-[11px] font-mono text-slate-200"
                      >
                        {v}
                        {autoScheduleVenues.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setAutoScheduleVenues(prev => prev.filter((_, i) => i !== idx))}
                            className="text-slate-500 hover:text-rose-400 ml-1"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>

                  {/* Add Custom Venue */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <input
                      type="text"
                      id="newVenueInput"
                      placeholder="e.g. Lekan Salami Stadium"
                      className="bg-[#121622] border border-[#2B3145] rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#00E676] flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('newVenueInput');
                        if (el && el.value.trim() && !autoScheduleVenues.includes(el.value.trim())) {
                          setAutoScheduleVenues(prev => [...prev, el.value.trim()]);
                          el.value = '';
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold shrink-0"
                    >
                      + Add Venue
                    </button>
                  </div>
                </div>

              </div>

              {/* 5. Automated Execution Settings */}
              <div className="space-y-2.5 bg-[#090B10] border border-[#202536] p-4 rounded-2xl">
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Settings2 className="w-3.5 h-3.5 text-[#00E676]" />
                  <span>5. Automation & Notification Preferences</span>
                </label>

                <div className="space-y-2 text-xs">
                  {/* Clear Existing Checkbox */}
                  <label className="flex items-start gap-2.5 p-2 rounded-xl bg-[#121622] border border-[#232838] cursor-pointer hover:border-white/15 transition-colors">
                    <input
                      type="checkbox"
                      checked={autoScheduleClearExisting}
                      onChange={(e) => setAutoScheduleClearExisting(e.target.checked)}
                      className="mt-0.5 accent-[#00E676] w-4 h-4 rounded cursor-pointer"
                    />
                    <div>
                      <div className="font-bold text-white">Reset Existing Unplayed Fixtures</div>
                      <div className="text-[11px] text-slate-400">
                        Removes existing upcoming (unplayed) fixtures so the new schedule starts fresh with no duplicate matches.
                      </div>
                    </div>
                  </label>

                  {/* Auto Notify Managers Checkbox */}
                  <label className="flex items-start gap-2.5 p-2 rounded-xl bg-[#121622] border border-[#232838] cursor-pointer hover:border-white/15 transition-colors">
                    <input
                      type="checkbox"
                      checked={autoScheduleNotifyManagers}
                      onChange={(e) => setAutoScheduleNotifyManagers(e.target.checked)}
                      className="mt-0.5 accent-[#00E676] w-4 h-4 rounded cursor-pointer"
                    />
                    <div>
                      <div className="font-bold text-white">Email Match Announcements to Club Managers</div>
                      <div className="text-[11px] text-slate-400">
                        Automatically dispatch fixture schedule confirmation emails with date, kickoff time, and venue to verified team managers.
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* 6. Pre-flight Calculation & Summary Card */}
              {(() => {
                const mult = autoScheduleLegs === '2_LEGS' ? 2 : 1;
                const n = teams.length;
                const estMatches = n >= 2 ? ((n * (n - 1)) / 2) * mult : 0;
                const estRounds = n >= 2 ? (n % 2 === 0 ? n - 1 : n) * mult : 0;

                return (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-[#00E676]/10 via-[#101926] to-[#0A0D15] border border-[#00E676]/30 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-white/10">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#00E676]" />
                        <span className="font-bold text-xs text-white uppercase tracking-wider">
                          Pre-Flight Engine Simulation
                        </span>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#00E676]/20 text-[#00E676] font-bold">
                        Calculated
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                      <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                        <div className="text-[10px] uppercase font-bold text-slate-400">Total Teams</div>
                        <div className="text-base font-bold font-mono text-[#00E676] mt-0.5">
                          {teams.length}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                        <div className="text-[10px] uppercase font-bold text-slate-400">Match Engine</div>
                        <div className="text-base font-bold font-mono text-white mt-0.5">
                          {autoScheduleLegs === '2_LEGS' ? '2 Legs (H&A)' : 'Single Leg'}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                        <div className="text-[10px] uppercase font-bold text-slate-400">Total Matches</div>
                        <div className="text-base font-bold font-mono text-[#00E676] mt-0.5">
                          {estMatches}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                        <div className="text-[10px] uppercase font-bold text-slate-400">Matchdays</div>
                        <div className="text-base font-bold font-mono text-white mt-0.5">
                          {estRounds} Weeks
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-black/40 border border-white/5 col-span-2 sm:col-span-1">
                        <div className="text-[10px] uppercase font-bold text-slate-400">Weekend Split</div>
                        <div className="text-xs font-bold font-mono text-cyan-400 mt-1">
                          {autoScheduleWeekendSplit ? `${autoScheduleSatMatches} Sat + ${autoScheduleSunMatches} Sun` : 'Single Day'}
                        </div>
                      </div>
                    </div>

                    {teams.length < 2 && (
                      <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>At least 2 registered teams are required to generate an automated schedule.</span>
                      </div>
                    )}
                  </div>
                );
              })()}

            </div>

            {/* Modal Footer Controls */}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                <ShieldCheck className="w-4 h-4 text-[#00E676]" />
                <span>Zero duplicate or self-matchups guarantee</span>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setShowAutoScheduleModal(false)}
                  disabled={autoScheduleLoading}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleAutoGenerateFixtures}
                  disabled={autoScheduleLoading || teams.length < 2}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#00E676] hover:bg-[#00c968] text-black font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-[#00E676]/25 transition-all cursor-pointer disabled:opacity-50"
                >
                  {autoScheduleLoading ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-black border-t-transparent animate-spin" />
                      <span>Generating Match Schedule...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>Generate & Broadcast Schedule</span>
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: SHIFT / RESCHEDULE / POSTPONE MATCH MODAL */}
      {/* ========================================================= */}
      {reschedulingFixture && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto no-print">
          <div className="bg-[#10131C] border-t sm:border border-[#2B3145] w-full max-w-xl rounded-t-3xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4 my-0 sm:my-auto max-h-[92dvh] flex flex-col safe-bottom animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-base text-white">Shift / Reschedule Match</h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5 truncate">
                    <span className="text-[#00E676] font-bold">{reschedulingFixture.homeTeam?.name || 'Home'}</span> vs <span className="text-[#00E676] font-bold">{reschedulingFixture.awayTeam?.name || 'Away'}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReschedulingFixture(null)}
                disabled={rescheduleLoading}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Error & Success Alerts */}
            {rescheduleErrMsg && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{rescheduleErrMsg}</span>
              </div>
            )}
            {rescheduleSuccessMsg && (
              <div className="p-3 bg-[#00E676]/10 border border-[#00E676]/30 text-[#00E676] text-xs rounded-xl flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{rescheduleSuccessMsg}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleExecuteReschedule} className="space-y-4 overflow-y-auto pr-1">
              
              {/* 1. Action Type / Status Selector */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  Select Action / Status
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'RESCHEDULED', label: '⏱ Reschedule / Shift', desc: 'Set a specific new date & kickoff time' },
                    { id: 'POSTPONED', label: '⚠️ Postpone Match', desc: 'Rule as Outstanding (Date optional / TBD)' },
                    { id: 'CANCELLED', label: '🚫 Cancel Match', desc: 'Match abandoned or called off' }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectRescheduleStatus(opt.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        rescheduleStatus === opt.id
                          ? 'bg-[#00E676]/15 border-[#00E676] text-white shadow-sm'
                          : 'bg-[#121622] border-[#252A38] text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="text-xs font-bold">{opt.label}</span>
                      <span className="text-[10px] text-slate-500 mt-1 line-clamp-2">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Reason for Rescheduling / Postponement */}
              <div className="space-y-1.5 bg-[#090B10] border border-[#202536] p-3.5 rounded-2xl">
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  Reason for Match Shift / Postponement
                </label>
                <select
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  className="w-full bg-[#121622] border border-[#2B3145] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                >
                  <option value="Pending New Date (Outstanding Fixture)">⏳ Pending New Date (Outstanding Fixture)</option>
                  <option value="Shifted from Saturday to Sunday">📅 Shifted from Saturday to Sunday</option>
                  <option value="Heavy Rain / Pitch Waterlogged">🌧 Heavy Rain / Pitch Waterlogged</option>
                  <option value="Security & Public Safety Precautions">🛡 Security & Public Safety Precautions</option>
                  <option value="Logistical & Club Travel Delay">🚌 Logistical & Club Travel Delay</option>
                  <option value="Stadium Lighting / Technical Maintenance">💡 Stadium Lighting / Technical Maintenance</option>
                  <option value="Mutual Club Rescheduling Agreement">🤝 Mutual Club Rescheduling Agreement</option>
                  <option value="CUSTOM">✍ Custom Reason (Write below)...</option>
                </select>

                {rescheduleReason === 'CUSTOM' && (
                  <input
                    type="text"
                    required
                    placeholder="Enter reason for shifting or postponing the match..."
                    value={rescheduleCustomReason}
                    onChange={(e) => setRescheduleCustomReason(e.target.value)}
                    className="w-full bg-[#121622] border border-[#2B3145] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676] mt-2"
                  />
                )}
              </div>

              {/* 3. New Match Date, Time & Venue (Only if not Cancelled) */}
              {rescheduleStatus !== 'CANCELLED' && (
                <div className="space-y-3 bg-[#090B10] border border-[#202536] p-3.5 rounded-2xl">
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between gap-2 flex-wrap">
                    <span>{rescheduleStatus === 'POSTPONED' ? 'Schedule Details (Date Optional)' : 'New Schedule Details'}</span>
                    {reschedulingFixture.date && (
                      <span className="text-[10px] text-slate-500 font-mono">
                        Original: {reschedulingFixture.date}{reschedulingFixture.time ? ` at ${reschedulingFixture.time}` : ''}
                      </span>
                    )}
                  </div>

                  {rescheduleStatus === 'POSTPONED' && (
                    <div className={`p-2.5 rounded-xl border text-[11px] leading-snug flex items-center justify-between gap-2 ${
                      !rescheduleDate
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}>
                      <span>
                        {!rescheduleDate
                          ? '⏳ Date left blank — match will be ruled as OUTSTANDING (Date TBD) until you reschedule it.'
                          : 'Proposed date set — or clear date to rule as Outstanding (Date TBD).'}
                      </span>
                      {rescheduleDate && (
                        <button
                          type="button"
                          onClick={() => { setRescheduleDate(''); setRescheduleTime(''); }}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-[10px] shrink-0 cursor-pointer border border-amber-500/30"
                        >
                          Clear Date (TBD)
                        </button>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase">
                        {rescheduleStatus === 'POSTPONED' ? 'Proposed Date (Optional — blank = Outstanding)' : 'New Match Date *'}
                      </label>
                      <input
                        type="date"
                        required={rescheduleStatus === 'RESCHEDULED'}
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        className="w-full bg-[#121622] border border-[#2B3145] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase">
                        {rescheduleStatus === 'POSTPONED' ? 'Kickoff Time (Optional)' : 'Kickoff Time *'}
                      </label>
                      <input
                        type="time"
                        required={rescheduleStatus === 'RESCHEDULED'}
                        value={rescheduleTime}
                        onChange={(e) => setRescheduleTime(e.target.value)}
                        className="w-full bg-[#121622] border border-[#2B3145] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">
                      Stadium Venue / Pitch
                    </label>
                    <input
                      type="text"
                      value={rescheduleVenue}
                      onChange={(e) => setRescheduleVenue(e.target.value)}
                      placeholder="e.g. Lekan Salami Stadium, Adamasingba, Ibadan"
                      className="w-full bg-[#121622] border border-[#2B3145] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                    />
                  </div>
                </div>
              )}

              {/* 4. Manager Email Notification */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#121622] border border-[#232838] cursor-pointer hover:border-white/15 transition-colors">
                <input
                  type="checkbox"
                  checked={rescheduleNotifyManagers}
                  onChange={(e) => setRescheduleNotifyManagers(e.target.checked)}
                  className="mt-0.5 accent-[#00E676] w-4 h-4 rounded cursor-pointer"
                />
                <div>
                  <div className="font-bold text-xs text-white">Email Reschedule Notice to Both Team Managers</div>
                  <div className="text-[11px] text-slate-400">
                    Immediately dispatches an automated notice email to both club managers with the shift reason and updated kickoff details.
                  </div>
                </div>
              </label>

              {/* Actions */}
              <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 border-t border-white/10 shrink-0">
                <button
                  type="button"
                  onClick={() => setReschedulingFixture(null)}
                  disabled={rescheduleLoading}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rescheduleLoading}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#00E676] hover:bg-[#00c968] text-black font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-lg shadow-[#00E676]/25 transition-all cursor-pointer disabled:opacity-50"
                >
                  {rescheduleLoading ? (
                    <>
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-black border-t-transparent animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>
                        {rescheduleStatus === 'POSTPONED' && !rescheduleDate
                          ? 'Rule as Outstanding (Postpone)'
                          : 'Confirm & Broadcast Shift'}
                      </span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 5: ATHLETE FULL DETAILS DOSSIER */}
      {/* ========================================================= */}
      {/* MODAL 5: ATHLETE FULL DETAILS DOSSIER */}
      {/* ========================================================= */}
      {selectedPlayerForDetails && (
        <PlayerDetailModal
          player={selectedPlayerForDetails}
          team={selectedTeamForRoster || selectedPlayerForDetails.team}
          isAdmin={true}
          onClose={() => setSelectedPlayerForDetails(null)}
          onToggleEligibility={async (p) => {
            await handleToggleEligibility(p);
            setSelectedPlayerForDetails(prev => {
              if (!prev) return null;
              const willBeEligible = !(prev.status === 'Eligible' && prev.isEligible);
              return {
                ...prev,
                status: willBeEligible ? 'Eligible' : 'Suspended',
                isEligible: willBeEligible,
                suspensionReason: willBeEligible ? '' : 'Suspension applied by Tournament Oversight'
              };
            });
          }}
          onEdit={(p) => {
            setSelectedPlayerForDetails(null);
            handleOpenQuickEdit(p);
          }}
        />
      )}

      {/* ========================================================= */}
      {/* MODAL 7: REJECT / SUSPEND CLUB ACCREDITATION MODAL */}
      {/* ========================================================= */}
      {rejectingTeam && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto no-print">
          <div className="bg-[#10131C] border-t sm:border border-rose-500/30 w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-5 sm:p-7 shadow-2xl space-y-5 my-0 sm:my-auto max-h-[92dvh] flex flex-col safe-bottom animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-white">Reject Team Registration</h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Club: <span className="text-white font-bold">{rejectingTeam.name}</span> ({rejectingTeam.shortCode})
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setRejectingTeam(null);
                  setRejectionReasonInput('');
                }}
                disabled={rejectLoading}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="space-y-3 text-xs text-slate-300 overflow-y-auto">
              <p className="leading-relaxed">
                Rejecting this team will lock their player registration access in the manager dashboard and notify the team manager via automated email.
              </p>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  Rejection Reason / Guidance for Manager (Optional)
                </label>
                <textarea
                  rows={4}
                  value={rejectionReasonInput}
                  onChange={(e) => setRejectionReasonInput(e.target.value)}
                  placeholder="e.g. Club credentials or official academy affiliation proof could not be verified. Please update your registration documents or contact league officials."
                  className="w-full bg-[#090B10] border border-[#232838] focus:border-rose-500/60 rounded-2xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-rose-500/30 resize-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>An official email with this reason will be dispatched to {rejectingTeam.managerEmail || 'the team manager'}.</span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-white/10 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setRejectingTeam(null);
                  setRejectionReasonInput('');
                }}
                disabled={rejectLoading}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmRejectTeam}
                disabled={rejectLoading}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-rose-500/20 cursor-pointer disabled:opacity-50"
              >
                {rejectLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Processing Rejection...</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Confirm & Send Rejection Notice</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lock Team Confirmation Modal */}
      {lockingTeam && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-[#121522] border-t sm:border border-rose-500/40 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 lg:p-7 max-w-md w-full shadow-2xl relative space-y-5 safe-bottom max-h-[92dvh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                  <Lock className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-white">Lock Team: {lockingTeam.name}</h3>
                  <span className="text-[11px] font-mono text-rose-400">Suspend All Club Operations</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLockingTeam(null)}
                className="w-9 h-9 rounded-xl bg-white/5 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="space-y-3 text-xs text-slate-300">
              <p className="leading-relaxed">
                Are you sure you want to lock <strong className="text-white">{lockingTeam.name}</strong>? Locking this team will immediately suspend the team manager's permissions. The manager will be <strong className="text-rose-300">blocked from adding new players, editing roster entries, and submitting matchday lineups</strong>.
              </p>

              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>An automated notification email will be sent immediately to the team manager informing them that their team has been locked.</span>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>You can unlock this team at any time from this control panel with a single click.</span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-white/10 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setLockingTeam(null)}
                disabled={lockLoading}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmLockTeam}
                disabled={lockLoading}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-rose-500/20 cursor-pointer disabled:opacity-50"
              >
                {lockLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Locking Team...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Confirm & Lock Team</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move Team to Trash Confirmation Modal */}
      {deletingTeam && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#10131C] border-t sm:border border-rose-500/30 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 lg:p-7 max-w-md w-full shadow-2xl relative space-y-5 safe-bottom max-h-[92dvh] overflow-y-auto">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-bold text-white">Move Team to Trash?</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Are you sure you want to remove <span className="text-white font-bold">{deletingTeam.name}</span> from the active directory?
                </p>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-xs text-slate-400 space-y-2">
              <div className="flex items-center gap-2 text-rose-400 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Safe Deletion Policy</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-400">
                This club will be hidden from public standings and upcoming matches, but <strong className="text-slate-300">no data is lost</strong>. You can restore it anytime or delete it permanently from the <strong className="text-rose-400">Trash tab</strong>.
              </p>
            </div>

            <div className="pt-2 border-t border-slate-800 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingTeam(null)}
                disabled={deletingTeamLoading}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmTrashTeam}
                disabled={deletingTeamLoading}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-rose-500/20 cursor-pointer disabled:opacity-50"
              >
                {deletingTeamLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Moving to Trash...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Move to Trash</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Delete Confirmation Modal */}
      {permanentDeleteItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-[#10131C] border-t sm:border border-rose-600/50 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 lg:p-7 max-w-md w-full shadow-2xl relative space-y-5 safe-bottom max-h-[92dvh] overflow-y-auto">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-600/20 border border-rose-600/40 flex items-center justify-center text-rose-500 shrink-0">
                <AlertTriangle className="w-6 h-6 animate-pulse" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-black text-rose-400">Permanently Delete?</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  You are about to irreversibly purge <span className="text-white font-bold underline underline-offset-2">{permanentDeleteItem.name}</span>.
                </p>
              </div>
            </div>

            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 text-xs text-rose-200 space-y-1">
              <span className="font-bold uppercase tracking-wider text-[10px] text-rose-400 block">Irreversible Action</span>
              <p className="text-[11px] leading-relaxed text-slate-300">
                All records, statistics, registrations, and history associated with this item will be completely wiped from the database. This cannot be recovered.
              </p>
            </div>

            <div className="pt-2 border-t border-slate-800 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPermanentDeleteItem(null)}
                disabled={permanentDeleteLoading}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPermanentDelete}
                disabled={permanentDeleteLoading}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-xl shadow-rose-600/30 cursor-pointer disabled:opacity-50"
              >
                {permanentDeleteLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Erasing Forever...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete Forever</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty All Trash Confirmation Modal */}
      {showEmptyTrashModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-[#10131C] border-t sm:border border-rose-600/50 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 lg:p-7 max-w-md w-full shadow-2xl relative space-y-5 safe-bottom max-h-[92dvh] overflow-y-auto">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-600/20 border border-rose-600/40 flex items-center justify-center text-rose-500 shrink-0">
                <Trash2 className="w-6 h-6 animate-pulse" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-black text-rose-400">Empty Entire Recycle Bin?</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  This will permanently wipe all <span className="text-white font-bold">{trashData.counts.total}</span> deleted items ({trashData.counts.teams} teams, {trashData.counts.fixtures} fixtures, {trashData.counts.players} players).
                </p>
              </div>
            </div>

            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 text-xs text-rose-200">
              <p className="text-[11px] leading-relaxed text-slate-300">
                Are you sure you want to purge everything in the trash bin? Once emptied, none of these records can be restored.
              </p>
            </div>

            <div className="pt-2 border-t border-slate-800 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowEmptyTrashModal(false)}
                disabled={emptyTrashLoading}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmEmptyTrash}
                disabled={emptyTrashLoading}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-xl shadow-rose-600/30 cursor-pointer disabled:opacity-50"
              >
                {emptyTrashLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Emptying Trash...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Empty Everything</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Team Verification Toast */}
      {teamVerificationToast && (
        <div className={`fixed bottom-20 left-3 right-3 sm:bottom-6 sm:left-auto sm:right-6 z-50 sm:max-w-md p-4 rounded-2xl border shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-5 duration-300 ${
          teamVerificationToast.type === 'error'
            ? 'bg-[#150D11] border-rose-500/40 text-rose-200'
            : 'bg-[#0D1813] border-[#00E676]/40 text-emerald-200'
        }`}>
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
            teamVerificationToast.type === 'error' ? 'bg-rose-500/20 text-rose-400' : 'bg-[#00E676]/20 text-[#00E676]'
          }`}>
            {teamVerificationToast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          </div>
          <div className="flex-1 text-xs leading-snug">
            {teamVerificationToast.msg}
          </div>
          <button
            onClick={() => setTeamVerificationToast(null)}
            className="text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

    </div>
  );
}
