import React, { useState, useEffect } from 'react';
import { Radio, ExternalLink, Youtube, ChevronDown, ChevronUp, RefreshCw, Play } from 'lucide-react';
import { SOCIAL_LINKS } from '../constants/socialLinks';
import { SocialIcon } from './SocialIcons';
import { api } from '../services/api';
import socket from '../services/socket';

export default function YouTubeLiveEmbed({ 
  className = "",
  compact = false,
  showTitle = true,
  autoExpand = true
}) {
  const [isExpanded, setIsExpanded] = useState(autoExpand);
  const [liveInfo, setLiveInfo] = useState(null);
  const [loadingLive, setLoadingLive] = useState(true);
  const [forceIframe, setForceIframe] = useState(false);

  // Fetch active live stream, poll every 90s, and listen for realtime Socket.IO updates
  useEffect(() => {
    let isMounted = true;

    const loadLive = (force = false) => {
      api.getLiveStream(force)
        .then(res => {
          if (isMounted && res.success && res.data?.videoId) {
            setLiveInfo(res.data);
            if (res.data.playableInEmbed !== false) {
              setForceIframe(false);
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          if (isMounted) setLoadingLive(false);
        });
    };

    loadLive(false);
    const pollInterval = setInterval(() => loadLive(false), 90000);

    const handleLiveUpdated = (updated) => {
      if (isMounted && updated && updated.videoId) {
        setLiveInfo(updated);
        if (updated.playableInEmbed !== false) {
          setForceIframe(false);
        }
      }
    };

    socket.on('live_stream_updated', handleLiveUpdated);
    return () => {
      isMounted = false;
      clearInterval(pollInterval);
      socket.off('live_stream_updated', handleLiveUpdated);
    };
  }, []);

  const handleManualRefresh = () => {
    setLoadingLive(true);
    setForceIframe(false);
    api.getLiveStream(true)
      .then(res => {
        if (res.success && res.data?.videoId) {
          setLiveInfo(res.data);
        }
      })
      .finally(() => setLoadingLive(false));
  };

  const videoId = liveInfo?.videoId || '';
  const isLiveNow = liveInfo?.isLive === true;
  const canEmbedInline = forceIframe || liveInfo?.playableInEmbed !== false;
  const watchUrl = videoId
    ? `https://www.youtube.com/watch?v=${videoId}`
    : SOCIAL_LINKS.youtube.url;
  const thumbnailUrl = liveInfo?.thumbnailUrl || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '');

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#141724] via-[#0E111A] to-[#0A0D14] border border-[#22293A] shadow-2xl ${className}`}>
      
      {/* Ambient Red Glow for Live Atmosphere */}
      <div className="absolute top-0 right-1/4 w-72 h-72 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-64 h-64 bg-[#00E676]/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      {showTitle && (
        <div className="relative z-10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex items-center justify-center shrink-0">
              {isLiveNow && (
                <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-red-500 opacity-75"></span>
              )}
              <div className={`w-3 h-3 rounded-full ${isLiveNow ? 'bg-red-600' : 'bg-[#00E676]'}`}></div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs font-mono font-extrabold uppercase tracking-wider flex items-center gap-1.5 ${
                  isLiveNow ? 'text-red-400' : 'text-[#00E676]'
                }`}>
                  <Radio className={`w-3.5 h-3.5 ${isLiveNow ? 'text-red-500 animate-pulse' : 'text-[#00E676]'}`} />
                  <span>{isLiveNow ? '🔴 LIVE STREAM BROADCAST' : 'LATEST MATCH BROADCAST'}</span>
                </span>
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold ${
                  isLiveNow
                    ? 'bg-red-500/15 border-red-500/30 text-red-400'
                    : 'bg-[#00E676]/10 border-[#00E676]/30 text-[#00E676]'
                }`}>
                  {isLiveNow ? 'LIVE ON AIR' : 'OFFICIAL FEED'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black font-display text-white tracking-tight truncate mt-0.5">
                {liveInfo?.title || (loadingLive ? 'Detecting live broadcast...' : 'Skouted Youth League Matchday Broadcast')}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleManualRefresh}
              disabled={loadingLive}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
              title="Refresh live stream detection"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLive ? 'animate-spin text-red-400' : ''}`} />
            </button>

            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-200 hover:text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
              title="Open stream directly on YouTube"
            >
              <Youtube className="w-3.5 h-3.5 text-red-400" />
              <span>Watch on YouTube</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
              aria-label={isExpanded ? "Collapse broadcast" : "Expand broadcast"}
              title={isExpanded ? "Collapse broadcast" : "Expand broadcast"}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {/* Video Embed Player or Direct Broadcast Card */}
      {isExpanded && (
        <div className="relative z-10 p-3 sm:p-5">
          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black shadow-2xl border border-slate-800 group">
            {!videoId ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                <RefreshCw className="w-6 h-6 text-red-500 animate-spin" />
                <span>Connecting to @Skoutedyouthleague Live Feed...</span>
              </div>
            ) : canEmbedInline ? (
              <iframe
                key={videoId}
                src={liveInfo.embedUrl || `https://www.youtube.com/embed/${videoId}?autoplay=${isLiveNow ? 1 : 0}&mute=${isLiveNow ? 1 : 0}`}
                title={liveInfo.title || "Skouted Youth League Live Stream"}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="w-full h-full"
              ></iframe>
            ) : (
              /* Broadcast-ready card when YouTube Studio has "Allow embedding" disabled on the live stream */
              <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                {thumbnailUrl && (
                  <img
                    src={thumbnailUrl}
                    alt={liveInfo.title || 'Live Match'}
                    className="absolute inset-0 w-full h-full object-cover opacity-55 scale-105 group-hover:scale-110 transition-transform duration-700"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/60 to-black/45" />

                <div className="relative z-10 text-center px-4 sm:px-8 max-w-xl space-y-3 sm:space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/90 text-white text-[10px] sm:text-xs font-mono font-extrabold uppercase tracking-wider shadow-lg shadow-red-600/40">
                    <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    <span>{isLiveNow ? 'LIVE MATCH IN PROGRESS ON YOUTUBE' : 'OFFICIAL MATCH BROADCAST'}</span>
                  </div>

                  <h4 className="text-sm sm:text-xl font-black font-display text-white leading-snug drop-shadow">
                    {liveInfo.title}
                  </h4>

                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <a
                      href={watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs sm:text-sm shadow-xl shadow-red-600/40 transition-all hover:scale-[1.03] active:scale-[0.98]"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>{isLiveNow ? 'Watch Live Match on YouTube' : 'Watch Broadcast on YouTube'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setForceIframe(true)}
                      className="px-3.5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Try Inline Player
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Stream Footer with Channel Details and Social Quick Links */}
          <div className="mt-3 pt-3 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-400 flex-wrap min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${isLiveNow ? 'bg-red-500 animate-pulse' : 'bg-[#00E676]'}`} />
              <span className="font-semibold text-white shrink-0">
                {isLiveNow ? 'Live Now:' : 'Latest Broadcast:'}
              </span>
              <span className="text-slate-300 font-mono truncate max-w-xs sm:max-w-md">
                {liveInfo?.title || 'Loading...'}
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-slate-500 font-mono text-[11px]">Follow live:</span>
              <a
                href={SOCIAL_LINKS.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-[#E1306C] transition-colors flex items-center gap-1 font-semibold"
                title="Follow on Instagram"
              >
                <SocialIcon platform="instagram" className="w-3.5 h-3.5" />
                <span>Instagram</span>
              </a>
              <a
                href={SOCIAL_LINKS.facebook.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-[#1877F2] transition-colors flex items-center gap-1 font-semibold"
                title="Join Facebook Community"
              >
                <SocialIcon platform="facebook" className="w-3.5 h-3.5" />
                <span>Facebook</span>
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
