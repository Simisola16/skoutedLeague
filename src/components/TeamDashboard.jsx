import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  Users,
  UserPlus,
  Sparkles,
  Check,
  AlertCircle,
  AlertTriangle,
  Upload,
  Star,
  X,
  Eye,
  Edit2,
  Trash2,
  Calendar,
  Clock,
  Trophy,
  Flame,
  Zap,
  Footprints,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ChevronRight,
  Activity,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Shirt,
  Search,
  Filter,
  Palette,
  Send,
  Loader2,
  ArrowRightLeft,
  BookOpen,
  HelpCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { api } from '../services/api';
import socket from '../services/socket';
import PlayerDetailModal from './PlayerDetailModal';
import PlayerFormModal from './PlayerFormModal';
import ManagerGuideModal from './ManagerGuideModal';

// Tactical formation coordinate presets (percentage values for pitch x, y)
const FORMATION_PRESETS = {
  '4-3-3': [
    { pos: 'GK', label: 'Goalkeeper', gridX: 50, gridY: 10 },
    { pos: 'LB', label: 'Left Back', gridX: 18, gridY: 28 },
    { pos: 'CB', label: 'Center Back (L)', gridX: 38, gridY: 25 },
    { pos: 'CB', label: 'Center Back (R)', gridX: 62, gridY: 25 },
    { pos: 'RB', label: 'Right Back', gridX: 82, gridY: 28 },
    { pos: 'CDM', label: 'Defensive Mid', gridX: 50, gridY: 46 },
    { pos: 'CM', label: 'Center Mid (L)', gridX: 32, gridY: 58 },
    { pos: 'CM', label: 'Center Mid (R)', gridX: 68, gridY: 58 },
    { pos: 'LW', label: 'Left Wing', gridX: 20, gridY: 78 },
    { pos: 'ST', label: 'Striker', gridX: 50, gridY: 86 },
    { pos: 'RW', label: 'Right Wing', gridX: 80, gridY: 78 }
  ],
  '4-4-2': [
    { pos: 'GK', label: 'Goalkeeper', gridX: 50, gridY: 10 },
    { pos: 'LB', label: 'Left Back', gridX: 18, gridY: 28 },
    { pos: 'CB', label: 'Center Back (L)', gridX: 38, gridY: 25 },
    { pos: 'CB', label: 'Center Back (R)', gridX: 62, gridY: 25 },
    { pos: 'RB', label: 'Right Back', gridX: 82, gridY: 28 },
    { pos: 'LM', label: 'Left Mid', gridX: 18, gridY: 55 },
    { pos: 'CM', label: 'Center Mid (L)', gridX: 40, gridY: 55 },
    { pos: 'CM', label: 'Center Mid (R)', gridX: 60, gridY: 55 },
    { pos: 'RM', label: 'Right Mid', gridX: 82, gridY: 55 },
    { pos: 'ST', label: 'Striker (L)', gridX: 38, gridY: 84 },
    { pos: 'ST', label: 'Striker (R)', gridX: 62, gridY: 84 }
  ],
  '4-2-3-1': [
    { pos: 'GK', label: 'Goalkeeper', gridX: 50, gridY: 10 },
    { pos: 'LB', label: 'Left Back', gridX: 18, gridY: 28 },
    { pos: 'CB', label: 'Center Back (L)', gridX: 38, gridY: 25 },
    { pos: 'CB', label: 'Center Back (R)', gridX: 62, gridY: 25 },
    { pos: 'RB', label: 'Right Back', gridX: 82, gridY: 28 },
    { pos: 'CDM', label: 'Defensive Mid (L)', gridX: 36, gridY: 46 },
    { pos: 'CDM', label: 'Defensive Mid (R)', gridX: 64, gridY: 46 },
    { pos: 'LAM', label: 'Attacking Mid (L)', gridX: 22, gridY: 68 },
    { pos: 'CAM', label: 'Central Attacking Mid', gridX: 50, gridY: 66 },
    { pos: 'RAM', label: 'Attacking Mid (R)', gridX: 78, gridY: 68 },
    { pos: 'ST', label: 'Striker', gridX: 50, gridY: 86 }
  ],
  '3-5-2': [
    { pos: 'GK', label: 'Goalkeeper', gridX: 50, gridY: 10 },
    { pos: 'CB', label: 'Center Back (L)', gridX: 25, gridY: 26 },
    { pos: 'CB', label: 'Center Back (C)', gridX: 50, gridY: 24 },
    { pos: 'CB', label: 'Center Back (R)', gridX: 75, gridY: 26 },
    { pos: 'LWB', label: 'Left Wing Back', gridX: 14, gridY: 52 },
    { pos: 'CM', label: 'Center Mid (L)', gridX: 38, gridY: 50 },
    { pos: 'CDM', label: 'Holding Mid', gridX: 50, gridY: 42 },
    { pos: 'CM', label: 'Center Mid (R)', gridX: 62, gridY: 50 },
    { pos: 'RWB', label: 'Right Wing Back', gridX: 86, gridY: 52 },
    { pos: 'ST', label: 'Striker (L)', gridX: 38, gridY: 84 },
    { pos: 'ST', label: 'Striker (R)', gridX: 62, gridY: 84 }
  ]
};

