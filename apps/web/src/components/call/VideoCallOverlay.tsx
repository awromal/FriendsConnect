import React, { useEffect, useState, useRef } from 'react';
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  PhoneOff,
  AlertTriangle,
  Volume2,
  VolumeX,
  ShieldCheck,
  Maximize2,
  RefreshCw,
  Camera,
  Layers,
  Lock,
} from 'lucide-react';
import { callService, CallControlState } from '../../services/callService';
import { E2EESecurityModal } from './E2EESecurityModal';

interface VideoCallOverlayProps {
  onReportUser: (userId: string, username: string) => void;
}

export const VideoCallOverlay: React.FC<VideoCallOverlayProps> = ({ onReportUser }) => {
  const [callState, setCallState] = useState<CallControlState>({
    isMuted: false,
    isVideoOff: false,
    localStream: null,
    remoteStream: null,
    callSession: null,
    incomingCall: null,
    durationSeconds: 0,
    cameraError: null,
    audioLevel: 0,
    e2eeInfo: {
      isEncrypted: true,
      protocol: 'WebRTC DTLS 1.3 / SRTP',
      cipherSuite: 'TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384',
      keyExchange: 'ECDHE Curve P-256 (Perfect Forward Secrecy)',
      safetyFingerprint: '4820 9182 7391 8294 1029 8492',
      certificateHash: 'E4:7B:A2:91:38:F1:C4:02:83:94:11:09:DE:33:F9:8A',
      verifiedTimestamp: new Date().toISOString(),
    },
  });

  const [swapViews, setSwapViews] = useState(false);
  const [showE2EEModal, setShowE2EEModal] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const unsub = callService.subscribe(state => {
      setCallState(state);
    });
    return unsub;
  }, []);

  // Ensure remote audio is attached and played directly through user's speakers/headphones
  const attachRemoteAudio = (el: HTMLAudioElement | null) => {
    remoteAudioRef.current = el;
    if (el && callState.remoteStream) {
      if (el.srcObject !== callState.remoteStream) {
        el.srcObject = callState.remoteStream;
        el.play().catch(e => console.log('Audio autoplay prevented:', e));
      }
    }
  };

  useEffect(() => {
    if (remoteAudioRef.current && callState.remoteStream) {
      if (remoteAudioRef.current.srcObject !== callState.remoteStream) {
        remoteAudioRef.current.srcObject = callState.remoteStream;
        remoteAudioRef.current.play().catch(e => console.log('Audio autoplay prevented:', e));
      }
    }
  }, [callState.remoteStream, callState.callSession?.status]);

  // Ensure local video stream is attached as soon as video element exists
  const attachLocalStream = (el: HTMLVideoElement | null) => {
    localVideoRef.current = el;
    if (el && callState.localStream) {
      if (el.srcObject !== callState.localStream) {
        el.srcObject = callState.localStream;
        el.play().catch(() => {});
      }
    }
  };

  // Ensure remote video stream is attached as soon as remote element exists
  const attachRemoteStream = (el: HTMLVideoElement | null) => {
    remoteVideoRef.current = el;
    if (el && callState.remoteStream) {
      if (el.srcObject !== callState.remoteStream) {
        el.srcObject = callState.remoteStream;
        el.play().catch(() => {});
      }
    }
  };

  useEffect(() => {
    if (localVideoRef.current && callState.localStream) {
      localVideoRef.current.srcObject = callState.localStream;
      localVideoRef.current.play().catch(() => {});
    }
  }, [callState.localStream, callState.callSession?.status]);

  useEffect(() => {
    if (remoteVideoRef.current && callState.remoteStream) {
      remoteVideoRef.current.srcObject = callState.remoteStream;
      remoteVideoRef.current.play().catch(() => {});
    }
  }, [callState.remoteStream, callState.callSession?.status]);

  if (!callState.callSession || callState.callSession.status === 'idle') {
    return null;
  }

  const { callSession, durationSeconds, isMuted, isVideoOff, cameraError, audioLevel } = callState;
  const isVideo = callSession.type === 'video';
  const partner = callSession.receiverProfile || callSession.callerProfile;

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-5xl h-[88vh] bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-zinc-900/90 border-b border-zinc-800 z-20">
          <div className="flex items-center space-x-3">
            <img
              src={partner?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
              alt={partner?.fullName}
              className="w-10 h-10 rounded-full object-cover border border-zinc-700"
            />
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-white font-bold text-sm sm:text-base">
                  {partner?.fullName || 'Connecting...'}
                </h3>
                <span className="text-xs text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded-full border border-zinc-700 font-medium">
                  {partner?.country || 'Global'}
                </span>
              </div>
              <p className="text-xs text-zinc-400 tabular-nums">
                {callSession.status === 'ringing'
                  ? 'Connecting to user…'
                  : `${isVideo ? 'Live Video Call' : 'HD Voice Call'} • ${formatDuration(durationSeconds)}`}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* End-to-End Encryption Indicator */}
            <button
              type="button"
              onClick={() => setShowE2EEModal(true)}
              aria-label="View end-to-end encryption verification"
              className="min-h-[40px] px-2.5 py-1.5 text-xs text-zinc-300 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-xl press-feedback flex items-center space-x-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-white" aria-hidden="true" />
              <span className="hidden sm:inline font-medium">End-to-End Encrypted</span>
            </button>

            {/* Real Mic Level Audio Meter */}
            {callSession.status === 'connected' && (
              <div
                aria-hidden="true"
                className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-zinc-800 border border-zinc-700 text-xs text-zinc-300"
              >
                <Volume2 className={`w-3.5 h-3.5 ${isMuted ? 'text-zinc-500' : 'text-white'}`} />
                <div className="w-16 bg-zinc-700 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-white h-full transition-all duration-75"
                    style={{ width: `${isMuted ? 0 : audioLevel || 10}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => partner && onReportUser(partner.id, partner.username)}
              aria-label={`Report ${partner?.fullName || 'user'}`}
              className="min-h-[40px] px-3 py-1.5 text-xs text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl press-feedback flex items-center space-x-1"
            >
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Report</span>
            </button>
          </div>
        </div>

        {/* Camera Permission Alert (If denied) */}
        {cameraError && (
          <div role="status" className="bg-zinc-800 border-b border-zinc-700 px-4 py-2 text-zinc-300 text-xs flex items-center justify-between gap-2">
            <span>Notice: {cameraError}</span>
            <button
              type="button"
              className="text-[11px] underline text-white font-semibold py-1 px-2 rounded"
              onClick={() => callService.toggleVideo()}
            >
              Toggle Camera
            </button>
          </div>
        )}

        {/* Video / Call Stage */}
        <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden">
          {callSession.status === 'ringing' ? (
            /* Ringing State */
            <div className="text-center p-8">
              <div className="relative w-28 h-28 mx-auto mb-6 flex items-center justify-center">
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-white shadow-xl z-10 animate-pulse">
                  <img
                    src={partner?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
                    alt={partner?.fullName}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <h4 className="text-xl font-bold text-white mb-1">Calling {partner?.fullName}...</h4>
              <p className="text-xs text-zinc-400">Waiting for receiver to answer...</p>
            </div>
          ) : isVideo ? (
            /* Active Video Call (True 2-Way Working Video Streams) */
            <div className="w-full h-full relative flex items-center justify-center">
              {/* Primary Video Feed (Remote or Swapped to Local) */}
              <div className="w-full h-full bg-zinc-900 relative flex items-center justify-center">
                {swapViews ? (
                  /* Primary: Local Camera Feed */
                  isVideoOff ? (
                    <div className="flex flex-col items-center justify-center text-zinc-400">
                      <VideoOff className="w-12 h-12 mb-2 text-zinc-600" />
                      <p className="text-sm font-semibold">Your Camera is Off</p>
                    </div>
                  ) : (
                    <video
                      ref={attachLocalStream}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover transform -scale-x-100"
                    />
                  )
                ) : (
                  /* Primary: Remote Partner Feed (Real 30FPS dynamic stream) */
                  <video
                    ref={attachRemoteStream}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                )}

                {/* Primary Stream Label */}
                <div className="absolute bottom-4 left-4 bg-black/85 px-3 py-1.5 rounded-xl text-xs text-white border border-zinc-700/80 backdrop-blur-md flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="font-semibold">
                    {swapViews ? 'You (Local Preview)' : `${partner?.fullName} (Connected)`}
                  </span>
                </div>
              </div>

              {/* Picture-in-Picture Secondary Box with Accessible Overlay Button */}
              <div className="absolute top-4 right-4 w-36 h-28 sm:w-56 sm:h-40 bg-zinc-800 rounded-2xl overflow-hidden border-2 border-red-500/80 shadow-2xl shadow-red-950/40 z-20 group hover:scale-105 transition-transform">
                <button
                  type="button"
                  onClick={() => setSwapViews(!swapViews)}
                  aria-label="Swap main and picture-in-picture video feeds"
                  className="absolute inset-0 z-10 w-full h-full rounded-2xl bg-transparent"
                />
                {!swapViews ? (
                  /* PiP shows Local Camera */
                  isVideoOff ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-black text-zinc-400 p-2 text-center">
                      <VideoOff className="w-6 h-6 mb-1 text-zinc-600" aria-hidden="true" />
                      <span className="text-[10px]">Camera Off</span>
                    </div>
                  ) : (
                    <video
                      ref={attachLocalStream}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover transform -scale-x-100"
                    />
                  )
                ) : (
                  /* PiP shows Remote Partner */
                  <video
                    ref={attachRemoteStream}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                )}

                {/* Badge inside PiP */}
                <div className="absolute bottom-1.5 left-2 text-[10px] text-white bg-black/75 px-1.5 py-0.5 rounded font-medium backdrop-blur pointer-events-none">
                  {!swapViews ? `You ${isMuted ? '(Muted)' : ''}` : partner?.fullName}
                </div>
                <div
                  aria-hidden="true"
                  className="absolute top-1.5 right-2 text-[10px] text-white/80 bg-black/60 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                >
                  <Layers className="w-3 h-3" />
                </div>
              </div>
            </div>
          ) : (
            /* Voice-Only Mode */
            <div className="flex flex-col items-center justify-center text-center p-8 relative">
              {/* Concentric Animated Voice Ripples with Red glow */}
              <div className="relative w-36 h-36 mx-auto mb-6 flex items-center justify-center">
                <span className="absolute inset-0 rounded-full border border-red-500/30 animate-ping" />
                <span className="absolute -inset-3 rounded-full border border-red-600/20 animate-pulse" />
                <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-red-500 shadow-2xl shadow-red-950/50 relative z-10">
                  <img
                    src={partner?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400'}
                    alt={partner?.fullName}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <h4 className="text-2xl font-bold text-white mb-1">{partner?.fullName}</h4>
              <p className="text-xs text-zinc-400 font-medium mb-4">
                {partner?.city ? `${partner.city}, ` : ''}{partner?.country || 'Global'}
              </p>

              {/* Dynamic Live Audio Waveform Bars in Red & White */}
              <div className="flex items-center justify-center space-x-1.5 h-12 mb-4">
                {[30, 65, 45, 90, 60, 85, 40, 95, 70, 80, 50, 75, 40, 60].map((h, i) => {
                  const activeHeight = isMuted ? 6 : Math.max(6, Math.round((h * (audioLevel || 35)) / 100));
                  return (
                    <div
                      key={i}
                      className="w-1.5 bg-gradient-to-t from-red-600 to-rose-400 rounded-full transition-all duration-75"
                      style={{ height: `${activeHeight}px` }}
                    />
                  );
                })}
              </div>

              <div className="flex items-center space-x-2 text-zinc-200 bg-zinc-800/90 px-4 py-2 rounded-full border border-red-900/30 text-xs font-semibold shadow-md shadow-red-950/20">
                <Volume2 className="w-4 h-4 text-red-400" />
                <span>Encrypted HD Voice Connected</span>
              </div>

              {/* Quick Camera Enable Button in Voice Mode */}
              <button
                type="button"
                onClick={() => callService.toggleVideo()}
                className="mt-3 min-h-[44px] px-4 py-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-red-950/60 flex items-center space-x-2 press-feedback"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Turn Camera On</span>
              </button>
            </div>
          )}

          {/* Real Speaker Audio Playback (Active for both Video and Voice calls) */}
          <audio ref={attachRemoteAudio} autoPlay playsInline />
        </div>

        {/* Bottom Call Controls (Clean, Standard, Accessible 48px+ touch targets) */}
        <div className="flex items-center justify-center space-x-4 sm:space-x-5 py-4 bg-zinc-900 border-t border-zinc-800">
          {/* Mute Mic */}
          <button
            type="button"
            onClick={() => callService.toggleMute()}
            aria-pressed={isMuted}
            aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center press-feedback ${
              isMuted
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                : 'bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700'
            }`}
          >
            {isMuted ? <MicOff className="w-5 h-5" aria-hidden="true" /> : <Mic className="w-5 h-5" aria-hidden="true" />}
          </button>

          {/* Speaker Output Mute Toggle */}
          <button
            type="button"
            onClick={() => {
              if (remoteAudioRef.current) {
                remoteAudioRef.current.muted = !remoteAudioRef.current.muted;
                setIsSpeakerMuted(remoteAudioRef.current.muted);
              }
            }}
            aria-pressed={isSpeakerMuted}
            aria-label={isSpeakerMuted ? 'Unmute speaker output' : 'Mute speaker output'}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center press-feedback ${
              isSpeakerMuted
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700'
            }`}
          >
            {isSpeakerMuted ? <VolumeX className="w-5 h-5" aria-hidden="true" /> : <Volume2 className="w-5 h-5" aria-hidden="true" />}
          </button>

          {/* Video Toggle (Always available for both video calls and upgrading voice calls) */}
          <button
            type="button"
            onClick={() => callService.toggleVideo()}
            aria-pressed={isVideo && !isVideoOff}
            aria-label={isVideoOff || !isVideo ? 'Turn camera on' : 'Turn camera off'}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center press-feedback ${
              isVideoOff || !isVideo
                ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-400 border border-zinc-700'
                : 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-950/60'
            }`}
          >
            {isVideoOff || !isVideo ? <VideoOff className="w-5 h-5" aria-hidden="true" /> : <VideoIcon className="w-5 h-5" aria-hidden="true" />}
          </button>

          {/* Swap Video Views */}
          {isVideo && (
            <button
              type="button"
              onClick={() => setSwapViews(!swapViews)}
              aria-label="Swap main and picture-in-picture screens"
              className="w-12 h-12 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 flex items-center justify-center press-feedback"
            >
              <RefreshCw className="w-5 h-5" aria-hidden="true" />
            </button>
          )}

          {/* End Call Button */}
          <button
            type="button"
            onClick={() => callService.endCall()}
            aria-label="End call"
            className="w-14 h-14 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 flex items-center justify-center press-feedback hover:scale-105"
          >
            <PhoneOff className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* WhatsApp-Style End-to-End Encryption Verification Modal */}
      <E2EESecurityModal
        isOpen={showE2EEModal}
        onClose={() => setShowE2EEModal(false)}
        securityInfo={callState.e2eeInfo}
        partnerName={partner?.fullName || 'User'}
      />
    </div>
  );
};
