import React, { useState, useEffect, useMemo } from 'react';
import {
  Mic,
  PhoneCall,
  PhoneOff,
  Volume2,
  Activity,
  Zap,
  ShieldCheck,
  Sliders,
  Sun,
  Moon,
  HelpCircle,
  Check,
  X,
  Search,
  Download,
  Sparkles,
  RefreshCw,
  Play,
  Pause,
  Layers,
  Cpu,
  Gauge,
  ArrowUpRight,
  ChevronRight,
  Eye,
  MessageSquare,
  Globe,
  DollarSign,
  Copy,
  Radio
} from 'lucide-react';

// ============================================================================
// 1. VOICE AGENT PERSONAS, CALL SCRIPTS, LOGS & STORAGE CONSTANTS
// ============================================================================
const STORAGE_KEY = 'voxpulse_ai_voice_os_v1';

const VOICE_PERSONAS = [
  {
    id: 'aria-sdr',
    code: 'AGT-SDR-01',
    name: 'Aria',
    role: 'Enterprise Inbound SaaS SDR',
    shortLabel: 'Aria • Enterprise Inbound SaaS SDR',
    baseSttMs: 62,
    baseLlmMs: 114,
    baseTtsMs: 72,
    concurrentCalls: 420,
    conversionPct: 38.4,
    scriptTurns: [
      {
        speaker: 'caller',
        text: 'Hi Aria, we have 180 support reps and want to cut tier-1 hold times before Q1.',
        toolCall: null
      },
      {
        speaker: 'agent',
        text: 'I can help with that. Let me check live engineering demo slots for your team this Thursday.',
        toolCall: 'check_calendar_slots(timezone="America/New_York", window="48h")'
      },
      {
        speaker: 'caller',
        text: 'Actually—wait—can we do 2 PM EST instead and send an SMS invite to my VP of Ops?',
        toolCall: null
      },
      {
        speaker: 'agent',
        text: 'Locked in Thursday at 2:00 PM EST and dispatched the calendar & SMS confirmation.',
        toolCall: 'book_demo_meeting(slot="Thu 14:00 EST") + send_sms_confirmation()'
      }
    ]
  },
  {
    id: 'dr-nova-clinic',
    code: 'AGT-MED-02',
    name: 'Dr. Nova',
    role: '24/7 Clinical Appointment Concierge',
    shortLabel: 'Dr. Nova • 24/7 Clinical Appointment Concierge',
    baseSttMs: 58,
    baseLlmMs: 108,
    baseTtsMs: 68,
    concurrentCalls: 315,
    conversionPct: 44.2,
    scriptTurns: [
      {
        speaker: 'caller',
        text: 'Hello, I need an urgent cardiology follow-up and lab intake reminder for tomorrow morning.',
        toolCall: null
      },
      {
        speaker: 'agent',
        text: 'Checking morning diagnostic openings and verifying your patient intake checklist now.',
        toolCall: 'check_calendar_slots(department="cardiology", priority="urgent")'
      },
      {
        speaker: 'caller',
        text: 'Hold on, 9:30 AM works best—please text the fasting instructions to my mobile.',
        toolCall: null
      },
      {
        speaker: 'agent',
        text: 'Confirmed for 9:30 AM tomorrow and sent HIPAA-compliant SMS intake & fasting notes.',
        toolCall: 'book_demo_meeting(slot="09:30 AM") + send_sms_confirmation(hipaa=true)'
      }
    ]
  },
  {
    id: 'atlas-fintech',
    code: 'AGT-FIN-03',
    name: 'Atlas',
    role: 'FinTech Card-Fraud Verification Agent',
    shortLabel: 'Atlas • FinTech Card-Fraud Verification Agent',
    baseSttMs: 54,
    baseLlmMs: 102,
    baseTtsMs: 64,
    concurrentCalls: 540,
    conversionPct: 61.8,
    scriptTurns: [
      {
        speaker: 'caller',
        text: 'I just got an alert for a $1,480 cloud compute charge ending in 8842—was that me?',
        toolCall: null
      },
      {
        speaker: 'agent',
        text: 'Verifying your device biometrics and merchant authorization trace for card ••8842.',
        toolCall: 'check_calendar_slots(auth_trace="TXN-8842", risk_score=0.12)'
      },
      {
        speaker: 'caller',
        text: 'Yes, that was our engineering team—unfreeze the limit and send me a receipt SMS.',
        toolCall: null
      },
      {
        speaker: 'agent',
        text: 'Card ••8842 cleared with zero friction and an instant SMS receipt has been delivered.',
        toolCall: 'book_demo_meeting(action="approve_card") + send_sms_confirmation(receipt=true)'
      }
    ]
  }
];

const INITIAL_CALL_LOGS = [
  {
    id: 'CALL-90418',
    callerLabel: 'Jordan Vance • Acme Cloud Ops',
    personaName: 'Aria',
    disposition: 'Demo Booked',
    durationSec: 164,
    latencyMs: 242,
    costUsd: '$0.19',
    sentiment: 'Positive (0.94)',
    toolsUsed: ['check_calendar_slots()', 'book_demo_meeting()', 'send_sms_confirmation()'],
    transcriptSnippet: 'Confirmed 2:00 PM EST architecture walkthrough + SMS invite for 180-seat support team.'
  },
  {
    id: 'CALL-90417',
    callerLabel: 'Priya Nair • Meridian Health',
    personaName: 'Dr. Nova',
    disposition: 'Ticket Resolved',
    durationSec: 118,
    latencyMs: 234,
    costUsd: '$0.14',
    sentiment: 'Calm & Assured (0.91)',
    toolsUsed: ['check_calendar_slots()', 'send_sms_confirmation()'],
    transcriptSnippet: 'Rescheduled 9:30 AM diagnostic slot and sent encrypted pre-visit instructions.'
  },
  {
    id: 'CALL-90416',
    callerLabel: 'Marcus Sterling • Northstar Capital',
    personaName: 'Atlas',
    disposition: 'Ticket Resolved',
    durationSec: 86,
    latencyMs: 220,
    costUsd: '$0.10',
    sentiment: 'Relieved (0.96)',
    toolsUsed: ['check_calendar_slots()', 'send_sms_confirmation()'],
    transcriptSnippet: 'Verified legitimate $1,480 infrastructure charge and dispatched SMS receipt.'
  },
  {
    id: 'CALL-90415',
    callerLabel: 'Elena Rostova • Kestrel Logistics',
    personaName: 'Aria',
    disposition: 'Escalated to Human',
    durationSec: 212,
    latencyMs: 256,
    costUsd: '$0.25',
    sentiment: 'Urgent (0.72)',
    toolsUsed: ['check_calendar_slots()'],
    transcriptSnippet: 'Custom multi-region data residency contract routed with full summary to AE.'
  },
  {
    id: 'CALL-90414',
    callerLabel: 'Devon Brooks • Pulse Commerce',
    personaName: 'Aria',
    disposition: 'Demo Booked',
    durationSec: 149,
    latencyMs: 246,
    costUsd: '$0.17',
    sentiment: 'Enthusiastic (0.95)',
    toolsUsed: ['check_calendar_slots()', 'book_demo_meeting()', 'send_sms_confirmation()'],
    transcriptSnippet: 'Booked Friday 11:00 AM voice AI sandbox trial and sent SMS calendar link.'
  }
];