export default function TeamDashboard({
  currentUser,
  onLogout,
  onOpenPublicMatches
}) {
  // Navigation tabs: 'overview' | 'squad' | 'lineup' | 'matches' | 'settings'
  const [activeTab, setActiveTab] = useState('overview');

  // Core Data
  const [dashboardData, setDashboardData] = useState(null);
  const [leagueSettings, setLeagueSettings] = useState(null);
  const [squad, setSquad] = useState([]);
  const [fixtures, setFixtures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modals & Feedback
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });
  const [selectedPlayerForDossier, setSelectedPlayerForDossier] = useState(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [guideMinimized, setGuideMinimized] = useState(() => {
    return localStorage.getItem('skouted_manager_guide_minimized') === 'true';
  });

  const toggleGuideMinimized = () => {
    setGuideMinimized(prev => {
      const next = !prev;
      localStorage.setItem('skouted_manager_guide_minimized', String(next));
      return next;
    });
  };

  // --- SQUAD STATE ---
  const [squadSearch, setSquadSearch] = useState('');
  const [squadPositionFilter, setSquadPositionFilter] = useState('All');
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [addPlayerForm, setAddPlayerForm] = useState({
    firstName: '',
    lastName: '',
    jerseyNumber: '',
    position: 'MID',
    subPosition: '',
    role: 'Squad Player',
    preferredFoot: 'Right',
    age: 18,
    dateOfBirth: ''
  });
  const [addPlayerPhoto, setAddPlayerPhoto] = useState(null);
  const [addPlayerPhotoPreview, setAddPlayerPhotoPreview] = useState('');
  const [addPlayerLoading, setAddPlayerLoading] = useState(false);

  // Quick Edit Player
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [editPlayerForm, setEditPlayerForm] = useState({});
  const [editPlayerPhoto, setEditPlayerPhoto] = useState(null);
  const [editPlayerLoading, setEditPlayerLoading] = useState(false);

  // Delete Player Confirmation
  const [deletingPlayer, setDeletingPlayer] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // --- LINEUP STATE ---
  const [selectedFixtureId, setSelectedFixtureId] = useState('');
  const [formation, setFormation] = useState('4-3-3');
  const [startingXI, setStartingXI] = useState([]);
  const [captainId, setCaptainId] = useState('');
  const [bench, setBench] = useState([]);
  const [showLockConfirmModal, setShowLockConfirmModal] = useState(false);
  const [lineupSubmitting, setLineupSubmitting] = useState(false);
  const [changingSlotIndex, setChangingSlotIndex] = useState(null);
  const [playerPickerSearch, setPlayerPickerSearch] = useState('');

  // --- SETTINGS STATE ---
  const [profileForm, setProfileForm] = useState({
    homeGround: '',
    homeKitColor: '#00E676',
    awayKitColor: '#3B82F6',
    managerName: '',
    managerPhone: ''
  });
  const [crestFile, setCrestFile] = useState(null);
  const [crestPreview, setCrestPreview] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  // Password change
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');

  // Countdown clock state
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Admin Impersonation detection
  const [isAdminImpersonating, setIsAdminImpersonating] = useState(() => {
    return Boolean(localStorage.getItem('skouted_admin_token_backup'));
  });

  const handleReturnToAdmin = () => {
    const adminToken = localStorage.getItem('skouted_admin_token_backup');
    if (adminToken) {
      localStorage.setItem('skouted_token', adminToken);
      localStorage.removeItem('skouted_admin_token_backup');
      localStorage.removeItem('skouted_admin_impersonating');
    }
    window.location.href = '/admin';
  };

  const notify = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback({ text: '', type: 'success' }), 4000);
  };

  // -------------------------------------------------------------
  // Load All Team Data
  // -------------------------------------------------------------
  const loadTeamData = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [dashRes, squadRes, fixRes] = await Promise.all([
        api.getTeamDashboard(),
        api.getTeamRoster(),
        api.getTeamFixtures()
      ]);

      if (dashRes.success && dashRes.data) {
        setDashboardData(dashRes.data);
        if (dashRes.data.leagueSettings) {
          setLeagueSettings(dashRes.data.leagueSettings);
        }
        const t = dashRes.data.team || {};
        setProfileForm({
          homeGround: t.homeGround || '',
          homeKitColor: t.homeKitColor || '#00E676',
          awayKitColor: t.awayKitColor || '#3B82F6',
          managerName: dashRes.data.user?.name || t.managerName || '',
          managerPhone: dashRes.data.user?.phone || t.managerPhone || ''
        });
      }

      if (squadRes.success && squadRes.data?.players) {
        const playersList = squadRes.data.players;
        setSquad(playersList);

        // Auto-assign default starting XI if not already set
        if (startingXI.length === 0 && playersList.length > 0) {
          autoFillStartingXI(playersList, formation);
        }
      }

      if (fixRes.success && fixRes.data) {
        setFixtures(fixRes.data);
        if (!selectedFixtureId && fixRes.data.length > 0) {
          const upcoming = fixRes.data.find(f => f.status !== 'FT') || fixRes.data[0];
          setSelectedFixtureId(upcoming._id);
        }
      }
    } catch (err) {
      console.error('[Load Team Data Error]:', err);
      notify('Failed to load team data: ' + err.message, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTeamData();

    // Fetch initial public league settings if needed
    api.getLeagueSettings().then(res => {
      if (res.success && res.data) {
        setLeagueSettings(res.data);
      }
    }).catch(err => console.error('[League Settings Error]:', err));

    // Listen for realtime league settings and transfer window updates
    socket.on('league_settings_updated', (updatedSettings) => {
      setLeagueSettings(updatedSettings);
      if (updatedSettings.transferWindowStatus === 'open') {
        notify('⚡ Transfer Window is now officially OPEN! Registration unlocked for all clubs.', 'success');
      } else if (updatedSettings.registrationLocked) {
        notify('🔒 Squad registration has been locked by tournament officials.', 'error');
      }
    });

    return () => {
      socket.off('league_settings_updated');
    };
  }, []);

  // Guard against direct URL access to player creation when not approved
  useEffect(() => {
    if (dashboardData?.team) {
      const vStatus = dashboardData.team.verificationStatus || (dashboardData.team.status === 'Verified' ? 'approved' : 'pending');
      const isApprv = vStatus === 'approved';
      if (window.location.pathname === '/team/players/new' || window.location.pathname === '/team/squad/new') {
        if (!isApprv) {
          window.history.replaceState({}, '', '/team/dashboard');
          notify('Locked: Your team registration is currently under review by league officials. Player registration is locked until verification.', 'error');
        } else {
          setActiveTab('squad');
          setShowAddPlayerModal(true);
        }
      }
    }
  }, [dashboardData]);

  // Update selected fixture lineup state when fixture changes
  useEffect(() => {
    if (!selectedFixtureId || fixtures.length === 0) return;
    const target = fixtures.find(f => f._id === selectedFixtureId);
    if (!target) return;

    if (target.myLineup && target.myLineup.startingXI && target.myLineup.startingXI.length === 11) {
      setFormation(target.myLineup.formation || '4-3-3');
      setStartingXI(
        target.myLineup.startingXI.map(slot => ({
          playerId: slot.player?._id || slot.player,
          position: slot.position,
          gridX: slot.gridX,
          gridY: slot.gridY,
          isCaptain: !!slot.isCaptain
        }))
      );
      const cap = target.myLineup.startingXI.find(s => s.isCaptain);
      if (cap) setCaptainId(cap.player?._id || cap.player);

      if (target.myLineup.bench) {
        setBench(
          target.myLineup.bench.map(b => ({
            playerId: b.player?._id || b.player,
            position: b.position || 'SUB'
          }))
        );
      }
    } else if (squad.length > 0 && startingXI.length === 0) {
      autoFillStartingXI(squad, formation);
    }
  }, [selectedFixtureId, fixtures]);

  // -------------------------------------------------------------
  // Auto-Fill Starting XI Helper
  // -------------------------------------------------------------
  const autoFillStartingXI = (playersList, selectedFormation = '4-3-3') => {
    const slots = FORMATION_PRESETS[selectedFormation] || FORMATION_PRESETS['4-3-3'];
    const chosen = [];
    const usedIds = new Set();

    // 1. Assign GK
    const gk = playersList.find(p => p.position === 'GK' && p.isEligible !== false);
    if (gk) {
      chosen.push({ playerId: gk._id, position: 'GK', gridX: slots[0].gridX, gridY: slots[0].gridY, isCaptain: false });
      usedIds.add(gk._id);
    } else {
      chosen.push({ playerId: null, position: slots[0].pos, gridX: slots[0].gridX, gridY: slots[0].gridY, isCaptain: false });
    }

    // 2. Assign Outfield Slots
    slots.slice(1).forEach(slot => {
      let candidate = playersList.find(p => !usedIds.has(p._id) && p.position !== 'GK' && p.isEligible !== false);
      if (!candidate) candidate = playersList.find(p => !usedIds.has(p._id) && p.isEligible !== false);
      if (candidate) {
        chosen.push({
          playerId: candidate._id,
          position: slot.pos,
          gridX: slot.gridX,
          gridY: slot.gridY,
          isCaptain: false
        });
        usedIds.add(candidate._id);
      } else {
        chosen.push({
          playerId: null,
          position: slot.pos,
          gridX: slot.gridX,
          gridY: slot.gridY,
          isCaptain: false
        });
      }
    });

    // 3. Mark Captain
    const assignedPlayers = chosen.filter(c => c.playerId);
    if (assignedPlayers.length > 0) {
      // Prefer designated captain from squad
      const designatedCap = playersList.find(p => p.role === 'Captain' && usedIds.has(p._id));
      if (designatedCap) {
        const idx = chosen.findIndex(c => c.playerId === designatedCap._id);
        if (idx !== -1) chosen[idx].isCaptain = true;
        setCaptainId(designatedCap._id);
      } else {
        assignedPlayers[0].isCaptain = true;
        setCaptainId(assignedPlayers[0].playerId);
      }
    }

    setStartingXI(chosen);

    // 4. Fill up to 7 Bench players from remaining eligible
    const remaining = playersList.filter(p => !usedIds.has(p._id) && p.isEligible !== false).slice(0, 7);
    setBench(remaining.map(p => ({ playerId: p._id, position: p.position || 'SUB' })));
  };

  // Change formation preset
  const handleFormationChange = (newForm) => {
    setFormation(newForm);
    const slots = FORMATION_PRESETS[newForm] || FORMATION_PRESETS['4-3-3'];
    setStartingXI(prev => {
      return slots.map((preset, idx) => {
        const existing = prev[idx];
        return {
          playerId: existing?.playerId || null,
          position: preset.pos,
          gridX: preset.gridX,
          gridY: preset.gridY,
          isCaptain: existing?.playerId ? existing.playerId === captainId : false
        };
      });
    });
  };

  // -------------------------------------------------------------
  // Player Slot Selection & Swap Handlers
  // -------------------------------------------------------------
  const handleSelectPlayerForSlot = (targetSlotIndex, newPlayerId) => {
    if (targetSlotIndex === null || targetSlotIndex < 0 || targetSlotIndex >= startingXI.length) return;
    const currentSlot = startingXI[targetSlotIndex];
    const oldPlayerId = currentSlot.playerId;

    if (oldPlayerId === newPlayerId) {
      setChangingSlotIndex(null);
      return;
    }

    const newPlayer = squad.find(p => p._id === newPlayerId);
    const oldPlayer = squad.find(p => p._id === oldPlayerId);

    // Case 1: If the selected player is ALREADY starting in another slot -> SWAP them!
    const existingStarterIndex = startingXI.findIndex((s, idx) => idx !== targetSlotIndex && s.playerId === newPlayerId);
    if (existingStarterIndex !== -1) {
      setStartingXI(prev => {
        const next = [...prev];
        next[targetSlotIndex] = { ...next[targetSlotIndex], playerId: newPlayerId };
        next[existingStarterIndex] = { ...next[existingStarterIndex], playerId: oldPlayerId };
        return next;
      });
      notify(`Tactical Swap: #${newPlayer?.jerseyNumber || ''} ${newPlayer?.lastName || ''} swapped positions with #${oldPlayer?.jerseyNumber || ''} ${oldPlayer?.lastName || ''}`, 'success');
      setChangingSlotIndex(null);
      return;
    }

    // Case 2: If the selected player is on the bench or in the squad
    const isNewPlayerOnBench = bench.some(b => b.playerId === newPlayerId);

    // Update startingXI
    setStartingXI(prev => {
      const next = [...prev];
      next[targetSlotIndex] = { ...next[targetSlotIndex], playerId: newPlayerId };
      return next;
    });

    // If new player was on the bench, place the old player onto the bench
    if (isNewPlayerOnBench) {
      setBench(prev => {
        const filtered = prev.filter(b => b.playerId !== newPlayerId);
        if (oldPlayerId) {
          return [...filtered, { playerId: oldPlayerId, position: oldPlayer?.position || 'SUB' }];
        }
        return filtered;
      });
    } else if (oldPlayerId) {
      // If bench has space (< 7) and old player wasn't on bench, put old player on bench
      setBench(prev => {
        if (prev.length < 7 && !prev.some(b => b.playerId === oldPlayerId)) {
          return [...prev, { playerId: oldPlayerId, position: oldPlayer?.position || 'SUB' }];
        }
        return prev;
      });
    }

    // If old player was captain, assign new player as captain
    if (oldPlayerId && captainId === oldPlayerId) {
      setCaptainId(newPlayerId);
    }

    notify(`Assigned #${newPlayer?.jerseyNumber || ''} ${newPlayer?.lastName || ''} to ${currentSlot.position}`, 'success');
    setChangingSlotIndex(null);
  };

  const handleClearSlot = (targetSlotIndex) => {
    if (targetSlotIndex === null || targetSlotIndex < 0 || targetSlotIndex >= startingXI.length) return;
    const currentSlot = startingXI[targetSlotIndex];
    const oldPlayerId = currentSlot.playerId;
    const oldPlayer = squad.find(p => p._id === oldPlayerId);

    setStartingXI(prev => {
      const next = [...prev];
      next[targetSlotIndex] = { ...next[targetSlotIndex], playerId: null };
      return next;
    });

    // Move unassigned player to bench if space available
    if (oldPlayerId) {
      setBench(prev => {
        if (prev.length < 7 && !prev.some(b => b.playerId === oldPlayerId)) {
          return [...prev, { playerId: oldPlayerId, position: oldPlayer?.position || 'SUB' }];
        }
        return prev;
      });
      if (captainId === oldPlayerId) {
        setCaptainId('');
      }
    }

    notify(`Removed player from ${currentSlot.position}`, 'success');
    setChangingSlotIndex(null);
  };

  // -------------------------------------------------------------
  // Add Player Handler
  // -------------------------------------------------------------
  const handleAddPlayerSubmit = async (formData, rawState) => {
    const isApprovedCheck = (dashboardData?.team?.verificationStatus === 'approved') || 
      (dashboardData?.team?.status === 'Verified' && dashboardData?.team?.verificationStatus !== 'rejected' && dashboardData?.team?.verificationStatus !== 'pending');

    if (!isApprovedCheck) {
      notify('Locked: Your team registration is currently awaiting admin verification. Player registration is locked.', 'error');
      return;
    }

    const currentMax = leagueSettings?.maxSquadSize || dashboardData?.maxSquadLimit || 35;
    if (squad.length >= currentMax) {
      notify('Squad capacity reached. Maximum allowed is 35 players.', 'error');
      return;
    }

    if (isTeamLocked) {
      notify('Your team has been locked by tournament administration. Player registration is suspended.', 'error');
      return;
    }

    const isWindowOpen = leagueSettings?.transferWindowStatus === 'open' || dashboardData?.leagueSettings?.transferWindowStatus === 'open';
    const isLocked = Boolean(leagueSettings ? leagueSettings.registrationLocked : dashboardData?.leagueSettings?.registrationLocked);
    if (isLocked && !isWindowOpen) {
      notify('Player registration is currently closed. New players cannot be added until the mid-season transfer window opens.', 'error');
      return;
    }

    setAddPlayerLoading(true);

    try {
      const res = await api.addTeamPlayer(formData);
      if (res.success && res.data) {
        notify(`Player #${res.data.jerseyNumber} ${res.data.firstName} ${res.data.lastName} registered!`);
        setSquad(prev => [...prev, res.data].sort((a, b) => a.jerseyNumber - b.jerseyNumber));
        setShowAddPlayerModal(false);
        loadTeamData(true);
      } else {
        const errorMsg = res.error || 'Failed to add player';
        notify(errorMsg, 'error');
        throw new Error(errorMsg);
      }
    } catch (err) {
      notify(err.message, 'error');
      throw err;
    } finally {
      setAddPlayerLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Edit Player Handler
  // -------------------------------------------------------------
  const handleSaveEditPlayer = async (formData, rawState) => {
    if (!editingPlayer) return;
    if (isTeamLocked) {
      notify('Your team has been locked by tournament administration. Squad editing is suspended.', 'error');
      return;
    }
    setEditPlayerLoading(true);

    try {
      const res = await api.updateTeamPlayer(editingPlayer._id, formData, true);
      if (res.success && res.data) {
        notify('Player information successfully updated!');
        setSquad(prev => prev.map(p => p._id === editingPlayer._id ? res.data : p));
        setEditingPlayer(null);
        loadTeamData(true);
      } else {
        throw new Error(res.error || 'Failed to update player');
      }
    } finally {
      setEditPlayerLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Delete Player Handler
  // -------------------------------------------------------------
  const handleConfirmDeletePlayer = async () => {
    if (!deletingPlayer) return;
    if (isTeamLocked) {
      notify('Your team has been locked by tournament administration. Squad deletion is suspended.', 'error');
      return;
    }
    setDeleteLoading(true);

    try {
      const res = await api.deleteTeamPlayer(deletingPlayer._id);
      if (res.success) {
        notify(`Player #${deletingPlayer.jerseyNumber} removed from roster`);
        setSquad(prev => prev.filter(p => p._id !== deletingPlayer._id));
        setStartingXI(prev => prev.filter(s => s.playerId !== deletingPlayer._id));
        setBench(prev => prev.filter(b => b.playerId !== deletingPlayer._id));
        setDeletingPlayer(null);
        loadTeamData(true);
      } else {
        notify(res.error || 'Failed to remove player', 'error');
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Submit Lineup Handler
  // -------------------------------------------------------------
  const handleConfirmSubmitLineup = async () => {
    if (!selectedFixtureId) return;
    if (isTeamLocked) {
      notify('Your team has been locked by tournament administration. Matchday lineup submission is suspended.', 'error');
      return;
    }
    const assignedStarters = startingXI.filter(s => s.playerId);
    if (assignedStarters.length !== 11) {
      notify(`11 Starting Players required! Currently: ${assignedStarters.length}/11 assigned. Click any open position on the pitch to assign a player.`, 'error');
      return;
    }
    if (!captainId || !assignedStarters.some(s => s.playerId === captainId)) {
      notify('You must designate 1 Captain (©) among your starting 11 players', 'error');
      return;
    }

    setLineupSubmitting(true);
    try {
      const payload = {
        fixtureId: selectedFixtureId,
        formation,
        startingXI: startingXI.map(s => ({
          ...s,
          isCaptain: s.playerId === captainId
        })),
        bench
      };

      const res = await api.submitTeamLineup(payload);
      if (res.success) {
        notify('Official Starting XI and Matchday Bench successfully locked in and submitted!');
        setShowLockConfirmModal(false);
        loadTeamData(true);
      } else {
        notify(res.error || 'Failed to submit lineup', 'error');
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLineupSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Update Profile & Kit Colors
  // -------------------------------------------------------------
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (isTeamLocked) {
      notify('Your team has been locked by tournament administration. Identity modifications are suspended.', 'error');
      return;
    }
    setProfileSaving(true);

    try {
      const formData = new FormData();
      formData.append('homeGround', profileForm.homeGround);
      formData.append('homeKitColor', profileForm.homeKitColor);
      formData.append('awayKitColor', profileForm.awayKitColor);
      formData.append('managerName', profileForm.managerName);
      formData.append('managerPhone', profileForm.managerPhone);
      if (crestFile) formData.append('crest', crestFile);

      const res = await api.updateTeamProfile(formData);
      if (res.success) {
        notify('Club identity, crest, and kit colors updated successfully!');
        setCrestFile(null);
        setCrestPreview('');
        loadTeamData(true);
      } else {
        notify(res.error || 'Failed to update profile', 'error');
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  // -------------------------------------------------------------
  // Change Password Handler
  // -------------------------------------------------------------
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');

    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New passwords do not match');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwError('Password must be at least 6 characters long');
      return;
    }

    setPwLoading(true);
    try {
      const res = await api.changeTeamPassword(pwForm.currentPassword, pwForm.newPassword);
      if (res.success) {
        notify('Password updated! Security confirmation email sent to your inbox.');
        setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        setPwError(res.error || 'Failed to update password');
      }
    } catch (err) {
      setPwError(err.message);
    } finally {
      setPwLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Filtered Squad List
  // -------------------------------------------------------------
  const filteredSquad = useMemo(() => {
    return squad.filter(player => {
      const matchesSearch =
        `${player.firstName} ${player.lastName}`.toLowerCase().includes(squadSearch.toLowerCase()) ||
        String(player.jerseyNumber).includes(squadSearch);
      const matchesPos = squadPositionFilter === 'All' || player.position === squadPositionFilter;
      return matchesSearch && matchesPos;
    });
  }, [squad, squadSearch, squadPositionFilter]);

  // Selected fixture in Lineup tab
  const currentSelectedFixture = useMemo(() => {
    return fixtures.find(f => f._id === selectedFixtureId) || (fixtures.length > 0 ? fixtures[0] : null);
  }, [fixtures, selectedFixtureId]);

  // Next match countdown math
  const nextMatch = dashboardData?.nextMatch;
  const nextMatchCountdown = useMemo(() => {
    if (!nextMatch || !nextMatch.kickoffTimestamp) return null;
    const diff = Math.max(0, nextMatch.kickoffTimestamp - now);
    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diff % (1000 * 60)) / 1000);
    return { days: d, hours: h, minutes: m, seconds: s, totalMs: diff };
  }, [nextMatch, now]);

  const team = dashboardData?.team || {};
  const user = dashboardData?.user || currentUser || {};
  const maxSquadSize = leagueSettings?.maxSquadSize || dashboardData?.maxSquadLimit || dashboardData?.leagueSettings?.maxSquadSize || 35;
  const isTransferWindowOpen = leagueSettings?.transferWindowStatus === 'open' || dashboardData?.leagueSettings?.transferWindowStatus === 'open';
  const isRegistrationLocked = Boolean(leagueSettings ? leagueSettings.registrationLocked : dashboardData?.leagueSettings?.registrationLocked);
  const isRegistrationClosed = isRegistrationLocked && !isTransferWindowOpen;
  const squadCapacity = Math.round((squad.length / maxSquadSize) * 100);

  const verificationStatus = team.verificationStatus || (team.status === 'Verified' ? 'approved' : 'pending');
  const isApproved = verificationStatus === 'approved';
  const isPending = verificationStatus === 'pending';
  const isRejected = verificationStatus === 'rejected';
  const isTeamLocked = Boolean(team.isLocked);

  const completedStepsCount = useMemo(() => {
    let count = 0;
    if (squad.length >= 11) count++;
    if (nextMatch?.isLineupSubmitted) count++;
    if (fixtures.length > 0) count++;
    if (team?.homeKitColor && team?.homeGround) count++;
    return count;
  }, [squad.length, nextMatch?.isLineupSubmitted, fixtures.length, team?.homeKitColor, team?.homeGround]);

  return (
    <div className="min-h-screen bg-[#0A0C10] text-slate-100 flex flex-col font-sans pb-24 lg:pb-12 selection:bg-[#00E676] selection:text-black">
      
      {/* ========================================================= */}
      {/* 1. TOP URGENT MATCHDAY BANNER */}
      {/* ========================================================= */}
      {dashboardData?.nextMatchAlert && (
        <div className={`px-4 py-3 flex items-center justify-between gap-3 text-xs font-bold border-b transition-all ${
          dashboardData.nextMatchAlert.level === 'danger'
            ? 'bg-rose-950/80 border-rose-500/50 text-rose-200'
            : 'bg-amber-950/80 border-amber-500/50 text-amber-200'
        }`}>
          <div className="flex items-center gap-2 max-w-4xl mx-auto w-full justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className={`w-4 h-4 shrink-0 animate-pulse ${
                dashboardData.nextMatchAlert.level === 'danger' ? 'text-rose-400' : 'text-amber-400'
              }`} />
              <span className="leading-snug">{dashboardData.nextMatchAlert.message}</span>
            </div>
            <button
              onClick={() => setActiveTab('lineup')}
              className={`shrink-0 px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider transition-transform hover:scale-105 ${
                dashboardData.nextMatchAlert.level === 'danger'
                  ? 'bg-rose-500 text-white shadow-lg shadow-rose-900/50'
                  : 'bg-amber-400 text-black shadow-lg shadow-amber-900/50'
              }`}
            >
              Lock In Lineup Now
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1B. ADMIN IMPERSONATION BANNER */}
      {/* ========================================================= */}
      {isAdminImpersonating && (
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 border-b border-indigo-500/40 px-4 py-2.5 text-xs font-semibold text-indigo-200 sticky top-0 z-40 shadow-xl">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
              </span>
              <span className="truncate">
                👑 <strong>Admin Impersonation Mode:</strong> Currently logged in as <strong className="text-white">{team.name || 'this club'}</strong>
              </span>
            </div>
            <button
              onClick={handleReturnToAdmin}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-extrabold text-xs transition-all hover:scale-105 cursor-pointer shadow-lg shadow-indigo-500/30"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Return to Admin Console</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1C. TEAM LOCKED BANNER */}
      {/* ========================================================= */}
      {isTeamLocked && (
        <div className="bg-gradient-to-r from-red-950/95 via-rose-900/95 to-red-950/95 border-b-2 border-rose-500 px-4 py-3.5 text-xs text-rose-100 shadow-2xl sticky top-0 z-40">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-rose-500/20 border border-rose-400 flex items-center justify-center shrink-0 shadow-lg shadow-rose-500/20 animate-pulse">
                <Lock className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <strong className="block text-white font-black text-sm tracking-wide flex items-center gap-2">
                  <span>CLUB RESTRICTED — LOCKED BY TOURNAMENT ADMINISTRATION</span>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-rose-500/40 text-white font-bold">Read Only</span>
                </strong>
                <p className="text-rose-200/90 text-xs mt-0.5">
                  Your team has been locked by tournament administration. Player registrations, roster edits, and lineup submissions are currently suspended.
                </p>
              </div>
            </div>
            <span className="shrink-0 px-3.5 py-1.5 rounded-full bg-rose-500/30 border border-rose-400/50 text-[11px] font-mono font-bold text-rose-200">
              OPERATIONS SUSPENDED
            </span>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. DASHBOARD HEADER & CLUB IDENTITY */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-30 bg-[#0E1118]/95 backdrop-blur-md border-b border-[#232838] px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Club Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#141824] border border-[#2A3146] p-1 flex items-center justify-center shadow-lg overflow-hidden shrink-0">
              {team.logo ? (
                <img src={team.logo} alt={team.name} className="w-full h-full object-contain rounded-xl" />
              ) : (
                <Shield className="w-6 h-6 text-[#00E676]" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display font-black text-white text-base sm:text-lg tracking-tight truncate">
                  {team.name || 'Team Academy'}
                </h1>
                <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30">
                  {team.shortCode || 'CLUB'}
                </span>
                
                {/* Verification Badge */}
                {isTeamLocked ? (
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1 animate-pulse">
                    <Lock className="w-3 h-3 text-rose-400" />
                    <span>Locked Club</span>
                  </span>
                ) : isApproved ? (
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>Approved Club</span>
                  </span>
                ) : isRejected ? (
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 flex items-center gap-1">
                    <XCircle className="w-3 h-3 text-rose-400" />
                    <span>Rejected</span>
                  </span>
                ) : (
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1 animate-pulse">
                    <Clock className="w-3 h-3 text-amber-400" />
                    <span>Under Review</span>
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                <span className="text-slate-300 font-semibold">{user.name || 'Manager'}</span>
                <span>•</span>
                <span className="text-[11px] text-[#00E676] font-mono">
                  {isApproved ? 'Accredited Team Manager Clearance' : 'Registration Pending Review'}
                </span>
              </div>
            </div>
          </div>

          {/* Header Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setShowGuideModal(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#00E676]/10 hover:bg-[#00E676]/20 text-[#00E676] border border-[#00E676]/30 text-xs font-bold transition-all cursor-pointer shadow-sm relative shrink-0"
              title="Open Team Manager Guide & Instructions"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="inline sm:hidden">Guide</span>
              <span className="hidden sm:inline">Manager Guide</span>
              {squad.length < 11 && (
                <span className="w-2 h-2 rounded-full bg-[#00E676] animate-ping" />
              )}
            </button>

            {isAdminImpersonating && (
              <button
                onClick={handleReturnToAdmin}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 text-xs font-bold transition-all cursor-pointer shadow-sm"
                title="Switch back to League Admin Console"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">Back to Admin</span>
              </button>
            )}

            <button
              onClick={() => loadTeamData(true)}
              disabled={refreshing}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-colors"
              title="Refresh Dashboard Data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#00E676]' : ''}`} />
            </button>

            {onOpenPublicMatches && (
              <button
                onClick={onOpenPublicMatches}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs font-bold transition-colors"
              >
                <Activity className="w-3.5 h-3.5 text-[#00E676]" />
                <span>Live Matches</span>
              </button>
            )}

            {onLogout && (
              <button
                onClick={onLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold transition-colors cursor-pointer"
                title="Sign Out of Club Account"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>

        </div>

        {/* Desktop Tab Switcher */}
        <div className="max-w-7xl mx-auto hidden lg:flex items-center gap-1 mt-3 pt-3 border-t border-white/5">
          {[
            { id: 'overview', label: 'Overview', icon: Trophy },
            { id: 'squad', label: `Squad Roster (${squad.length}/${maxSquadSize})`, icon: Users },
            { id: 'lineup', label: 'Matchday Lineup', icon: Shirt },
            { id: 'matches', label: 'Fixtures & Results', icon: Calendar },
            { id: 'settings', label: 'Club Identity & Settings', icon: Palette }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#00E676] text-black shadow-md shadow-[#00E676]/20 font-black'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Floating Feedback Banner */}
      {feedback.text && (
        <div className="fixed top-20 right-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className={`px-4 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2.5 border ${
            feedback.type === 'error'
              ? 'bg-rose-950 text-rose-200 border-rose-500'
              : 'bg-emerald-950 text-emerald-200 border-emerald-500'
          }`}>
            {feedback.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-400" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            <span>{feedback.text}</span>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Verification Status Notification Banners */}
        {isPending && (
          <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-[#121622] border border-amber-500/40 text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl shadow-amber-500/5 animate-in fade-in duration-300">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0 text-amber-400 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    ACCREDITATION UNDER REVIEW
                  </span>
                  <span className="text-xs font-bold text-white">Administrator Verification Required</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
                  Your team registration is currently under review by league officials. You will be notified via email once approved so you can begin registering your squad.
                </p>
              </div>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-black/40 border border-amber-500/30 text-amber-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Squad Registration Locked</span>
              </span>
            </div>
          </div>
        )}

        {isRejected && (
          <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-rose-500/15 via-rose-500/10 to-[#121622] border border-rose-500/40 text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl shadow-rose-500/5 animate-in fade-in duration-300">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0 text-rose-400 mt-0.5">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    REGISTRATION ACTION REQUIRED
                  </span>
                  <span className="text-xs font-bold text-white">Team Verification Not Approved</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
                  {team.rejectionReason ? `Reason: ${team.rejectionReason}` : 'Your team registration details did not meet the official tournament accreditation guidelines.'}
                </p>
              </div>
            </div>
            <div className="shrink-0 flex flex-wrap items-center gap-2">
              <button
                onClick={() => setActiveTab('settings')}
                className="px-3.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 text-xs font-bold transition-all cursor-pointer"
              >
                Update Team Credentials
              </button>
              <a
                href="mailto:tournaments@skoutedyouthleague.com?subject=Team%20Verification%20Review%20Inquiry"
                className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-bold transition-all cursor-pointer"
              >
                Contact Support
              </a>
            </div>
          </div>
        )}

        {/* Transfer Window Live Active Banner */}
        {isTransferWindowOpen && isApproved && (
          <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-[#00E676]/20 via-[#0C1A14] to-[#0A0D14] border border-[#00E676]/50 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl shadow-[#00E676]/10 animate-in fade-in duration-300">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-[#00E676]/20 border border-[#00E676]/40 flex items-center justify-center shrink-0 text-[#00E676] mt-0.5">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-[#00E676] text-black font-extrabold flex items-center gap-1.5 shadow-md shadow-[#00E676]/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-black animate-ping" />
                    <span>Transfer Window OPEN</span>
                  </span>
                  <span className="text-xs font-bold text-white">Official Mid-Season Registration Window</span>
                  {leagueSettings?.transferWindowClosesAt && (
                    <span className="text-[10px] font-mono text-slate-300 bg-white/10 px-2 py-0.5 rounded-full">
                      Closes: {new Date(leagueSettings.transferWindowClosesAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
                  Squad additions are unlocked for all accredited clubs. Register new signings up to the <strong className="text-white font-bold">35-player maximum</strong> ({Math.max(0, maxSquadSize - squad.length)} slots remaining) before the window closes.
                </p>
              </div>
            </div>
            <div className="shrink-0 flex items-center gap-3">
              <div className="text-right font-mono text-xs hidden sm:block">
                <div className="text-slate-400 text-[10px] uppercase">Roster Slots</div>
                <div className="text-[#00E676] font-bold">{squad.length} / {maxSquadSize} Registered</div>
              </div>
              <button
                onClick={() => {
                  setActiveTab('squad');
                  setShowAddPlayerModal(true);
                }}
                disabled={squad.length >= maxSquadSize}
                className="btn-primary px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-[#00E676]/20 cursor-pointer disabled:opacity-50"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Signing</span>
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="py-24 text-center space-y-3">
            <Loader2 className="w-10 h-10 animate-spin text-[#00E676] mx-auto opacity-70" />
            <p className="text-xs text-slate-400 font-mono uppercase tracking-wider">
              Loading Team Manager Command Center...
            </p>
          </div>
        ) : (
          <>
            {/* ========================================================= */}
            {/* VIEW 1: OVERVIEW & NEXT MATCH HUB */}
            {/* ========================================================= */}
            {activeTab === 'overview' && (
              <div className="space-y-6">

                {/* Manager Quick-Start & Action Guide Card */}
                <div className="rounded-3xl border border-[#232838] bg-gradient-to-br from-[#121622] via-[#0E121B] to-[#0A0D14] p-5 sm:p-6 shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-80 h-80 bg-[#00E676]/5 rounded-full blur-3xl pointer-events-none" />

                  {/* Top Bar of the Card */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676] shadow-lg shadow-[#00E676]/10 shrink-0">
                        <Sparkles className="w-5 h-5 text-[#00E676]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display font-black text-white text-base tracking-tight">
                            Manager Action Guide & Checklist
                          </h3>
                          <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border ${
                            completedStepsCount === 4
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                              : 'bg-[#00E676]/15 text-[#00E676] border-[#00E676]/30'
                          }`}>
                            {completedStepsCount} of 4 Ready ({Math.round((completedStepsCount / 4) * 100)}%)
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {squad.length < 11
                            ? 'Action required: Register your players and prepare your matchday lineup.'
                            : 'Follow these 4 essential steps to manage your squad, fixtures, and starting XI.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <button
                        onClick={() => setShowGuideModal(true)}
                        className="px-3 py-1.5 rounded-xl bg-[#00E676]/10 hover:bg-[#00E676]/20 text-[#00E676] border border-[#00E676]/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                        title="Open detailed guide with instructions and rules"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>View Instructions</span>
                      </button>

                      <button
                        onClick={toggleGuideMinimized}
                        className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 text-xs transition-colors cursor-pointer"
                        title={guideMinimized ? "Expand Checklist" : "Minimize Checklist"}
                      >
                        {guideMinimized ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Expandable Step Items */}
                  {!guideMinimized && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5 pt-4 border-t border-white/5 relative z-10 animate-in fade-in duration-200">
                      
                      {/* Step 1: Register Squad Players */}
                      <div className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                        squad.length >= 11
                          ? 'bg-[#0B1017] border-emerald-500/20'
                          : 'bg-[#151B28] border-amber-500/40 shadow-lg shadow-amber-500/5'
                      }`}>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="w-6 h-6 rounded-full bg-white/10 text-white font-mono text-xs font-bold flex items-center justify-center">
                              1
                            </span>
                            {squad.length >= 11 ? (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Ready ({squad.length})</span>
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold animate-pulse">
                                Step 1 Needed
                              </span>
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-xs">1. Register Squad</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                              {squad.length === 0
                                ? 'Add at least 11 players with names, jersey numbers, and photos.'
                                : squad.length < 11
                                ? `${squad.length}/11 players registered. Need ${11 - squad.length} more.`
                                : `${squad.length} players registered (up to 35 max).`}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            setActiveTab('squad');
                            if (squad.length < maxSquadSize) setShowAddPlayerModal(true);
                          }}
                          className={`mt-3 w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            squad.length >= 11
                              ? 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                              : 'bg-[#00E676] hover:bg-[#00c864] text-black font-black shadow-md shadow-[#00E676]/20'
                          }`}
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{squad.length === 0 ? '+ Register First Player' : squad.length < 11 ? '+ Add Players' : 'Manage Squad'}</span>
                        </button>
                      </div>

                      {/* Step 2: Prepare Starting 11 Lineup */}
                      <div className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                        nextMatch?.isLineupSubmitted
                          ? 'bg-[#0B1017] border-emerald-500/20'
                          : squad.length < 11
                          ? 'bg-[#0E121B] border-white/5 opacity-70'
                          : 'bg-[#151B28] border-amber-500/40 shadow-lg shadow-amber-500/5'
                      }`}>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="w-6 h-6 rounded-full bg-white/10 text-white font-mono text-xs font-bold flex items-center justify-center">
                              2
                            </span>
                            {nextMatch?.isLineupSubmitted ? (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Submitted</span>
                              </span>
                            ) : squad.length < 11 ? (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-400 font-bold">
                                Locked
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold animate-pulse">
                                Step 2 Needed
                              </span>
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-xs">2. Set Starting 11</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                              {squad.length < 11
                                ? 'Unlock by registering at least 11 players first.'
                                : nextMatch?.isLineupSubmitted
                                ? 'Lineup locked in and submitted to officials.'
                                : 'Choose formation, starting 11 players, and Captain (C).'}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            if (squad.length < 11) {
                              notify('Register at least 11 players before preparing lineup.', 'error');
                              setActiveTab('squad');
                              setShowAddPlayerModal(true);
                              return;
                            }
                            if (nextMatch) setSelectedFixtureId(nextMatch._id);
                            setActiveTab('lineup');
                          }}
                          disabled={squad.length < 11}
                          className={`mt-3 w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed ${
                            nextMatch?.isLineupSubmitted
                              ? 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                              : squad.length < 11
                              ? 'bg-white/5 text-slate-500 border border-white/5'
                              : 'bg-[#00E676] hover:bg-[#00c864] text-black font-black shadow-md shadow-[#00E676]/20'
                          }`}
                        >
                          <Shirt className="w-3.5 h-3.5" />
                          <span>{nextMatch?.isLineupSubmitted ? 'Review Starting XI' : 'Pick Starting 11'}</span>
                        </button>
                      </div>

                      {/* Step 3: Match Schedule & Dates */}
                      <div className="p-4 rounded-2xl bg-[#0B1017] border border-white/5 flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="w-6 h-6 rounded-full bg-white/10 text-white font-mono text-xs font-bold flex items-center justify-center">
                              3
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-bold">
                              Schedule
                            </span>
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-xs">3. Match Schedule</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                              {nextMatch
                                ? `${nextMatch.date} (${nextMatch.time}) vs ${nextMatch.opponent?.shortCode || 'Opponent'}`
                                : 'Track all league match dates, kickoffs, and venues.'}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => setActiveTab('matches')}
                          className="mt-3 w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          <span>View Fixtures</span>
                        </button>
                      </div>

                      {/* Step 4: Kit Colors & Home Ground */}
                      <div className="p-4 rounded-2xl bg-[#0B1017] border border-white/5 flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="w-6 h-6 rounded-full bg-white/10 text-white font-mono text-xs font-bold flex items-center justify-center">
                              4
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-bold">
                              Identity
                            </span>
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-xs">4. Kit & Colors</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                              Verify your official jersey colors and venue to prevent kit clashes on matchday.
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => setActiveTab('settings')}
                          className="mt-3 w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Palette className="w-3.5 h-3.5" />
                          <span>Kit Settings</span>
                        </button>
                      </div>

                    </div>
                  )}
                </div>
                
                {/* Next Match Hero Card */}
                {nextMatch ? (
                  <div className="relative rounded-3xl overflow-hidden border border-[#232838] bg-gradient-to-br from-[#121622] via-[#0E121B] to-[#0A0D14] p-6 sm:p-8 shadow-2xl">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-[#00E676]/5 rounded-full blur-3xl pointer-events-none"></div>

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                      
                      {/* Left: Match Info & Opponent */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30">
                            NEXT OFFICIAL FIXTURE
                          </span>
                          <span className="text-xs font-mono text-slate-400">
                            {nextMatch.round || 'Tournament Stage'}
                          </span>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-center sm:text-left">
                            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                              Opponent
                            </div>
                            <div className="text-xl sm:text-2xl font-display font-black text-white mt-0.5 flex items-center gap-2">
                              <span>{nextMatch.opponent?.name || 'Upcoming Opponent'}</span>
                              <span className="text-xs font-mono text-[#00E676]">
                                ({nextMatch.opponent?.shortCode || 'FC'})
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 font-mono pt-1">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{nextMatch.date || (nextMatch.status === 'POSTPONED' ? 'Outstanding (Date TBD)' : 'Date TBD')}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{nextMatch.time || 'TBD'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-300">
                            <span>📍 {nextMatch.venue || 'National Stadium Pitch'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Countdown Clock & Lineup Submission Status */}
                      <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 border-t lg:border-t-0 pt-4 lg:pt-0 border-white/5">
                        
                        {/* Countdown to Kickoff */}
                        {nextMatchCountdown && (
                          <div className="space-y-1 text-left lg:text-right">
                            <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold">
                              Countdown to Kickoff
                            </div>
                            <div className="flex items-center gap-2 font-mono">
                              <div className="bg-[#171B26] border border-white/10 px-2.5 py-1.5 rounded-xl text-center min-w-[46px]">
                                <div className="text-lg font-black text-white">{String(nextMatchCountdown.days).padStart(2, '0')}</div>
                                <div className="text-[9px] text-slate-500 uppercase">Days</div>
                              </div>
                              <span className="text-slate-600 font-bold">:</span>
                              <div className="bg-[#171B26] border border-white/10 px-2.5 py-1.5 rounded-xl text-center min-w-[46px]">
                                <div className="text-lg font-black text-white">{String(nextMatchCountdown.hours).padStart(2, '0')}</div>
                                <div className="text-[9px] text-slate-500 uppercase">Hours</div>
                              </div>
                              <span className="text-slate-600 font-bold">:</span>
                              <div className="bg-[#171B26] border border-white/10 px-2.5 py-1.5 rounded-xl text-center min-w-[46px]">
                                <div className="text-lg font-black text-white">{String(nextMatchCountdown.minutes).padStart(2, '0')}</div>
                                <div className="text-[9px] text-slate-500 uppercase">Mins</div>
                              </div>
                              <span className="text-slate-600 font-bold">:</span>
                              <div className="bg-[#171B26] border border-white/10 px-2.5 py-1.5 rounded-xl text-center min-w-[46px]">
                                <div className="text-lg font-black text-[#00E676]">{String(nextMatchCountdown.seconds).padStart(2, '0')}</div>
                                <div className="text-[9px] text-slate-500 uppercase">Secs</div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Status Chip & CTA */}
                        <div className="flex items-center gap-3">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold border ${
                            nextMatch.isLineupSubmitted
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                              : nextMatch.lineupStatus === 'Late / Unsubmitted'
                              ? 'bg-rose-500/15 text-rose-400 border-rose-500/30 animate-pulse'
                              : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          }`}>
                            {nextMatch.isLineupSubmitted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                            <span>Lineup: {nextMatch.lineupStatus}</span>
                          </span>

                          <button
                            onClick={() => {
                              setSelectedFixtureId(nextMatch._id);
                              setActiveTab('lineup');
                            }}
                            className="btn-primary px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-[#00E676]/20 flex items-center gap-1.5"
                          >
                            <span>{nextMatch.isLineupSubmitted ? 'Review Starting XI' : 'Prepare Lineup'}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                      </div>

                    </div>
                  </div>
                ) : (
                  <div className="p-8 rounded-3xl bg-[#121622] border border-[#232838] text-center space-y-3">
                    <Trophy className="w-10 h-10 text-slate-500 mx-auto opacity-40" />
                    <h3 className="font-display font-black text-white text-base">No Active Upcoming Matches</h3>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Tournament fixtures are being scheduled by the league committee. Check back soon for your matchday notifications.
                    </p>
                  </div>
                )}

                {/* Grid: Squad Capacity & League Snapshot */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  
                  {/* Squad Capacity Card */}
                  <div className="rounded-3xl bg-[#121622] border border-[#232838] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#00E676]" />
                        <h4 className="font-extrabold text-sm text-white">Squad Roster</h4>
                      </div>
                      <span className={`text-xs font-mono font-bold ${
                        squad.length >= maxSquadSize ? 'text-rose-400' : squad.length >= 30 ? 'text-amber-400' : 'text-[#00E676]'
                      }`}>
                        {squad.length} / {maxSquadSize}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="w-full h-2.5 rounded-full bg-[#1A1F2E] overflow-hidden border border-white/5">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            squad.length >= maxSquadSize ? 'bg-rose-500' : squad.length >= 30 ? 'bg-amber-400' : 'bg-[#00E676]'
                          }`}
                          style={{ width: `${Math.min(100, Math.round((squad.length / maxSquadSize) * 100))}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>{Math.max(0, maxSquadSize - squad.length)} slots remaining</span>
                        <span>{Math.round((squad.length / maxSquadSize) * 100)}% Filled</span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        if (!isApproved) {
                          notify('Locked: Awaiting Admin Verification. Player registration unlocks once league officials approve your club.', 'error');
                          return;
                        }
                        if (isRegistrationClosed) {
                          notify('Player registration is locked. The transfer window will open immediately after Leg 1 concludes.', 'error');
                          return;
                        }
                        if (squad.length >= maxSquadSize) {
                          notify('Squad capacity reached. Maximum allowed is 35 players.', 'error');
                          return;
                        }
                        setActiveTab('squad');
                        setShowAddPlayerModal(true);
                      }}
                      disabled={!isApproved || isRegistrationClosed || squad.length >= maxSquadSize}
                      title={
                        !isApproved
                          ? 'Locked: Awaiting Admin Verification'
                          : isRegistrationClosed
                          ? 'Player registration is locked. The transfer window will open immediately after Leg 1 concludes.'
                          : squad.length >= maxSquadSize
                          ? 'Squad capacity reached. Maximum allowed is 35 players.'
                          : 'Register New Player'
                      }
                      className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        !isApproved || isRegistrationClosed || squad.length >= maxSquadSize
                          ? 'bg-white/5 text-slate-400 border border-white/10 cursor-not-allowed'
                          : 'bg-white/5 hover:bg-white/10 text-white border border-white/10 cursor-pointer'
                      }`}
                    >
                      {!isApproved ? (
                        <>
                          <Lock className="w-3.5 h-3.5 text-amber-400" />
                          <span>Locked: Awaiting Admin Verification</span>
                        </>
                      ) : isRegistrationClosed ? (
                        <>
                          <Lock className="w-3.5 h-3.5 text-slate-400" />
                          <span>Registration Locked (Mid-Season Break Pending)</span>
                        </>
                      ) : squad.length >= maxSquadSize ? (
                        <>
                          <Users className="w-3.5 h-3.5 text-rose-400" />
                          <span>Squad Full ({maxSquadSize}/{maxSquadSize})</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5 text-[#00E676]" />
                          <span>Register New Player</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* League Standing Summary */}
                  <div className="rounded-3xl bg-[#121622] border border-[#232838] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-amber-400" />
                        <h4 className="font-extrabold text-sm text-white">Tournament Record</h4>
                      </div>
                      <span className="text-xs font-mono font-black text-amber-400">
                        {team.stats?.points || 0} PTS
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="p-2 rounded-xl bg-[#090B10] border border-white/5">
                        <div className="text-[10px] text-slate-500 uppercase font-bold">P</div>
                        <div className="text-sm font-mono font-black text-white">{team.stats?.played || 0}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-[#090B10] border border-white/5">
                        <div className="text-[10px] text-slate-500 uppercase font-bold">W</div>
                        <div className="text-sm font-mono font-black text-emerald-400">{team.stats?.won || 0}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-[#090B10] border border-white/5">
                        <div className="text-[10px] text-slate-500 uppercase font-bold">D</div>
                        <div className="text-sm font-mono font-black text-slate-300">{team.stats?.drawn || 0}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-[#090B10] border border-white/5">
                        <div className="text-[10px] text-slate-500 uppercase font-bold">L</div>
                        <div className="text-sm font-mono font-black text-rose-400">{team.stats?.lost || 0}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                      <span>GD: {(team.stats?.goalDifference || 0) > 0 ? `+${team.stats?.goalDifference}` : team.stats?.goalDifference || 0}</span>
                      <span>Goals: {team.stats?.goalsFor || 0}F / {team.stats?.goalsAgainst || 0}A</span>
                    </div>
                  </div>

                  {/* Club Colors & Ground */}
                  <div className="rounded-3xl bg-[#121622] border border-[#232838] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Palette className="w-4 h-4 text-blue-400" />
                        <h4 className="font-extrabold text-sm text-white">Kit & Ground</h4>
                      </div>
                      <button
                        onClick={() => setActiveTab('settings')}
                        className="text-[11px] text-[#00E676] hover:underline font-mono"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between p-2 rounded-xl bg-[#090B10] border border-white/5">
                        <span className="text-slate-400">Home Kit Color</span>
                        <div className="flex items-center gap-2 font-mono">
                          <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: team.homeKitColor || '#00E676' }}></span>
                          <span className="text-white uppercase">{team.homeKitColor || '#00E676'}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-2 rounded-xl bg-[#090B10] border border-white/5">
                        <span className="text-slate-400">Away Kit Color</span>
                        <div className="flex items-center gap-2 font-mono">
                          <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: team.awayKitColor || '#3B82F6' }}></span>
                          <span className="text-white uppercase">{team.awayKitColor || '#3B82F6'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 truncate">
                      📍 {team.homeGround || 'National Stadium Pitch'}
                    </div>
                  </div>

                </div>

              </div>
            )}

            {/* ========================================================= */}
            {/* VIEW 2: SQUAD MANAGEMENT (ROSTER) */}
            {/* ========================================================= */}
            {activeTab === 'squad' && (
              <div className="space-y-5">

                {/* 1. Transfer Window Status & Lock Banners */}
                {isRegistrationClosed && (
                  <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-amber-500/10 via-[#121622] to-[#121622] border border-amber-500/30 text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0 text-amber-400 mt-0.5">
                        <Lock className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            REGISTRATION CUTOFF ACTIVE
                          </span>
                          <span className="text-xs font-bold text-white">Player Registration Locked</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
                          Player registration is locked. The transfer window will open immediately after Leg 1 concludes.
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                      <span className="text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-black/40 border border-amber-500/30 text-amber-300 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Awaiting Matchday 11</span>
                      </span>
                    </div>
                  </div>
                )}

                {isTransferWindowOpen && (
                  <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-[#00E676]/15 via-[#0C1A14] to-[#0A0D14] border border-[#00E676]/40 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl shadow-[#00E676]/10 animate-in fade-in duration-300">
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-2xl bg-[#00E676]/20 border border-[#00E676]/40 flex items-center justify-center shrink-0 text-[#00E676] mt-0.5">
                        <Sparkles className="w-5 h-5 animate-pulse" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-[#00E676] text-black font-extrabold flex items-center gap-1.5 shadow-md shadow-[#00E676]/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-black animate-ping" />
                            <span>Transfer Window OPEN</span>
                          </span>
                          <span className="text-xs font-bold text-white">
                            {Math.max(0, maxSquadSize - squad.length)} Open Slots Remaining (up to {maxSquadSize})
                          </span>
                          {leagueSettings?.transferWindowClosesAt && (
                            <span className="text-[10px] font-mono text-slate-300 bg-white/10 px-2 py-0.5 rounded-full">
                              Closes: {new Date(leagueSettings.transferWindowClosesAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
                          The official mid-season transfer window is active! Registered clubs can recruit new talent or release players to finalize rosters before Leg 2 begins.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Prominent Squad Counter Badge & Capacity Bar Card */}
                <div className="rounded-3xl bg-[#121622] border border-[#232838] p-5 sm:p-6 shadow-xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-[#00E676]" />
                        <h3 className="font-extrabold text-base text-white">Official Squad Registration</h3>
                        {isTransferWindowOpen ? (
                          <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30 flex items-center gap-1 animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#00E676]" />
                            <span>Transfer Window OPEN</span>
                          </span>
                        ) : isRegistrationClosed ? (
                          <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                            <Lock className="w-3 h-3 text-amber-400" />
                            <span>Registration Locked</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            Registration Open
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Hard cap at <strong className="text-white">35 players</strong> per team. All registered players are eligible for official match selection.
                      </p>
                    </div>

                    {/* Prominent Squad Counter Badge */}
                    <div className="flex items-center gap-3 self-start sm:self-auto">
                      <div className={`px-4 py-2 rounded-2xl border font-mono flex items-center gap-2.5 shadow-lg ${
                        squad.length >= maxSquadSize
                          ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                          : squad.length >= 30
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                          : 'bg-[#00E676]/10 border-[#00E676]/30 text-[#00E676]'
                      }`}>
                        <div className="text-right">
                          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans font-bold">Roster Capacity</div>
                          <div className="text-base font-black">
                            {squad.length} / {maxSquadSize} Players Registered
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Visual 3-Color Capacity Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="w-full h-3 rounded-full bg-[#090B10] overflow-hidden border border-white/5 p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          squad.length >= maxSquadSize
                            ? 'bg-rose-500 shadow-md shadow-rose-500/40'
                            : squad.length >= 30
                            ? 'bg-amber-400 shadow-md shadow-amber-400/40'
                            : 'bg-[#00E676] shadow-md shadow-[#00E676]/40'
                        }`}
                        style={{ width: `${Math.min(100, Math.round((squad.length / maxSquadSize) * 100))}%` }}
                      ></div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                      <span>
                        {squad.length >= maxSquadSize ? (
                          <strong className="text-rose-400">Squad limit reached (0 slots remaining)</strong>
                        ) : (
                          <span><strong className="text-white">{Math.max(0, maxSquadSize - squad.length)}</strong> slots available for registration</span>
                        )}
                      </span>
                      <span>{Math.round((squad.length / maxSquadSize) * 100)}% Capacity</span>
                    </div>
                  </div>
                </div>

                {/* 3. Squad Action & Filter Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#121622] border border-[#232838] p-4 rounded-3xl">
                  
                  {/* Search and Position Filter */}
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search player or #number..."
                        value={squadSearch}
                        onChange={(e) => setSquadSearch(e.target.value)}
                        className="w-full bg-[#090B10] border border-[#232838] rounded-2xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00E676]"
                      />
                    </div>

                    <div className="flex items-center gap-1 bg-[#090B10] p-1 rounded-2xl border border-[#232838]">
                      {['All', 'GK', 'DEF', 'MID', 'FWD'].map(pos => (
                        <button
                          key={pos}
                          onClick={() => setSquadPositionFilter(pos)}
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                            squadPositionFilter === pos
                              ? 'bg-[#00E676] text-black font-black'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Register New Player Button */}
                  <button
                    onClick={() => {
                      if (!isApproved) {
                        notify('Locked: Awaiting Admin Verification. You will receive an email once approved.', 'error');
                        return;
                      }
                      if (isRegistrationClosed) {
                        notify('Player registration is locked. The transfer window will open immediately after Leg 1 concludes.', 'error');
                        return;
                      }
                      if (squad.length >= maxSquadSize) {
                        notify('Squad capacity reached. Maximum allowed is 35 players.', 'error');
                        return;
                      }
                      setShowAddPlayerModal(true);
                    }}
                    disabled={!isApproved || isRegistrationClosed || squad.length >= maxSquadSize}
                    title={
                      !isApproved
                        ? 'Locked: Awaiting Admin Verification'
                        : isRegistrationClosed
                        ? 'Player registration is locked. The transfer window will open immediately after Leg 1 concludes.'
                        : squad.length >= maxSquadSize
                        ? 'Squad capacity reached. Maximum allowed is 35 players.'
                        : `Register Player (${squad.length}/${maxSquadSize})`
                    }
                    className={`px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all ${
                      !isApproved
                        ? 'bg-amber-500/15 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-not-allowed shadow-amber-500/5'
                        : isRegistrationClosed
                        ? 'bg-white/5 text-slate-400 border border-white/10 cursor-not-allowed'
                        : squad.length >= maxSquadSize
                        ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30 cursor-not-allowed'
                        : 'btn-primary shadow-[#00E676]/20'
                    }`}
                  >
                    {!isApproved ? (
                      <>
                        <Lock className="w-4 h-4 text-amber-400" />
                        <span>Locked: Awaiting Admin Verification</span>
                      </>
                    ) : isRegistrationClosed ? (
                      <>
                        <Lock className="w-4 h-4 text-slate-400" />
                        <span>Registration Locked</span>
                      </>
                    ) : squad.length >= maxSquadSize ? (
                      <>
                        <Users className="w-4 h-4 text-rose-400" />
                        <span>Squad Capacity Reached (35/35)</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>Register Player ({squad.length}/{maxSquadSize})</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Roster Cards List */}
                {filteredSquad.length === 0 ? (
                  squad.length === 0 ? (
                    <div className="rounded-3xl p-8 sm:p-10 bg-gradient-to-br from-[#121622] via-[#0E121B] to-[#0A0D14] border border-[#232838] text-center space-y-4 shadow-xl">
                      <div className="w-16 h-16 rounded-2xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676] mx-auto shadow-lg shadow-[#00E676]/10">
                        <UserPlus className="w-8 h-8" />
                      </div>
                      <div className="max-w-md mx-auto space-y-2">
                        <h4 className="font-display font-black text-white text-lg">
                          Your Squad Roster is Currently Empty
                        </h4>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          To participate in the championship and unlock the matchday lineup builder, you need to add your players. You need at least 11 players and can register up to {maxSquadSize}.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <button
                          onClick={() => {
                            if (!isApproved) {
                              notify('Locked: Awaiting Admin Verification. You will receive an email once approved.', 'error');
                              return;
                            }
                            if (isRegistrationClosed) {
                              notify('Player registration is locked. The transfer window will open immediately after Leg 1 concludes.', 'error');
                              return;
                            }
                            setShowAddPlayerModal(true);
                          }}
                          className="btn-primary px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#00E676]/20 cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>Register First Player</span>
                        </button>
                        <button
                          onClick={() => setShowGuideModal(true)}
                          className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <BookOpen className="w-4 h-4 text-[#00E676]" />
                          <span>How It Works Guide</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="py-20 text-center rounded-3xl bg-[#121622] border border-[#232838] space-y-3">
                      <Users className="w-10 h-10 text-slate-600 mx-auto" />
                      <h4 className="text-sm font-bold text-white">No players found</h4>
                      <p className="text-xs text-slate-400">
                        No players match your search filter. Try adjusting your search query or position filter.
                      </p>
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredSquad.map(player => {
                      const isEligible = player.status === 'Eligible' && player.isEligible !== false;
                      const role = player.role || 'Squad Player';

                      return (
                        <div
                          key={player._id}
                          className="rounded-2xl bg-[#121622] hover:bg-[#161B2A] border border-[#232838] hover:border-[#00E676]/40 p-4 transition-all duration-200 flex flex-col justify-between gap-3 group relative"
                        >
                          <div className="flex items-start justify-between gap-3">
                            
                            {/* Photo & Number */}
                            <div className="relative shrink-0">
                              <div className="w-14 h-14 rounded-2xl bg-[#171B26] border border-white/10 p-0.5 overflow-hidden flex items-center justify-center">
                                {player.photo ? (
                                  <img src={player.photo} alt={player.firstName} className="w-full h-full object-cover rounded-xl" />
                                ) : (
                                  <span className="font-mono font-black text-sm text-[#00E676]">#{player.jerseyNumber}</span>
                                )}
                              </div>
                              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-[#00E676] text-black font-mono font-black text-[11px] flex items-center justify-center shadow">
                                #{player.jerseyNumber}
                              </span>
                            </div>

                            {/* Name, Position, Role */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {role === 'Captain' && (
                                  <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-amber-400 text-black uppercase">
                                    👑 Captain
                                  </span>
                                )}
                                {role === 'Vice Captain' && (
                                  <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-cyan-400 text-black uppercase">
                                    VC
                                  </span>
                                )}
                                <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border font-mono ${
                                  player.position === 'GK'
                                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                    : player.position === 'DEF'
                                    ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                                    : player.position === 'MID'
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                    : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                                }`}>
                                  {player.position}
                                </span>
                              </div>

                              <h4
                                onClick={() => setSelectedPlayerForDossier(player)}
                                className="font-extrabold text-sm text-white truncate mt-1 group-hover:text-[#00E676] transition-colors cursor-pointer"
                                title="Click to view full player details"
                              >
                                {player.firstName} {player.lastName}
                              </h4>

                              <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                                <span>Age: {player.age || 18}</span>
                                <span>•</span>
                                <span>{player.preferredFoot || 'Right'} Foot</span>
                              </div>
                            </div>

                            {/* Status Chip */}
                            <span className={`shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 border ${
                              isEligible
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                            }`}>
                              {isEligible ? 'Eligible' : 'Suspended'}
                            </span>
                          </div>

                          {/* Action Row */}
                          <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs">
                            <button
                              onClick={() => setSelectedPlayerForDossier(player)}
                              className="text-[11px] font-bold text-slate-400 hover:text-[#00E676] flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Dossier</span>
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingPlayer(player);
                                  setEditPlayerForm({
                                    firstName: player.firstName || '',
                                    lastName: player.lastName || '',
                                    jerseyNumber: player.jerseyNumber || '',
                                    position: player.position || 'MID',
                                    subPosition: player.subPosition || '',
                                    role: player.role || 'Squad Player',
                                    preferredFoot: player.preferredFoot || 'Right',
                                    age: player.age || 18,
                                    dateOfBirth: player.dateOfBirth || ''
                                  });
                                }}
                                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-colors cursor-pointer"
                                title="Edit Player Information"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => setDeletingPlayer(player)}
                                className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-colors cursor-pointer"
                                title="Remove from Roster"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            )}

            {/* ========================================================= */}
            {/* VIEW 3: MATCHDAY LINEUP SUBMISSION (INTERACTIVE PITCH) */}
            {/* ========================================================= */}
            {activeTab === 'lineup' && (
              <div className="space-y-6">

                {/* Manager Lineup Guidance / Squad Warning Banner */}
                {squad.length < 11 ? (
                  <div className="p-4 md:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                          Squad Size Incomplete ({squad.length} / 11 Players)
                        </h4>
                        <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                          Official league regulations require a minimum of 11 registered players before you can submit a starting lineup for any matchday. Please register your remaining players first.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setActiveTab('squad');
                          setShowAddPlayerModal(true);
                        }}
                        className="btn-primary px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Register Players</span>
                      </button>
                      <button
                        onClick={() => setShowGuideModal(true)}
                        className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#00E676]" />
                        <span>Lineup Guide</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 md:p-4 rounded-2xl bg-[#121622] border border-[#232838] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#00E676]/10 text-[#00E676] flex items-center justify-center shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <p className="text-xs text-slate-300">
                        <span className="font-bold text-white">How to build your Starting 11:</span> Select a formation, pick 11 starters on the tactical pitch, tap any starter to designate your matchday Captain <span className="text-amber-400 font-bold">(©)</span>, pick your bench, and tap <span className="text-[#00E676] font-bold">Lock In & Submit</span>.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowGuideModal(true)}
                      className="text-xs font-bold text-[#00E676] hover:underline shrink-0 flex items-center gap-1 px-2 py-1 cursor-pointer"
                    >
                      <span>Full Guide</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                
                {/* Match Selector & Lineup Meta */}
                <div className="bg-[#121622] border border-[#232838] p-5 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                  
                  {/* Select Upcoming Fixture */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Select Match to Prepare Lineup
                    </label>
                    <select
                      value={selectedFixtureId}
                      onChange={(e) => setSelectedFixtureId(e.target.value)}
                      className="bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-[#00E676]"
                    >
                      {fixtures.length === 0 ? (
                        <option value="">No scheduled fixtures available</option>
                      ) : (
                        fixtures.map(f => (
                          <option key={f._id} value={f._id}>
                            {f.date ? `${f.date} (${f.time || 'TBD'})` : (f.status === 'POSTPONED' ? 'OUTSTANDING (TBD)' : 'Date TBD')} vs {f.opponent?.name || 'Opponent'} • {f.lineupStatus}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  {/* Formation Selector */}
                  <div className="flex flex-wrap sm:flex-nowrap items-end gap-3 w-full sm:w-auto">
                    <div className="w-full sm:w-auto">
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Tactical Formation
                      </label>
                      <div className="flex rounded-xl bg-[#090B10] p-1 border border-[#232838] overflow-x-auto no-scrollbar">
                        {Object.keys(FORMATION_PRESETS).map(f => (
                          <button
                            key={f}
                            onClick={() => handleFormationChange(f)}
                            className={`flex-1 sm:flex-none px-3 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                              formation === f ? 'bg-[#00E676] text-black font-black' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => autoFillStartingXI(squad, formation)}
                      className="w-full sm:w-auto py-2 px-3 rounded-xl bg-[#00E676]/10 hover:bg-[#00E676]/20 text-[#00E676] border border-[#00E676]/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                      title="Auto-pick 11 starters and bench"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Auto-Fill XI</span>
                    </button>
                  </div>

                </div>

                {/* Tactical Pitch + Selection Split */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  
                  {/* Left Column: 2D Tactical Pitch Diagram */}
                  <div className="lg:col-span-7 bg-[#121622] border border-[#232838] rounded-3xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Shirt className="w-4 h-4 text-[#00E676]" />
                        <h4 className="font-extrabold text-sm text-white">Starting XI Pitch Layout ({formation})</h4>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#00E676]">
                        {startingXI.filter(s => s.playerId).length} / 11 Starters Assigned
                      </span>
                    </div>

                    {/* 2D Grass Pitch Box */}
                    <div className="football-pitch w-full h-[440px] relative rounded-2xl overflow-hidden select-none border-2 border-white/20 shadow-2xl">
                      <div className="absolute inset-0 pitch-stripes pointer-events-none opacity-50"></div>
                      <div className="absolute inset-2 border border-white/40 rounded-sm pointer-events-none"></div>
                      <div className="absolute top-1/2 left-2 right-2 h-0 border-t border-white/40 -translate-y-1/2 pointer-events-none"></div>
                      <div className="absolute top-1/2 left-1/2 w-24 h-24 border border-white/40 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
                      <div className="absolute top-2 left-1/2 -translate-x-1/2 w-48 h-20 border-b border-l border-r border-white/40 pointer-events-none"></div>
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-48 h-20 border-t border-l border-r border-white/40 pointer-events-none"></div>

                      {/* Render Starting XI slots on pitch */}
                      {startingXI.map((slot, index) => {
                        const playerObj = squad.find(p => p._id === slot.playerId);
                        const isCap = slot.playerId && slot.playerId === captainId;

                        return (
                          <div
                            key={index}
                            onClick={() => {
                              // Open player change/swap selector
                              setChangingSlotIndex(index);
                            }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer flex flex-col items-center group transition-transform duration-200 hover:scale-110 z-10"
                            style={{
                              left: `${slot.gridX}%`,
                              top: `${slot.gridY}%`
                            }}
                            title={playerObj ? `Click to change #${playerObj.jerseyNumber} ${playerObj.lastName} or swap position` : `Click to assign ${slot.position}`}
                          >
                            {playerObj ? (
                              <div
                                className="w-10 h-10 rounded-full border-2 border-white flex items-center justify-center font-black text-xs shadow-xl relative group-hover:ring-4 group-hover:ring-[#00E676]/50 transition-all"
                                style={{
                                  backgroundColor: slot.position === 'GK' ? '#FFB800' : (team.homeKitColor || '#00E676'),
                                  color: slot.position === 'GK' ? '#000000' : '#07120B'
                                }}
                              >
                                {playerObj.jerseyNumber || slot.position}
                                {isCap && (
                                  <span className="absolute -top-1.5 -right-1.5 bg-[#FFB800] text-black text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border border-black shadow">
                                    C
                                  </span>
                                )}
                                <span className="absolute -bottom-1 -right-1 bg-black/90 text-[#00E676] text-[8px] p-0.5 rounded-full border border-white/30 opacity-70 group-hover:opacity-100 transition-opacity">
                                  <ArrowRightLeft className="w-2.5 h-2.5" />
                                </span>
                              </div>
                            ) : (
                              <div className="w-10 h-10 rounded-full border-2 border-dashed border-[#00E676]/60 bg-[#00E676]/10 flex flex-col items-center justify-center font-bold text-[10px] text-[#00E676] shadow-lg group-hover:bg-[#00E676]/20 group-hover:border-[#00E676] transition-all">
                                <span>+</span>
                                <span className="text-[9px] font-mono leading-none">{slot.position}</span>
                              </div>
                            )}

                            <div className="mt-1 px-1.5 py-0.5 rounded bg-black/85 backdrop-blur-sm border border-white/20 text-[10px] font-semibold text-white tracking-tight whitespace-nowrap shadow max-w-[85px] truncate text-center flex items-center gap-1 group-hover:border-[#00E676]/50 transition-colors">
                              <span>{playerObj ? playerObj.lastName || playerObj.firstName : slot.position}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-[11px] text-slate-300 text-center font-mono flex items-center justify-center gap-1.5">
                      <ArrowRightLeft className="w-3.5 h-3.5 text-[#00E676]" />
                      <span>Click any position on the pitch or click <strong className="text-[#00E676]">"Change"</strong> in the list to substitute or swap players.</span>
                    </div>
                  </div>

                  {/* Right Column: Starters Checklist, Bench, and Lock-In Button */}
                  <div className="lg:col-span-5 space-y-4">
                    
                    {/* Starters List */}
                    <div className="bg-[#121622] border border-[#232838] rounded-3xl p-5 space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-white/5">
                        <h4 className="font-extrabold text-sm text-white">Starting 11 Players</h4>
                        <span className="text-[11px] font-mono text-[#00E676]">
                          {startingXI.filter(s => s.playerId).length}/11 Assigned
                        </span>
                      </div>

                      <div className="space-y-1.5 max-h-[250px] overflow-y-auto pr-1">
                        {startingXI.map((slot, idx) => {
                          const player = squad.find(p => p._id === slot.playerId);
                          const isCap = slot.playerId && slot.playerId === captainId;

                          return (
                            <div
                              key={idx}
                              className="p-2 rounded-xl bg-[#090B10] border border-white/5 flex items-center justify-between text-xs gap-2 hover:border-white/20 transition-colors"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-6 font-mono font-black text-center text-[#00E676]">
                                  #{player?.jerseyNumber || '-'}
                                </span>
                                <span className="text-white font-semibold truncate">
                                  {player ? `${player.firstName} ${player.lastName}` : <span className="text-amber-400 italic font-normal">Unassigned</span>}
                                </span>
                                <span className="text-[10px] font-mono text-slate-400 shrink-0">({slot.position})</span>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setChangingSlotIndex(idx)}
                                  className="px-2 py-1 rounded-lg bg-[#00E676]/10 hover:bg-[#00E676]/20 text-[#00E676] border border-[#00E676]/30 text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                                  title="Change / Swap Player"
                                >
                                  <ArrowRightLeft className="w-3 h-3" />
                                  <span>Change</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => player && setCaptainId(player._id)}
                                  disabled={!player}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-mono font-black transition-colors cursor-pointer disabled:opacity-30 ${
                                    isCap
                                      ? 'bg-[#FFB800] text-black shadow'
                                      : 'bg-white/5 text-slate-400 hover:text-white'
                                  }`}
                                  title={isCap ? 'Designated Captain' : 'Set as Captain'}
                                >
                                  {isCap ? '👑 CAPTAIN' : 'SET (C)'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Substitutes / Bench List (up to 7) */}
                    <div className="bg-[#121622] border border-[#232838] rounded-3xl p-5 space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-white/5">
                        <h4 className="font-extrabold text-sm text-white">Matchday Substitutes / Bench</h4>
                        <span className="text-[11px] font-mono text-slate-400">
                          {bench.length}/7 Max
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {squad
                          .filter(p => !startingXI.some(s => s.playerId === p._id) && p.isEligible !== false)
                          .map(player => {
                            const isBenchSelected = bench.some(b => b.playerId === player._id);

                            return (
                              <button
                                key={player._id}
                                type="button"
                                onClick={() => {
                                  if (isBenchSelected) {
                                    setBench(prev => prev.filter(b => b.playerId !== player._id));
                                  } else {
                                    if (bench.length >= 7) {
                                      notify('Maximum 7 substitutes allowed on bench', 'error');
                                      return;
                                    }
                                    setBench(prev => [...prev, { playerId: player._id, position: player.position }]);
                                  }
                                }}
                                className={`px-2.5 py-1 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                                  isBenchSelected
                                    ? 'bg-[#00E676]/15 text-[#00E676] border-[#00E676]/40 shadow-sm'
                                    : 'bg-white/5 text-slate-400 border-white/5 hover:border-white/20'
                                }`}
                              >
                                <span>#{player.jerseyNumber}</span>
                                <span>{player.lastName || player.firstName}</span>
                                {isBenchSelected && <Check className="w-3 h-3 text-[#00E676]" />}
                              </button>
                            );
                          })}
                      </div>
                    </div>

                    {/* Lock In Lineup CTA Button */}
                    <button
                      onClick={() => setShowLockConfirmModal(true)}
                      disabled={startingXI.filter(s => s.playerId).length !== 11 || !captainId}
                      className="w-full btn-primary py-3 rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl shadow-[#00E676]/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        {currentSelectedFixture?.isLocked || currentSelectedFixture?.myLineup?.isLocked
                          ? 'Update & Re-Submit Official Lineup'
                          : 'Lock In & Submit Official Lineup'}
                      </span>
                    </button>

                  </div>

                </div>

              </div>
            )}

            {/* ========================================================= */}
            {/* VIEW 4: FIXTURES & RESULTS HUB */}
            {/* ========================================================= */}
            {activeTab === 'matches' && (
              <div className="space-y-6">
                
                {fixtures.length === 0 ? (
                  <div className="py-20 text-center rounded-3xl bg-[#121622] border border-[#232838] space-y-3">
                    <Calendar className="w-10 h-10 text-slate-600 mx-auto" />
                    <h4 className="text-sm font-bold text-white">No matches scheduled yet</h4>
                    <p className="text-xs text-slate-400">
                      Match fixtures and pitch assignments will appear here once published by tournament officials.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {fixtures.map(fix => {
                      const isPast = fix.status === 'FT';
                      const isLive = ['1ST HALF', 'HT', '2ND HALF', 'PENS'].includes(fix.status);
                      const myScore = fix.isHome ? fix.score?.home : fix.score?.away;
                      const oppScore = fix.isHome ? fix.score?.away : fix.score?.home;

                      let matchResult = null;
                      if (isPast && myScore !== undefined && oppScore !== undefined) {
                        if (myScore > oppScore) matchResult = { label: 'WIN', color: 'bg-emerald-500 text-black' };
                        else if (myScore < oppScore) matchResult = { label: 'LOSS', color: 'bg-rose-500 text-white' };
                        else matchResult = { label: 'DRAW', color: 'bg-slate-400 text-black' };
                      }

                      return (
                        <div
                          key={fix._id}
                          className="rounded-3xl bg-[#121622] border border-[#232838] p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          {/* Left: Opponent & Venue */}
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              {matchResult && (
                                <span className={`text-[10px] font-black px-2 py-0.5 rounded font-mono ${matchResult.color}`}>
                                  {matchResult.label}
                                </span>
                              )}
                              {isLive && (
                                <span className="bg-[#FF4B4B] text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse font-mono">
                                  LIVE {fix.minute ? `${fix.minute}'` : ''}
                                </span>
                              )}
                              <span className="text-xs font-mono text-slate-400">
                                {fix.round || 'Tournament Match'} • {fix.isHome ? 'HOME' : 'AWAY'}
                              </span>
                            </div>

                            <div className="text-lg font-display font-black text-white flex items-center gap-2">
                              <span>vs {fix.opponent?.name || 'Opponent'}</span>
                              <span className="text-xs font-mono text-[#00E676]">
                                ({fix.opponent?.shortCode || 'FC'})
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono">
                              <span>{fix.date ? `📅 ${fix.date}` : (fix.status === 'POSTPONED' ? '⏳ Outstanding (Date TBD)' : '📅 Date TBD')}</span>
                              <span>⏱ {fix.time || 'TBD'}</span>
                              <span>📍 {fix.venue || 'Pitch 1'}</span>
                            </div>
                          </div>

                          {/* Center: Score or Lineup Status */}
                          <div className="text-left md:text-right space-y-1">
                            {isPast ? (
                              <div>
                                <div className="text-2xl font-mono font-black text-white">
                                  {fix.score?.home} - {fix.score?.away}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono">Full Time</div>
                              </div>
                            ) : (
                              <div>
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold border ${
                                  fix.isLocked
                                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                    : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                }`}>
                                  {fix.isLocked ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                                  <span>{fix.lineupStatus}</span>
                                </span>
                              </div>
                            )}

                            {!isPast && (
                              <button
                                onClick={() => {
                                  setSelectedFixtureId(fix._id);
                                  setActiveTab('lineup');
                                }}
                                className="text-xs text-[#00E676] hover:underline font-bold mt-1 block"
                              >
                                {fix.isLocked ? 'Modify / Edit Starting XI →' : 'Submit Starting XI →'}
                              </button>
                            )}
                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            )}

            {/* ========================================================= */}
            {/* VIEW 5: CLUB IDENTITY & PROFILE SETTINGS */}
            {/* ========================================================= */}
            {activeTab === 'settings' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Left Card: Team Profile, Crest, Kit Colors */}
                <div className="bg-[#121622] border border-[#232838] rounded-3xl p-6 space-y-5">
                  <div className="flex items-center gap-2 pb-3 border-b border-white/5">
                    <Palette className="w-4 h-4 text-[#00E676]" />
                    <h4 className="font-extrabold text-sm text-white">Club Visual Identity & Kit Colors</h4>
                  </div>

                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    
                    {/* Crest Upload */}
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Official Team Crest / Logo
                      </label>
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-[#090B10] border border-white/10 p-1 flex items-center justify-center shrink-0">
                          {crestPreview || team.logo ? (
                            <img src={crestPreview || team.logo} alt="Crest" className="w-full h-full object-contain rounded-xl" />
                          ) : (
                            <Shield className="w-8 h-8 text-slate-600" />
                          )}
                        </div>

                        <div className="flex-1">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (file) {
                                setCrestFile(file);
                                setCrestPreview(URL.createObjectURL(file));
                              }
                            }}
                            className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20"
                          />
                          <p className="text-[10px] text-slate-500 mt-1">Uploaded directly to Cloudinary media storage.</p>
                        </div>
                      </div>
                    </div>

                    {/* Kit Color Pickers */}
                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1">Home Kit Color</label>
                        <div className="flex items-center gap-2 bg-[#090B10] border border-[#232838] rounded-xl p-2">
                          <input
                            type="color"
                            value={profileForm.homeKitColor}
                            onChange={(e) => setProfileForm(prev => ({ ...prev, homeKitColor: e.target.value }))}
                            className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                          />
                          <span className="font-mono text-xs text-white uppercase">{profileForm.homeKitColor}</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1">Away Kit Color</label>
                        <div className="flex items-center gap-2 bg-[#090B10] border border-[#232838] rounded-xl p-2">
                          <input
                            type="color"
                            value={profileForm.awayKitColor}
                            onChange={(e) => setProfileForm(prev => ({ ...prev, awayKitColor: e.target.value }))}
                            className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                          />
                          <span className="font-mono text-xs text-white uppercase">{profileForm.awayKitColor}</span>
                        </div>
                      </div>
                    </div>

                    {/* Home Ground */}
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">Home Ground / Pitch</label>
                      <input
                        type="text"
                        value={profileForm.homeGround}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, homeGround: e.target.value }))}
                        className="w-full bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                      />
                    </div>

                    {/* Manager Contacts */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1">Manager Contact Name</label>
                        <input
                          type="text"
                          value={profileForm.managerName}
                          onChange={(e) => setProfileForm(prev => ({ ...prev, managerName: e.target.value }))}
                          className="w-full bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1">Manager Phone</label>
                        <input
                          type="tel"
                          value={profileForm.managerPhone}
                          onChange={(e) => setProfileForm(prev => ({ ...prev, managerPhone: e.target.value }))}
                          className="w-full bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-[#00E676]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="w-full btn-primary py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-lg shadow-[#00E676]/20 cursor-pointer disabled:opacity-50"
                    >
                      {profileSaving ? 'Saving Updates...' : 'Save Club Settings'}
                    </button>
                  </form>
                </div>

                {/* Right Card: Security & Password Reset */}
                <div className="bg-[#121622] border border-[#232838] rounded-3xl p-6 space-y-5">
                  <div className="flex items-center gap-2 pb-3 border-b border-white/5">
                    <KeyRound className="w-4 h-4 text-[#00E676]" />
                    <h4 className="font-extrabold text-sm text-white">Manager Security & Password</h4>
                  </div>

                  <form onSubmit={handleChangePassword} className="space-y-4">
                    {pwError && (
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                        <span>{pwError}</span>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">Current Password</label>
                      <input
                        type="password"
                        required
                        value={pwForm.currentPassword}
                        onChange={(e) => setPwForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                        className="w-full bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">New Password (Min. 6 chars)</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={pwForm.newPassword}
                        onChange={(e) => setPwForm(prev => ({ ...prev, newPassword: e.target.value }))}
                        className="w-full bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">Confirm New Password</label>
                      <input
                        type="password"
                        required
                        value={pwForm.confirmPassword}
                        onChange={(e) => setPwForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        className="w-full bg-[#090B10] border border-[#232838] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00E676]"
                      />
                    </div>

                    <p className="text-[11px] text-slate-500">
                      An official confirmation email will be dispatched via Resend SDK upon password update.
                    </p>

                    <button
                      type="submit"
                      disabled={pwLoading}
                      className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {pwLoading ? 'Updating Password...' : 'Update Password'}
                    </button>
                  </form>
                </div>

              </div>
            )}

          </>
        )}

      </main>

      {/* ========================================================= */}
      {/* 3. MOBILE BOTTOM NAVIGATION (4 TABS) */}
      {/* ========================================================= */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0E1118]/95 backdrop-blur-md border-t border-[#232838] px-2 py-2 flex items-center justify-around">
        {[
          { id: 'overview', label: 'Overview', icon: Trophy },
          { id: 'squad', label: 'Squad', icon: Users },
          { id: 'lineup', label: 'Lineup', icon: Shirt },
          { id: 'matches', label: 'Matches', icon: Calendar },
          { id: 'settings', label: 'Settings', icon: Palette }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer ${
                isActive ? 'text-[#00E676]' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] font-bold tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ========================================================= */}
      {/* MODAL 1: ADD SQUAD PLAYER MODAL */}
      {/* ========================================================= */}
      <PlayerFormModal
        isOpen={showAddPlayerModal}
        mode="add"
        team={team}
        existingSquad={squad}
        onClose={() => setShowAddPlayerModal(false)}
        onSubmit={handleAddPlayerSubmit}
        isSubmitting={addPlayerLoading}
      />

      {/* ========================================================= */}
      {/* MODAL 2: QUICK EDIT PLAYER MODAL */}
      {/* ========================================================= */}
      <PlayerFormModal
        isOpen={Boolean(editingPlayer)}
        mode="edit"
        player={editingPlayer}
        team={team}
        existingSquad={squad}
        onClose={() => setEditingPlayer(null)}
        onSubmit={handleSaveEditPlayer}
        isSubmitting={editPlayerLoading}
      />

      {/* ========================================================= */}
      {/* MODAL 3: DELETE CONFIRMATION MODAL */}
      {/* ========================================================= */}
      {deletingPlayer && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#121622] border border-[#232838] w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h4 className="font-extrabold text-sm text-white">Remove Player from Roster?</h4>
              <p className="text-xs text-slate-400">
                Are you sure you want to remove <strong className="text-white">#{deletingPlayer.jerseyNumber} {deletingPlayer.firstName} {deletingPlayer.lastName}</strong>? This action cannot be undone before tournament accreditation locks.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingPlayer(null)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletePlayer}
                disabled={deleteLoading}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-900/40"
              >
                {deleteLoading ? 'Removing...' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: LOCK-IN LINEUP CONFIRMATION MODAL */}
      {/* ========================================================= */}
      {showLockConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#121622] border border-[#232838] w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676] shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-white">Lock In Official Matchday Lineup</h4>
                <p className="text-xs text-slate-400">Confirmation for Referee & Match Commissioner</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#090B10] border border-white/5 space-y-2 text-xs font-mono">
              <div className="flex justify-between text-slate-300">
                <span>Formation:</span>
                <span className="text-[#00E676] font-bold">{formation}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Starting XI:</span>
                <span className="text-white font-bold">11 Players</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Designated Captain:</span>
                <span className="text-amber-400 font-bold">
                  {(() => {
                    const c = squad.find(p => p._id === captainId);
                    return c ? `#${c.jerseyNumber} ${c.firstName} ${c.lastName}` : 'Selected';
                  })()}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Matchday Bench:</span>
                <span className="text-slate-300 font-bold">{bench.length} Substitutes</span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Once submitted, this lineup is officially locked into the referee's match sheet and synchronized across live scoreboards.
            </p>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowLockConfirmModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirmSubmitLineup}
                disabled={lineupSubmitting}
                className="flex-1 btn-primary py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider"
              >
                {lineupSubmitting ? 'Locking In...' : 'Confirm & Lock In'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 5: PLAYER FULL DETAILS DOSSIER */}
      {/* ========================================================= */}
      {selectedPlayerForDossier && (
        <PlayerDetailModal
          player={selectedPlayerForDossier}
          team={team}
          onClose={() => setSelectedPlayerForDossier(null)}
        />
      )}

      {/* ========================================================= */}
      {/* MODAL 6: MANAGER ONBOARDING & MATCHDAY GUIDE */}
      {/* ========================================================= */}
      <ManagerGuideModal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        onGoToAddPlayer={() => {
          setActiveTab('squad');
          setShowAddPlayerModal(true);
        }}
        onGoToLineup={() => {
          setActiveTab('lineup');
        }}
        onGoToSettings={() => {
          setActiveTab('settings');
        }}
        squadCount={squad.length}
        maxSquadSize={maxSquadSize}
        nextMatch={nextMatch}
      />

      {/* ========================================================= */}
      {/* MODAL 7: CHANGE / SWAP STARTING XI PLAYER */}
      {/* ========================================================= */}
      {changingSlotIndex !== null && startingXI[changingSlotIndex] && (() => {
        const slot = startingXI[changingSlotIndex];
        const currentStarter = squad.find(p => p._id === slot.playerId);
        const isCap = slot.playerId && slot.playerId === captainId;
        const formationPreset = FORMATION_PRESETS[formation]?.[changingSlotIndex] || { label: slot.position };

        // Other starters that can be swapped with
        const otherStarters = startingXI
          .map((s, idx) => ({ ...s, slotIndex: idx }))
          .filter(s => s.slotIndex !== changingSlotIndex && s.playerId);

        // Eligible squad players (bench + unassigned)
        const currentStarterIds = new Set(startingXI.map(s => s.playerId).filter(Boolean));
        const availableSquad = squad.filter(p => {
          if (p._id === slot.playerId) return false;
          if (p.isEligible === false) return false;
          // Filter by search if typed
          if (playerPickerSearch.trim()) {
            const query = playerPickerSearch.toLowerCase();
            const fullName = `${p.firstName} ${p.lastName}`.toLowerCase();
            const num = String(p.jerseyNumber || '');
            const pos = String(p.position || '').toLowerCase();
            return fullName.includes(query) || num.includes(query) || pos.includes(query);
          }
          return true;
        });

        // Recommended players (same position category: GK, DEF, MID, FWD)
        const isMatchPos = (pPos, sPos) => {
          if (sPos === 'GK') return pPos === 'GK';
          if (['LB', 'RB', 'CB', 'RWB', 'LWB', 'DEF'].includes(sPos)) return ['DEF', 'LB', 'RB', 'CB'].includes(pPos);
          if (['CDM', 'CM', 'CAM', 'LM', 'RM', 'MID'].includes(sPos)) return ['MID', 'CDM', 'CM', 'CAM', 'LM', 'RM'].includes(pPos);
          if (['LW', 'RW', 'ST', 'CF', 'FWD'].includes(sPos)) return ['FWD', 'ST', 'LW', 'RW', 'CF'].includes(pPos);
          return false;
        };

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
            <div 
              className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl bg-[#0E121B] border border-[#232838] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-[#232838] bg-gradient-to-r from-[#141A28] via-[#0E121B] to-[#121824] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676] font-mono font-black text-xs shrink-0 shadow-lg shadow-[#00E676]/10">
                    {slot.position}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-black text-white text-base tracking-tight truncate">
                        Position: {formationPreset.label || slot.position} ({slot.position})
                      </h3>
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-[#00E676]/20 text-[#00E676] border border-[#00E676]/30">
                        Starting XI Slot
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {currentStarter ? (
                        <>Current: <strong className="text-white">#{currentStarter.jerseyNumber} {currentStarter.firstName} {currentStarter.lastName}</strong> ({currentStarter.position})</>
                      ) : (
                        <span className="text-amber-400 font-bold">Unassigned slot • Pick a player below</span>
                      )}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setChangingSlotIndex(null);
                    setPlayerPickerSearch('');
                  }}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Current Starter Quick Controls */}
              {currentStarter && (
                <div className="px-5 py-3 bg-[#0A0D14] border-b border-white/5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCaptainId(currentStarter._id);
                        notify(`Designated #${currentStarter.jerseyNumber} ${currentStarter.lastName} as Team Captain (©)!`, 'success');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isCap
                          ? 'bg-[#FFB800] text-black shadow-md'
                          : 'bg-white/5 hover:bg-[#FFB800]/20 text-slate-300 hover:text-[#FFB800] border border-white/10'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>{isCap ? '👑 Team Captain (©)' : 'Make Team Captain (©)'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleClearSlot(changingSlotIndex)}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                      title="Remove player from starting XI and send to bench"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Remove</span>
                    </button>
                  </div>

                  <span className="text-[11px] font-mono text-slate-500">
                    Tap any player below to replace
                  </span>
                </div>
              )}

              {/* Search filter */}
              <div className="p-4 border-b border-white/5 bg-[#0D1018]">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={playerPickerSearch}
                    onChange={(e) => setPlayerPickerSearch(e.target.value)}
                    placeholder="Search replacement player by name, jersey number, or position..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#090B10] border border-[#232838] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00E676]"
                  />
                  {playerPickerSearch && (
                    <button
                      onClick={() => setPlayerPickerSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Modal Body / Player List */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">

                {/* Section A: Available Squad & Substitutes */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#00E676]" />
                      <span>Available Squad & Substitutes ({availableSquad.length})</span>
                    </h4>
                    <span className="text-[10px] font-mono text-slate-500">
                      Click to substitute into {slot.position}
                    </span>
                  </div>

                  {availableSquad.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-[#090B10] border border-white/5 text-center space-y-1 text-slate-400 text-xs">
                      <p>No eligible replacement players found.</p>
                      <p className="text-[11px] text-slate-500">All available squad players may already be assigned or registered.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {availableSquad.map(player => {
                        const isBench = bench.some(b => b.playerId === player._id);
                        const isRecommended = isMatchPos(player.position, slot.position);

                        return (
                          <div
                            key={player._id}
                            onClick={() => handleSelectPlayerForSlot(changingSlotIndex, player._id)}
                            className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 group ${
                              isRecommended
                                ? 'bg-[#0E1520] hover:bg-[#121E2E] border-[#00E676]/30 hover:border-[#00E676]'
                                : 'bg-[#090B10] hover:bg-[#121622] border-white/5 hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {/* Jersey badge */}
                              <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center font-mono font-black text-sm text-[#00E676] shrink-0 group-hover:scale-105 transition-transform">
                                #{player.jerseyNumber}
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-white text-xs truncate group-hover:text-[#00E676] transition-colors">
                                    {player.firstName} {player.lastName}
                                  </span>
                                  {player.role === 'Captain' && (
                                    <span className="text-[9px] font-black text-amber-400">👑</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
                                    player.position === 'GK'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : 'bg-white/10 text-slate-300'
                                  }`}>
                                    {player.position}
                                  </span>
                                  {isBench && (
                                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/15 px-1.5 py-0.2 rounded">
                                      Bench
                                    </span>
                                  )}
                                  {isRecommended && (
                                    <span className="text-[10px] font-bold text-[#00E676]">
                                      ★ Recommended
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              className="px-3 py-1.5 rounded-xl bg-[#00E676]/10 group-hover:bg-[#00E676] text-[#00E676] group-hover:text-black font-black text-[11px] uppercase tracking-wider shrink-0 transition-all flex items-center gap-1"
                            >
                              <ArrowRightLeft className="w-3 h-3" />
                              <span>Sub In</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Section B: Swap Position with Another Starter */}
                {otherStarters.length > 0 && (
                  <div className="space-y-3 pt-3 border-t border-white/5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400" />
                        <span>Swap With Another Starter ({otherStarters.length})</span>
                      </h4>
                      <span className="text-[10px] font-mono text-slate-500">
                        Swaps both players' pitch positions
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {otherStarters.map(other => {
                        const otherPlayer = squad.find(p => p._id === other.playerId);
                        if (!otherPlayer) return null;

                        return (
                          <div
                            key={other.slotIndex}
                            onClick={() => handleSelectPlayerForSlot(changingSlotIndex, otherPlayer._id)}
                            className="p-2.5 rounded-2xl bg-[#090B10] hover:bg-[#121622] border border-white/5 hover:border-blue-500/40 transition-all cursor-pointer flex items-center justify-between gap-2 group"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-xs font-mono font-black text-blue-400 w-10 shrink-0">
                                {other.position}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate group-hover:text-blue-300">
                                  #{otherPlayer.jerseyNumber} {otherPlayer.lastName}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono">
                                  Natural: {otherPlayer.position}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              className="px-2.5 py-1 rounded-lg bg-blue-500/10 group-hover:bg-blue-500 text-blue-400 group-hover:text-black font-black text-[10px] uppercase tracking-wider shrink-0 transition-all flex items-center gap-1"
                            >
                              <ArrowRightLeft className="w-2.5 h-2.5" />
                              <span>Swap</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              </div>

              {/* Footer */}
              <div className="px-5 py-3 border-t border-[#232838] bg-[#0A0D14] flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-mono">
                  Tactical changes take effect immediately on your pitch
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setChangingSlotIndex(null);
                    setPlayerPickerSearch('');
                  }}
                  className="px-4 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