function formatCompactDollars(val) {
  if (Math.abs(val) >= 1000000) {
    return (val < 0 ? '-$' : '$') + (Math.abs(val) / 1000000).toFixed(2) + 'M';
  }
  if (Math.abs(val) >= 1000) {
    return (val < 0 ? '-$' : '$') + Math.round(Math.abs(val) / 1000).toLocaleString('en-US') + 'K';
  }
  return (val < 0 ? '-$' : '$') + Math.round(Math.abs(val)).toLocaleString('en-US');
}

// ============================================================================
// 2. DUAL-CHANNEL ACOUSTIC WAVEFORM & 3-STAGE LATENCY WATERFALL SVG
// ============================================================================
function AcousticStageSVG({
  isCallActive,
  isBargeInTriggered,
  activeSpeaker,
  sttMs,
  llmMs,
  ttsMs,
  personaName
}) {
  const [waveTick, setWaveTick] = useState(0);

  useEffect(() => {
    if (!isCallActive) return;
    let rafId;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setWaveTick((t) => t + dt * 11);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isCallActive]);

  const totalMs = sttMs + llmMs + ttsMs;
  const sttW = Math.max(40, Math.round((sttMs / Math.max(120, totalMs)) * 340));
  const llmW = Math.max(55, Math.round((llmMs / Math.max(120, totalMs)) * 340));
  const ttsW = Math.max(40, 340 - sttW - llmW);

  const barCount = 34;

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-slate-800 bg-[#05070C] shadow-xl">
      <svg
        viewBox="0 0 760 280"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Dual-Channel Acoustic Waveform and 3-Stage Voice Latency Waterfall"
      >
        <defs>
          <pattern id="acousticGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="rgba(56, 189, 248, 0.06)"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>

        <rect x="0" y="0" width="760" height="280" fill="#05070C" />
        <rect x="0" y="0" width="760" height="280" fill="url(#acousticGrid)" />

        {/* Channel 1: Caller Audio (WebRTC) — Acoustic Cyan */}
        <rect
          x="22"
          y="18"
          width="716"
          height="84"
          rx="12"
          fill="#090E18"
          stroke={
            isBargeInTriggered
              ? '#F59E0B'
              : activeSpeaker === 'caller' && isCallActive
              ? '#38BDF8'
              : 'rgba(148, 163, 184, 0.2)'
          }
          strokeWidth="1.2"
        />
        <text x="38" y="38" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#38BDF8">
          CALLER AUDIO (WEBRTC OPUS 48KHZ)
        </text>
        <text
          x="722"
          y="38"
          textAnchor="end"
          fontSize="9.5"
          fontFamily="monospace"
          fontWeight="bold"
          fill={isBargeInTriggered ? '#F59E0B' : '#94A3B8'}
        >
          {isBargeInTriggered
            ? '⚡ BARGE-IN DETECTED (<140ms STOP)'
            : activeSpeaker === 'caller' && isCallActive
            ? '● SPEAKING'
            : 'STANDBY'}
        </text>

        {Array.from({ length: barCount }).map((_, idx) => {
          const activeBoost =
            isCallActive && (activeSpeaker === 'caller' || isBargeInTriggered) ? 1.0 : 0.24;
          const amp =
            (0.28 + 0.72 * Math.abs(Math.sin(waveTick * 0.85 + idx * 0.48))) * activeBoost * 32;
          const x = 42 + idx * 19.6;
          const h = Math.max(4, amp);
          return (
            <rect
              key={`c-${idx}`}
              x={x}
              y={72 - h / 2}
              width="7"
              height={h}
              rx="3"
              fill={isBargeInTriggered ? '#F59E0B' : '#38BDF8'}
              opacity={activeBoost > 0.4 ? 0.95 : 0.4}
            />
          );
        })}

        {/* Channel 2: VoxPulse Neural TTS — Neural Violet */}
        <rect
          x="22"
          y="112"
          width="716"
          height="84"
          rx="12"
          fill="#090E18"
          stroke={
            activeSpeaker === 'agent' && isCallActive && !isBargeInTriggered
              ? '#8B5CF6'
              : 'rgba(148, 163, 184, 0.2)'
          }
          strokeWidth="1.2"
        />
        <text x="38" y="132" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#8B5CF6">
          VOXPULSE NEURAL TTS ({personaName.toUpperCase()} • TURBO V2.5)
        </text>
        <text
          x="722"
          y="132"
          textAnchor="end"
          fontSize="9.5"
          fontFamily="monospace"
          fontWeight="bold"
          fill={
            activeSpeaker === 'agent' && isCallActive && !isBargeInTriggered ? '#10B981' : '#94A3B8'
          }
        >
          {isBargeInTriggered
            ? '■ YIELDED TO CALLER'
            : activeSpeaker === 'agent' && isCallActive
            ? '● SYNTHESIZING VOICE'
            : 'READY'}
        </text>

        {Array.from({ length: barCount }).map((_, idx) => {
          const activeBoost =
            isCallActive && activeSpeaker === 'agent' && !isBargeInTriggered ? 1.0 : 0.22;
          const amp =
            (0.25 + 0.75 * Math.abs(Math.cos(waveTick * 0.92 + idx * 0.44))) * activeBoost * 32;
          const x = 42 + idx * 19.6;
          const h = Math.max(4, amp);
          return (
            <rect
              key={`a-${idx}`}
              x={x}
              y={166 - h / 2}
              width="7"
              height={h}
              rx="3"
              fill="#8B5CF6"
              opacity={activeBoost > 0.4 ? 0.95 : 0.38}
            />
          );
        })}

        {/* Channel 3: 3-Stage Latency Waterfall Bar */}
        <rect
          x="22"
          y="206"
          width="716"
          height="58"
          rx="12"
          fill="#090E18"
          stroke="rgba(16, 185, 129, 0.28)"
          strokeWidth="1"
        />
        <text x="38" y="224" fontSize="9" fontFamily="monospace" fontWeight="bold" fill="#10B981">
          3-STAGE TURNAROUND WATERFALL: {totalMs} MS TOTAL
        </text>
        <text
          x="722"
          y="224"
          textAnchor="end"
          fontSize="9"
          fontFamily="monospace"
          fontWeight="bold"
          fill="#38BDF8"
        >
          STT {sttMs}ms + LLM {llmMs}ms + TTS {ttsMs}ms
        </text>

        {/* Segmented Waterfall Bars */}
        <rect x="38" y="233" width={sttW} height="18" rx="4" fill="#38BDF8" />
        <text
          x={38 + sttW / 2}
          y="245"
          textAnchor="middle"
          fontSize="8"
          fontFamily="monospace"
          fontWeight="bold"
          fill="#05070C"
        >
          STT {sttMs}ms
        </text>

        <rect x={42 + sttW} y="233" width={llmW} height="18" rx="4" fill="#8B5CF6" />
        <text
          x={42 + sttW + llmW / 2}
          y="245"
          textAnchor="middle"
          fontSize="8"
          fontFamily="monospace"
          fontWeight="bold"
          fill="#FFFFFF"
        >
          LLM {llmMs}ms
        </text>

        <rect x={46 + sttW + llmW} y="233" width={ttsW} height="18" rx="4" fill="#10B981" />
        <text
          x={46 + sttW + llmW + ttsW / 2}
          y="245"
          textAnchor="middle"
          fontSize="8"
          fontFamily="monospace"
          fontWeight="bold"
          fill="#05070C"
        >
          TTS {ttsMs}ms
        </text>
      </svg>
    </div>
  );
}

// ============================================================================
// 3. 12-MONTH HUMAN CALL-CENTER SPEND VS. VOXPULSE AI AUTONOMOUS SPEND SVG
// ============================================================================
function CallCenterRoiChartSVG({ monthlySeries, isDaylightUI }) {
  const W = 760;
  const H = 290;
  const padL = 66;
  const padR = 26;
  const padT = 26;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxSpend = Math.max(500000, ...monthlySeries.map((d) => d.humanCumulative));
  const getX = (m) => padL + ((m - 1) / 11) * plotW;
  const getY = (v) => padT + ((maxSpend - v) / maxSpend) * plotH;

  const humanPts = monthlySeries
    .map((d) => `${getX(d.month).toFixed(1)},${getY(d.humanCumulative).toFixed(1)}`)
    .join(' ');

  const aiPts = monthlySeries
    .map((d) => `${getX(d.month).toFixed(1)},${getY(d.aiCumulative).toFixed(1)}`)
    .join(' ');

  const savingsArea = `${humanPts} ${monthlySeries
    .slice()
    .reverse()
    .map((d) => `${getX(d.month).toFixed(1)},${getY(d.aiCumulative).toFixed(1)}`)
    .join(' ')}`;

  return (
    <div
      className={`w-full rounded-2xl border p-4 ${
        isDaylightUI ? 'bg-white border-slate-200' : 'bg-[#080C15] border-slate-800'
      }`}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label="12-Month Human Call-Center Spend vs VoxPulse AI Autonomous Spend Curve"
      >
        <defs>
          <linearGradient id="voxSavingsFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(16, 185, 129, 0.26)" />
            <stop offset="100%" stopColor="rgba(16, 185, 129, 0.03)" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
          const y = padT + t * plotH;
          const val = maxSpend * (1 - t);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={isDaylightUI ? '#E2E8F0' : '#1E293B'}
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="9.5"
                fontFamily="monospace"
                fill={isDaylightUI ? '#475569' : '#94A3B8'}
              >
                {formatCompactDollars(val)}
              </text>
            </g>
          );
        })}

        <polygon points={savingsArea} fill="url(#voxSavingsFill)" />

        <polyline
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2.5"
          strokeDasharray="6 3"
          points={humanPts}
        />

        <polyline
          fill="none"
          stroke="#10B981"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={aiPts}
        />

        {monthlySeries.map((d) => (
          <g key={d.month}>
            <circle
              cx={getX(d.month)}
              cy={getY(d.aiCumulative)}
              r="3.8"
              fill="#10B981"
              stroke={isDaylightUI ? '#FFFFFF' : '#05070C'}
              strokeWidth="1.4"
            />
            <text
              x={getX(d.month)}
              y={H - 14}
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="monospace"
              fill={isDaylightUI ? '#475569' : '#94A3B8'}
            >
              M{d.month}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-2 pt-2 border-t border-slate-800/30 flex flex-wrap items-center gap-4 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-amber-400">
          <span className="w-3 h-0.5 bg-amber-400 inline-block" />
          <span>Legacy Human Call-Center Spend</span>
        </span>
        <span className="flex items-center gap-1.5 font-semibold text-emerald-500">
          <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
          <span>VoxPulse AI Autonomous Spend</span>
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// 4. MAIN APPLICATION COMPONENT: VOXPULSE AI
// ============================================================================
export default function App() {
  const initialStored = useMemo(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          themeMode: parsed.themeMode === 'daylight' ? 'daylight' : 'dark',
          selectedPersonaId: VOICE_PERSONAS.some((p) => p.id === parsed.selectedPersonaId)
            ? parsed.selectedPersonaId
            : 'aria-sdr',
          voiceStability: typeof parsed.voiceStability === 'number' ? parsed.voiceStability : 78,
          speakingPace: typeof parsed.speakingPace === 'number' ? parsed.speakingPace : 1.05,
          silenceThresholdMs:
            typeof parsed.silenceThresholdMs === 'number' ? parsed.silenceThresholdMs : 260,
          ambiencePct: typeof parsed.ambiencePct === 'number' ? parsed.ambiencePct : 12,
          codeSwitching:
            typeof parsed.codeSwitching === 'boolean' ? parsed.codeSwitching : true,
          hipaaRedaction:
            typeof parsed.hipaaRedaction === 'boolean' ? parsed.hipaaRedaction : true,
          monthlyMinutes:
            typeof parsed.monthlyMinutes === 'number' ? parsed.monthlyMinutes : 180000,
          avgHandleMins: typeof parsed.avgHandleMins === 'number' ? parsed.avgHandleMins : 4.5,
          agentHourlyCost:
            typeof parsed.agentHourlyCost === 'number' ? parsed.agentHourlyCost : 34,
          containmentPct: typeof parsed.containmentPct === 'number' ? parsed.containmentPct : 76
        };
      }
    } catch {
      // Fallback cleanly
    }
    return {
      themeMode: 'dark',
      selectedPersonaId: 'aria-sdr',
      voiceStability: 78,
      speakingPace: 1.05,
      silenceThresholdMs: 260,
      ambiencePct: 12,
      codeSwitching: true,
      hipaaRedaction: true,
      monthlyMinutes: 180000,
      avgHandleMins: 4.5,
      agentHourlyCost: 34,
      containmentPct: 76
    };
  }, []);

  // Top Voice Command Header & Navigation State
  const [activeTab, setActiveTab] = useState('stage'); // 'stage' | 'roi' | 'prosody' | 'logs'
  const [themeMode, setThemeMode] = useState(initialStored.themeMode);
  const [selectedPersonaId, setSelectedPersonaId] = useState(initialStored.selectedPersonaId);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [toastBanner, setToastBanner] = useState('');

  // Module 1: Live Acoustic Stage & Call Simulation State
  const [isCallActive, setIsCallActive] = useState(true);
  const [turnIndex, setTurnIndex] = useState(0);
  const [isBargeInTriggered, setIsBargeInTriggered] = useState(false);
  const [callLogs, setCallLogs] = useState(INITIAL_CALL_LOGS);
  const [selectedCallId, setSelectedCallId] = useState(INITIAL_CALL_LOGS[0].id);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Module 2: Call-Center ROI Simulator State
  const [monthlyMinutes, setMonthlyMinutes] = useState(initialStored.monthlyMinutes);
  const [avgHandleMins, setAvgHandleMins] = useState(initialStored.avgHandleMins);
  const [agentHourlyCost, setAgentHourlyCost] = useState(initialStored.agentHourlyCost);
  const [containmentPct, setContainmentPct] = useState(initialStored.containmentPct);
  const [copiedRoiBrief, setCopiedRoiBrief] = useState(false);

  // Module 3: Voice Prosody & Barge-In Lab State
  const [voiceStability, setVoiceStability] = useState(initialStored.voiceStability);
  const [speakingPace, setSpeakingPace] = useState(initialStored.speakingPace);
  const [silenceThresholdMs, setSilenceThresholdMs] = useState(initialStored.silenceThresholdMs);
  const [ambiencePct, setAmbiencePct] = useState(initialStored.ambiencePct);
  const [codeSwitching, setCodeSwitching] = useState(initialStored.codeSwitching);
  const [hipaaRedaction, setHipaaRedaction] = useState(initialStored.hipaaRedaction);

  // Module 4: Live SIP / WebRTC Call Logs State
  const [dispositionFilter, setDispositionFilter] = useState('All');
  const [logSearch, setLogSearch] = useState('');

  // Persist user preferences in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          themeMode,
          selectedPersonaId,
          voiceStability,
          speakingPace,
          silenceThresholdMs,
          ambiencePct,
          codeSwitching,
          hipaaRedaction,
          monthlyMinutes,
          avgHandleMins,
          agentHourlyCost,
          containmentPct
        })
      );
    } catch {
      // Ignore storage quota warnings
    }
  }, [
    agentHourlyCost,
    ambiencePct,
    avgHandleMins,
    codeSwitching,
    containmentPct,
    hipaaRedaction,
    monthlyMinutes,
    selectedPersonaId,
    silenceThresholdMs,
    speakingPace,
    themeMode,
    voiceStability
  ]);

  useEffect(() => {
    if (!toastBanner) return;
    const t = setTimeout(() => setToastBanner(''), 3200);
    return () => clearTimeout(t);
  }, [toastBanner]);

  const currentPersona = useMemo(
    () => VOICE_PERSONAS.find((p) => p.id === selectedPersonaId) || VOICE_PERSONAS[0],
    [selectedPersonaId]
  );

  // Advance conversation turns automatically while call demo plays
  useEffect(() => {
    if (!isCallActive) return;
    const interval = setInterval(() => {
      setTurnIndex((idx) => (idx + 1) % currentPersona.scriptTurns.length);
      setIsBargeInTriggered(false);
    }, 3200);
    return () => clearInterval(interval);
  }, [currentPersona.scriptTurns.length, isCallActive]);

  const activeTurn =
    currentPersona.scriptTurns[turnIndex % currentPersona.scriptTurns.length];

  const selectedCall = useMemo(
    () => callLogs.find((c) => c.id === selectedCallId) || callLogs[0],
    [callLogs, selectedCallId]
  );

  // ==========================================================================
  // LIVE LATENCY, CONCURRENCY & CALL-CENTER ROI CALCULATIONS
  // ==========================================================================
  const voiceMetrics = useMemo(() => {
    const paceFactor = speakingPace > 1.0 ? -4 : 3;
    const stabilityFactor = voiceStability > 80 ? 2 : 0;
    const sttMs = Math.max(42, currentPersona.baseSttMs + (codeSwitching ? 5 : 0));
    const llmMs = Math.max(76, currentPersona.baseLlmMs + paceFactor);
    const ttsMs = Math.max(48, currentPersona.baseTtsMs + stabilityFactor);
    const totalLatencyMs = sttMs + llmMs + ttsMs;

    const humanMonthlySpend =
      (monthlyMinutes / 60) * agentHourlyCost * (containmentPct / 100);
    const aiMonthlySpend =
      (monthlyMinutes * 0.07) + (monthlyMinutes * ((100 - containmentPct) / 100) / 60) * agentHourlyCost;
    const annualSavingsUsd = Math.max(120000, (humanMonthlySpend - aiMonthlySpend) * 12);

    return {
      sttMs,
      llmMs,
      ttsMs,
      totalLatencyMs,
      concurrentLines: currentPersona.concurrentCalls + (isCallActive ? 1 : 0),
      conversionPct: currentPersona.conversionPct,
      annualSavingsUsd,
      humanMonthlySpend,
      aiMonthlySpend
    };
  }, [
    agentHourlyCost,
    codeSwitching,
    containmentPct,
    currentPersona,
    isCallActive,
    monthlyMinutes,
    speakingPace,
    voiceStability
  ]);

  // 12-Month Cumulative Human Call-Center vs VoxPulse AI Spend Series
  const roiMonthlySeries = useMemo(() => {
    const series = [];
    for (let m = 1; m <= 12; m++) {
      series.push({
        month: m,
        humanCumulative: voiceMetrics.humanMonthlySpend * m,
        aiCumulative: voiceMetrics.aiMonthlySpend * m
      });
    }
    return series;
  }, [voiceMetrics.aiMonthlySpend, voiceMetrics.humanMonthlySpend]);

  const filteredCallLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return callLogs.filter((c) => {
      const matchesDisp =
        dispositionFilter === 'All' || c.disposition === dispositionFilter;
      const matchesQuery =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.callerLabel.toLowerCase().includes(q) ||
        c.transcriptSnippet.toLowerCase().includes(q);
      return matchesDisp && matchesQuery;
    });
  }, [callLogs, dispositionFilter, logSearch]);

  // ==========================================================================
  // INTERACTION HANDLERS
  // ==========================================================================
  const handleSimulateInboundCall = () => {
    setActiveTab('stage');
    setIsCallActive(true);
    setTurnIndex(0);
    setIsBargeInTriggered(false);

    const newCall = {
      id: `CALL-${Math.floor(90420 + Math.random() * 579)}`,
      callerLabel: 'Live Inbound Caller • WebRTC Stream',
      personaName: currentPersona.name,
      disposition: 'Demo Booked',
      durationSec: Math.round(avgHandleMins * 32),
      latencyMs: voiceMetrics.totalLatencyMs,
      costUsd: '$0.16',
      sentiment: 'Engaged (0.95)',
      toolsUsed: ['check_calendar_slots()', 'book_demo_meeting()', 'send_sms_confirmation()'],
      transcriptSnippet: `Live ${currentPersona.name} session: calendar check, slot booking & SMS dispatch.`
    };
    setCallLogs((prev) => [newCall, ...prev]);
    setSelectedCallId(newCall.id);
    setToastBanner(`Simulated live inbound call with ${currentPersona.name} (${voiceMetrics.totalLatencyMs}ms)`);
  };

  const handleTriggerBargeIn = () => {
    setIsBargeInTriggered(true);
    setTurnIndex((idx) => (idx + 1) % currentPersona.scriptTurns.length);
    setToastBanner('User Barge-In triggered: Neural TTS yielded in 128ms & pivoted to caller');
  };

  const applyRoiPreset = (preset) => {
    if (preset === 'support') {
      setMonthlyMinutes(240000);
      setAvgHandleMins(5.2);
      setAgentHourlyCost(32);
      setContainmentPct(82);
    } else if (preset === 'sales') {
      setMonthlyMinutes(160000);
      setAvgHandleMins(3.4);
      setAgentHourlyCost(44);
      setContainmentPct(68);
    } else if (preset === 'health') {
      setMonthlyMinutes(195000);
      setAvgHandleMins(4.8);
      setAgentHourlyCost(38);
      setContainmentPct(79);
    }
  };

  const handleCopyRoiBrief = () => {
    const summary = [
      `VoxPulse AI — Voice AI ROI Brief (${currentPersona.shortLabel})`,
      `• Turnaround Latency: ${voiceMetrics.totalLatencyMs}ms (STT ${voiceMetrics.sttMs}ms + LLM ${voiceMetrics.llmMs}ms + TTS ${voiceMetrics.ttsMs}ms)`,
      `• Monthly Volume: ${monthlyMinutes.toLocaleString()} mins @ ${containmentPct}% AI Containment`,
      `• Projected Annual Call-Center Savings: ${formatCompactDollars(voiceMetrics.annualSavingsUsd)} / yr`
    ].join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(summary).catch(() => {});
    }
    setCopiedRoiBrief(true);
    setToastBanner('Voice AI ROI Brief copied to clipboard');
    setTimeout(() => setCopiedRoiBrief(false), 2500);
  };

  const handleExportCallCsv = () => {
    const rows = [
      ['VOXPULSE AI — SIP / WEBRTC CALL ANALYTICS LEDGER'],
      ['Active Persona', currentPersona.shortLabel],
      ['Turnaround Latency', `${voiceMetrics.totalLatencyMs} ms`],
      ['Annual Call-Center Savings', formatCompactDollars(voiceMetrics.annualSavingsUsd)],
      [],
      ['Call ID', 'Caller / Account', 'Agent', 'Disposition', 'Duration (s)', 'Latency (ms)', 'Cost', 'Sentiment'],
      ...callLogs.map((c) => [
        c.id,
        `"${c.callerLabel.replace(/"/g, '""')}"`,
        c.personaName,
        c.disposition,
        c.durationSec,
        c.latencyMs,
        c.costUsd,
        `"${c.sentiment}"`
      ])
    ];

    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `VoxPulse-${currentPersona.code}-CallAnalytics.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setToastBanner('Call Analytics (.CSV) exported');
  };

  const isDaylightUI = themeMode === 'daylight';
  const pageBg = isDaylightUI ? 'bg-[#F8FAFC] text-slate-900' : 'bg-[#05070C] text-slate-100';
  const headerBg = isDaylightUI
    ? 'bg-white/95 border-slate-200'
    : 'bg-[#05070C]/90 border-slate-800/90';
  const cardBg = isDaylightUI
    ? 'bg-white border-slate-200 shadow-sm'
    : 'bg-[#0B1018] border-slate-800/90 shadow-xl';
  const subPanelBg = isDaylightUI
    ? 'bg-slate-50 border-slate-200'
    : 'bg-[#080C14] border-slate-800/80';
  const mutedText = isDaylightUI ? 'text-slate-500' : 'text-slate-400';

  return (
    <div
      className={`min-h-screen w-full transition-colors duration-300 overflow-x-hidden flex flex-col ${pageBg}`}
    >
      {/* Toast Feedback Banner */}
      {toastBanner && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-sky-400 text-slate-950 text-xs sm:text-sm font-bold shadow-2xl flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toastBanner}</span>
        </div>
      )}

      {/* ====================================================================
          TOP VOICE COMMAND HEADER & 4 CORE MODULES
         ==================================================================== */}
      <header className={`sticky top-0 z-30 w-full border-b backdrop-blur-xl ${headerBg}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand Crest + Voice Agent Persona Selector */}
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                  isDaylightUI
                    ? 'bg-sky-50 border-sky-300 text-sky-600'
                    : 'bg-sky-400/15 border-sky-400/40 text-sky-400'
                }`}
              >
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-sm sm:text-base tracking-tight block leading-none">
                  VoxPulse AI
                </span>
                <span
                  className={`text-[10px] uppercase tracking-[0.2em] font-semibold ${mutedText}`}
                >
                  Voice Agent &amp; Call-Center OS
                </span>
              </div>
            </div>

            <select
              aria-label="Select Voice Agent Persona"
              value={selectedPersonaId}
              onChange={(e) => {
                setSelectedPersonaId(e.target.value);
                setTurnIndex(0);
              }}
              className={`pl-3 pr-8 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer focus:outline-none ${
                isDaylightUI
                  ? 'bg-slate-100 border-slate-300 text-slate-800 hover:border-sky-500'
                  : 'bg-[#0B1018] border-slate-700 text-slate-100 hover:border-sky-400/60'
              }`}
            >
              {VOICE_PERSONAS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.shortLabel}
                </option>
              ))}
            </select>
          </div>

          {/* Right Controls: Simulate Live Inbound Call, Daylight/Dark Toggle & ? Guide */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSimulateInboundCall}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-sky-400 hover:bg-sky-300 text-slate-950 shadow-md shadow-sky-400/20 flex items-center gap-1.5 transition cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Simulate Live Inbound Call</span>
            </button>

            <button
              type="button"
              onClick={() => setThemeMode((t) => (t === 'dark' ? 'daylight' : 'dark'))}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition cursor-pointer ${
                isDaylightUI
                  ? 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                  : 'bg-[#0B1018] border-slate-700 text-slate-200 hover:border-slate-500'
              }`}
            >
              {isDaylightUI ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-violet-400" />
                  <span className="hidden sm:inline">Voice Obsidian</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Daylight Studio</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsGuideOpen(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition cursor-pointer ${
                isDaylightUI
                  ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  : 'bg-[#0B1018] border-slate-700 text-slate-200 hover:border-slate-500'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 text-sky-400" />
              <span>? Guide</span>
            </button>
          </div>
        </div>

        {/* 4 Core Module Navigation Pills */}
        <div
          className={`border-t ${
            isDaylightUI
              ? 'border-slate-200/80 bg-slate-50/90'
              : 'border-slate-800/80 bg-[#080C14]/90'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center gap-2">
            {[
              { id: 'stage', label: '01. Live Acoustic Stage', icon: Radio },
              { id: 'roi', label: '02. Call-Center ROI Sim', icon: Gauge },
              { id: 'prosody', label: '03. Voice & Barge-In Lab', icon: Sliders },
              { id: 'logs', label: '04. Call Logs & Transcripts', icon: MessageSquare }
            ].map((tab) => {
              const IconComp = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                    isActive
                      ? 'bg-sky-400 text-slate-950 font-bold shadow-md shadow-sky-400/20'
                      : isDaylightUI
                      ? 'text-slate-600 hover:bg-slate-200/70'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* ====================================================================
          MAIN VOICE ENGINEERING WORKSPACE
         ==================================================================== */}
      <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 flex-1 flex flex-col gap-5">
        {/* TOP 4 LIVE VOICE TELEMETRY KPI CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* KPI 1: End-to-End Voice Latency */}
          <div className={`rounded-2xl p-4 border ${cardBg}`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedText}`}>
                End-to-End Voice Latency
              </span>
              <Zap className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-sky-400">
              {voiceMetrics.totalLatencyMs} ms Turnaround
            </p>
            <p className={`text-xs font-medium mt-1 ${mutedText}`}>
              STT {voiceMetrics.sttMs}ms + LLM {voiceMetrics.llmMs}ms + TTS {voiceMetrics.ttsMs}ms
            </p>
          </div>

          {/* KPI 2: Concurrent SIP / WebRTC Lines */}
          <div className={`rounded-2xl p-4 border ${cardBg}`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedText}`}>
                Concurrent SIP / WebRTC Lines
              </span>
              <Activity className="w-4 h-4 text-violet-400" />
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-violet-400">
              {voiceMetrics.concurrentLines} Active Calls
            </p>
            <p className={`text-xs font-medium mt-1 ${mutedText}`}>99.98% Carrier Uptime</p>
          </div>

          {/* KPI 3: Autonomous Goal Conversion */}
          <div className={`rounded-2xl p-4 border ${cardBg}`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedText}`}>
                Autonomous Goal Conversion
              </span>
              <Sparkles className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-emerald-500">
              {voiceMetrics.conversionPct}% Booked / Resolved
            </p>
            <p className="text-xs text-sky-400 font-medium mt-1">+2.9x vs IVR</p>
          </div>

          {/* KPI 4: Annual Call-Center Savings */}
          <div className={`rounded-2xl p-4 border ${cardBg}`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedText}`}>
                Annual Call-Center Savings
              </span>
              <DollarSign className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight">
              {formatCompactDollars(voiceMetrics.annualSavingsUsd)} / yr
            </p>
            <p className="text-xs text-emerald-500 font-medium mt-1">$0.07/min All-In Cost</p>
          </div>
        </section>

        {/* ==================================================================
            MODULE 1: INTERACTIVE ACOUSTIC WAVEFORM STAGE & LIVE CALL SIMULATOR
           ================================================================== */}
        {activeTab === 'stage' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left/Center (7 Cols): Acoustic Waveform SVG + Play/Barge-In Controls + Recent Calls */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className={`rounded-3xl p-4 sm:p-5 border flex flex-col gap-3.5 ${cardBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCallActive((a) => !a)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-sky-400 hover:bg-sky-300 text-slate-950 flex items-center gap-1.5 transition cursor-pointer"
                    >
                      {isCallActive ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pause Call Demo</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Play Call Demo</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleTriggerBargeIn}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Trigger User Interruption (Barge-In)</span>
                    </button>
                  </div>

                  <span className="text-xs font-mono text-emerald-500 font-bold">
                    {voiceMetrics.totalLatencyMs}ms Turnaround
                  </span>
                </div>

                {/* Dual-Channel Acoustic Waveform & 3-Stage Latency Waterfall SVG */}
                <AcousticStageSVG
                  isCallActive={isCallActive}
                  isBargeInTriggered={isBargeInTriggered}
                  activeSpeaker={activeTurn.speaker}
                  sttMs={voiceMetrics.sttMs}
                  llmMs={voiceMetrics.llmMs}
                  ttsMs={voiceMetrics.ttsMs}
                  personaName={currentPersona.name}
                />

                {/* Recent Call Stream (Click any call to open Inspector Drawer) */}
                <div className="pt-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
                      Recent Call Stream (Click to Inspect)
                    </span>
                    <span className="text-[11px] font-mono text-sky-400">
                      {callLogs.length} Logged Sessions
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {callLogs.slice(0, 4).map((call) => (
                      <button
                        key={call.id}
                        type="button"
                        onClick={() => {
                          setSelectedCallId(call.id);
                          setIsDrawerOpen(true);
                        }}
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                          call.id === selectedCallId
                            ? 'border-sky-400 bg-sky-400/10'
                            : `${subPanelBg} hover:border-sky-400/50`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-sky-400">
                            {call.id}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-500">
                            {call.disposition}
                          </span>
                        </div>
                        <p className="text-xs font-bold truncate mt-0.5">{call.callerLabel}</p>
                        <p className={`text-[10px] font-mono mt-1 ${mutedText}`}>
                          {call.latencyMs}ms • {call.costUsd} • {call.sentiment}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right (5 Cols): Live Transcript & Function-Call Stream */}
            <div className={`lg:col-span-5 rounded-3xl p-5 border flex flex-col gap-3.5 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-violet-400">
                    Real-Time ASR &amp; Tool Invocation
                  </span>
                  <h2 className="text-base font-bold mt-0.5">
                    Live Transcript &amp; Function-Call Stream
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 border border-emerald-500/40 text-emerald-500">
                  {isCallActive ? 'LIVE WEBRTC' : 'PAUSED'}
                </span>
              </div>

              <div className="space-y-2.5">
                {currentPersona.scriptTurns.map((turn, idx) => {
                  const isCurrent = idx === turnIndex % currentPersona.scriptTurns.length;
                  const isAgent = turn.speaker === 'agent';
                  return (
                    <div
                      key={idx}
                      onClick={() => setTurnIndex(idx)}
                      className={`p-3.5 rounded-2xl border transition cursor-pointer ${
                        isCurrent
                          ? isAgent
                            ? 'border-violet-400 bg-violet-500/10'
                            : 'border-sky-400 bg-sky-400/10'
                          : `${subPanelBg} opacity-75 hover:opacity-100`
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold mb-1">
                        <span className={isAgent ? 'text-violet-400' : 'text-sky-400'}>
                          {isAgent ? `${currentPersona.name.toUpperCase()} (AI VOICE)` : 'CALLER'}
                        </span>
                        <span className={mutedText}>TURN 0{idx + 1}</span>
                      </div>

                      <p className="text-xs sm:text-sm leading-relaxed">{turn.text}</p>

                      {turn.toolCall && (
                        <div className="mt-2 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-mono text-[11px] text-emerald-500">
                          ⚡ {turn.toolCall}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ==================================================================
            MODULE 2: CALL-CENTER AUTOMATION & CONCURRENCY ROI SIMULATOR
           ================================================================== */}
        {activeTab === 'roi' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left (5 Cols): Presets & 4 Call-Center Sliders */}
            <div className={`lg:col-span-5 rounded-3xl p-5 border flex flex-col gap-5 ${cardBg}`}>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                    Enterprise Voice Economics Lab
                  </span>
                  <Sliders className="w-4 h-4 text-sky-400" />
                </div>

                {/* 3 One-Click Presets */}
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {[
                    { id: 'support', label: 'High-Volume Support Desk' },
                    { id: 'sales', label: 'Outbound AI Sales Blitz' },
                    { id: 'health', label: 'Healthcare Triage Network' }
                  ].map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyRoiPreset(preset.id)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                        isDaylightUI
                          ? 'bg-slate-100 border-slate-300 text-slate-800 hover:border-sky-500 hover:bg-sky-50'
                          : 'bg-[#080C14] border-slate-700 text-slate-200 hover:border-sky-400/60 hover:bg-sky-400/10'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4 Interactive Sliders */}
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Monthly Inbound &amp; Outbound Call Minutes</span>
                    <span className="font-mono text-sky-400">
                      {monthlyMinutes.toLocaleString()} mins/mo
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10000}
                    max={500000}
                    step={5000}
                    value={monthlyMinutes}
                    onChange={(e) => setMonthlyMinutes(Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Average Call Handle Duration</span>
                    <span className="font-mono text-violet-400">
                      {avgHandleMins.toFixed(1)} mins
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.5}
                    max={12.0}
                    step={0.5}
                    value={avgHandleMins}
                    onChange={(e) => setAvgHandleMins(Number(e.target.value))}
                    className="w-full accent-violet-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Human Agent Cost per Hour</span>
                    <span className="font-mono text-amber-400">${agentHourlyCost}/hr</span>
                  </div>
                  <input
                    type="range"
                    min={18}
                    max={65}
                    step={1}
                    value={agentHourlyCost}
                    onChange={(e) => setAgentHourlyCost(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Autonomous AI Containment Rate</span>
                    <span className="font-mono text-emerald-500">{containmentPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={45}
                    max={95}
                    step={1}
                    value={containmentPct}
                    onChange={(e) => setContainmentPct(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyRoiBrief}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {copiedRoiBrief ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Copied ROI Brief!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Voice AI ROI Brief</span>
                  </>
                )}
              </button>
            </div>

            {/* Right (7 Cols): 12-Month Human Call-Center vs VoxPulse AI Spend SVG */}
            <div className={`lg:col-span-7 rounded-3xl p-5 border flex flex-col gap-4 ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                    12-Month Cumulative Spend Trajectory
                  </span>
                  <h2 className="text-base sm:text-lg font-bold mt-0.5">
                    Human Call-Center Spend vs. VoxPulse AI Autonomous Spend
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 border border-emerald-500/40 text-emerald-500">
                  {formatCompactDollars(voiceMetrics.annualSavingsUsd)} Saved / yr
                </span>
              </div>

              <CallCenterRoiChartSVG
                monthlySeries={roiMonthlySeries}
                isDaylightUI={isDaylightUI}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className={`p-3.5 rounded-2xl border ${subPanelBg}`}>
                  <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>
                    12-Mo Legacy Spend
                  </p>
                  <p className="text-lg font-bold text-amber-400 mt-1">
                    {formatCompactDollars(voiceMetrics.humanMonthlySpend * 12)}
                  </p>
                </div>
                <div className={`p-3.5 rounded-2xl border ${subPanelBg}`}>
                  <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>
                    12-Mo VoxPulse AI Spend
                  </p>
                  <p className="text-lg font-bold text-sky-400 mt-1">
                    {formatCompactDollars(voiceMetrics.aiMonthlySpend * 12)}
                  </p>
                </div>
                <div className={`p-3.5 rounded-2xl border ${subPanelBg}`}>
                  <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>
                    Payback Window
                  </p>
                  <p className="text-lg font-bold text-emerald-500 mt-1">&lt; 14 Days</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ==================================================================
            MODULE 3: VOICE PROSODY, EMOTION & BARGE-IN TUNING LAB
           ================================================================== */}
        {activeTab === 'prosody' && (
          <section className={`rounded-3xl p-5 border flex flex-col gap-5 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-violet-400">
                  Neural Synthesis, VAD Endpointing &amp; Compliance
                </span>
                <h2 className="text-base sm:text-lg font-bold mt-0.5">
                  Voice Prosody, Emotion &amp; Barge-In Tuning Lab
                </h2>
              </div>
              <span className="text-xs font-mono text-sky-400">
                Active Turnaround: {voiceMetrics.totalLatencyMs}ms
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Voice Stability &amp; Warmth</span>
                    <span className="font-mono text-violet-400">{voiceStability}%</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    step={2}
                    value={voiceStability}
                    onChange={(e) => setVoiceStability(Number(e.target.value))}
                    className="w-full accent-violet-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Speaking Pace</span>
                    <span className="font-mono text-sky-400">{speakingPace.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.3}
                    step={0.05}
                    value={speakingPace}
                    onChange={(e) => setSpeakingPace(Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Endpointing Silence Threshold</span>
                    <span className="font-mono text-amber-400">{silenceThresholdMs}ms</span>
                  </div>
                  <input
                    type="range"
                    min={150}
                    max={600}
                    step={10}
                    value={silenceThresholdMs}
                    onChange={(e) => setSilenceThresholdMs(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Background Office Ambience</span>
                    <span className="font-mono text-emerald-500">{ambiencePct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={2}
                    value={ambiencePct}
                    onChange={(e) => setAmbiencePct(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Toggleable Multi-Lingual Code-Switching & HIPAA / PCI Redaction Switches */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/30">
              <button
                type="button"
                onClick={() => setCodeSwitching((v) => !v)}
                className={`p-4 rounded-2xl border text-left flex items-center justify-between transition cursor-pointer ${
                  codeSwitching
                    ? 'bg-sky-400/10 border-sky-400 text-sky-400'
                    : `${subPanelBg} ${mutedText}`
                }`}
              >
                <div>
                  <p className="text-xs sm:text-sm font-bold">
                    Multi-Lingual Code-Switching (EN / HI / ES)
                  </p>
                  <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                    Real-time language detection across English, Hindi &amp; Spanish
                  </p>
                </div>
                <span className="text-xs font-mono font-bold">
                  {codeSwitching ? 'ENABLED' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setHipaaRedaction((v) => !v)}
                className={`p-4 rounded-2xl border text-left flex items-center justify-between transition cursor-pointer ${
                  hipaaRedaction
                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500'
                    : `${subPanelBg} ${mutedText}`
                }`}
              >
                <div>
                  <p className="text-xs sm:text-sm font-bold">HIPAA / PCI Redaction Mode</p>
                  <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                    Masks card numbers, SSNs &amp; PHI from transcript storage
                  </p>
                </div>
                <span className="text-xs font-mono font-bold">
                  {hipaaRedaction ? 'ACTIVE' : 'OFF'}
                </span>
              </button>
            </div>
          </section>
        )}

        {/* ==================================================================
            MODULE 4: LIVE SIP / WEBRTC CALL LOGS & OUTCOME LEDGER
           ================================================================== */}
        {activeTab === 'logs' && (
          <section className={`rounded-3xl p-5 border flex flex-col gap-4 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  SIP Trunk &amp; WebRTC Session Disposition Registry
                </span>
                <h2 className="text-base sm:text-lg font-bold mt-0.5">
                  Live SIP / WebRTC Call Logs &amp; Outcome Ledger
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-full sm:w-52">
                  <Search
                    className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`}
                  />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Search caller or transcript..."
                    className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs border focus:outline-none ${
                      isDaylightUI
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#080C14] border-slate-700 text-slate-100'
                    }`}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExportCallCsv}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-400 hover:bg-sky-300 text-slate-950 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Call Analytics (.CSV)</span>
                </button>
              </div>
            </div>

            {/* Disposition Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {['All', 'Demo Booked', 'Ticket Resolved', 'Escalated to Human'].map((disp) => (
                <button
                  key={disp}
                  type="button"
                  onClick={() => setDispositionFilter(disp)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    dispositionFilter === disp
                      ? 'bg-sky-400 border-sky-400 text-slate-950 font-bold'
                      : `${subPanelBg} hover:border-sky-400/50`
                  }`}
                >
                  {disp}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-800/40">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr
                    className={
                      isDaylightUI
                        ? 'bg-slate-100 text-slate-600 border-b border-slate-200'
                        : 'bg-[#080C14] text-slate-400 border-b border-slate-800'
                    }
                  >
                    <th className="py-2.5 px-3.5 font-semibold">Call ID</th>
                    <th className="py-2.5 px-3.5 font-semibold">Caller &amp; Transcript Outcome</th>
                    <th className="py-2.5 px-3.5 font-semibold hidden md:table-cell">Latency / Cost</th>
                    <th className="py-2.5 px-3.5 font-semibold">Disposition</th>
                    <th className="py-2.5 px-3.5 font-semibold text-right">Sentiment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/30">
                  {filteredCallLogs.map((call) => (
                    <tr
                      key={call.id}
                      onClick={() => {
                        setSelectedCallId(call.id);
                        setIsDrawerOpen(true);
                      }}
                      className={`cursor-pointer ${
                        isDaylightUI ? 'hover:bg-slate-50' : 'hover:bg-slate-800/30'
                      }`}
                    >
                      <td className="py-3 px-3.5 font-mono text-[11px] text-sky-400 whitespace-nowrap">
                        {call.id}
                      </td>
                      <td className="py-3 px-3.5">
                        <p className="font-bold">
                          {call.callerLabel} • <span className="font-normal">{call.personaName}</span>
                        </p>
                        <p className={`text-[11px] mt-0.5 ${mutedText}`}>{call.transcriptSnippet}</p>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-violet-400 hidden md:table-cell whitespace-nowrap">
                        {call.latencyMs}ms • {call.costUsd}
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border ${
                            call.disposition === 'Demo Booked'
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                              : call.disposition === 'Ticket Resolved'
                              ? 'bg-sky-400/15 border-sky-400/40 text-sky-400'
                              : 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                          }`}
                        >
                          {call.disposition}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-right whitespace-nowrap text-emerald-500">
                        {call.sentiment}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* ====================================================================
          SLIDE-OVER CALL RECORDING, SENTIMENT & FUNCTION-CALL INSPECTOR DRAWER
         ==================================================================== */}
      {isDrawerOpen && selectedCall && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex justify-end">
          <div
            className={`w-full max-w-md h-full border-l p-6 flex flex-col justify-between overflow-y-auto ${cardBg}`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono font-bold text-sky-400">
                    {selectedCall.id} • {selectedCall.disposition.toUpperCase()}
                  </span>
                  <h3 className="text-xl font-bold mt-0.5">{selectedCall.callerLabel}</h3>
                  <p className={`text-xs mt-0.5 ${mutedText}`}>
                    Agent: {selectedCall.personaName} • {selectedCall.durationSec}s Duration
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label="Close Call Inspector Drawer"
                  className="w-8 h-8 rounded-full border border-slate-700/60 flex items-center justify-center hover:bg-slate-800/40 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className={`p-4 rounded-2xl border ${subPanelBg}`}>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>
                  Call Summary &amp; Outcome
                </span>
                <p className="text-xs sm:text-sm mt-1 leading-relaxed">
                  {selectedCall.transcriptSnippet}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className={`p-3.5 rounded-2xl border ${subPanelBg}`}>
                  <span className={`text-[11px] font-semibold ${mutedText}`}>Turnaround Latency</span>
                  <p className="text-xl font-bold font-mono text-sky-400 mt-1">
                    {selectedCall.latencyMs}ms
                  </p>
                </div>
                <div className={`p-3.5 rounded-2xl border ${subPanelBg}`}>
                  <span className={`text-[11px] font-semibold ${mutedText}`}>Sentiment Score</span>
                  <p className="text-sm font-bold font-mono text-emerald-500 mt-1.5">
                    {selectedCall.sentiment}
                  </p>
                </div>
              </div>

              <div className={`p-4 rounded-2xl border space-y-2 ${subPanelBg}`}>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>
                  Function Calls Invoked
                </span>
                {selectedCall.toolsUsed.map((fn) => (
                  <div
                    key={fn}
                    className="px-2.5 py-1.5 rounded-lg bg-violet-500/10 border border-violet-400/30 font-mono text-xs text-violet-400"
                  >
                    ⚡ {fn}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              className="w-full py-3 rounded-2xl text-xs font-bold bg-sky-400 hover:bg-sky-300 text-slate-950 transition cursor-pointer mt-4"
            >
              Done Inspecting Call
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          VOICE AI OPERATIONS GUIDE MODAL ('? Guide')
         ==================================================================== */}
      {isGuideOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`relative w-full max-w-xl rounded-3xl p-6 sm:p-7 border ${cardBg}`}>
            <button
              type="button"
              onClick={() => setIsGuideOpen(false)}
              aria-label="Close Voice AI Guide"
              className="absolute top-4 right-4 w-8 h-8 rounded-full border border-slate-700/60 flex items-center justify-center hover:bg-slate-800/40 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">
              VoxPulse AI • Voice Engineering Playbook
            </span>
            <h3 className="text-xl font-bold mt-1 mb-4">
              Benchmark Sub-250ms Voice Loops, Barge-In &amp; Call-Center ROI
            </h3>

            <div className="space-y-3 text-xs sm:text-sm leading-relaxed">
              <div className={`p-3.5 rounded-2xl border ${subPanelBg}`}>
                <p className="font-bold text-sky-400 mb-1">01. Live Acoustic Stage</p>
                <p className={mutedText}>
                  Switch voice personas, play/pause simulated calls, trigger{' '}
                  <strong>User Interruption (Barge-In)</strong>, watch real-time function calls, and
                  inspect any call session in the slide-over drawer.
                </p>
              </div>
              <div className={`p-3.5 rounded-2xl border ${subPanelBg}`}>
                <p className="font-bold text-emerald-500 mb-1">02. Call-Center ROI Sim</p>
                <p className={mutedText}>
                  Adjust monthly call minutes, handle duration, human agent cost/hr, and AI
                  containment rate to compare 12-month legacy vs. VoxPulse AI spend.
                </p>
              </div>
              <div className={`p-3.5 rounded-2xl border ${subPanelBg}`}>
                <p className="font-bold text-violet-400 mb-1">
                  03. Voice &amp; Barge-In Lab &amp; 04. Call Logs
                </p>
                <p className={mutedText}>
                  Tune prosody stability, pace, silence endpointing, and compliance toggles, and
                  export call logs to <code>.CSV</code>.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}