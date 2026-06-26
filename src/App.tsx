import React, { useState, useEffect, useRef } from 'react';
import { AppState, Topic, Round3Student } from './types';
import { TOPICS_DATA } from './data';

// STATIC QUESTIONS POOL FOR ROUND 3
const ROUND3_TOPICS_POOL: Record<string, { en: string; ur: string }[]> = {
  "4": [
    { en: "Our everyday world", ur: "ہماری روزمرہ کی دنیا" }
  ],
  "5": [
    { en: "What does an ideal healthcare system look like?", ur: "ایک مثالی صحت کا نظام کیسا ہوتا ہے؟" }
  ],
  "6": [
    { en: "Importance of Belief’s, ideas and inventions", ur: "عقائد، نظریات اور ایجادات کی اہمیت" },
    { en: "Cultural Impact of the Western Culture on Pakistan and other Asian countries", ur: "پاکستان اور دیگر ایشیائی ممالک پر مغربی ثقافت کے ثقافتی اثرات" }
  ],
  "8": [
    { en: "Impact of Prophet Muhammad on Arabia", ur: "عرب پر حضرت محمد ﷺ کے اثرات" },
    { en: "What qualities do you look for in a leader/caliph.", ur: "آپ ایک رہنما یا خلیفہ میں کیا خصوصیات دیکھتے ہیں؟" }
  ],
  "10": [
    { en: "Ibaadat and Rememberance.", ur: "عبادت اور یادِ الٰہی" }
  ]
};
import TopicWheel from './components/TopicWheel';
import TimerPanel from './components/TimerPanel';
import TopicList from './components/TopicList';
import { motion, AnimatePresence } from 'motion/react';
import {
  playTick,
  playButtonFeedback,
  playBellRinger,
  playCountdownBeep,
  playEndBuzzer
} from './utils/audio';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  Dices,
  Volume2,
  VolumeX,
  HelpCircle,
  Clock,
  Mic,
  Trophy,
  History,
  CheckCircle2,
  ListRestart,
  Settings,
  Maximize2,
  Minimize2,
  Lock,
  Unlock,
  KeyRound,
  ShieldCheck,
  LogOut,
  Eye,
  EyeOff,
  Play,
  Pause,
  Users,
  Award,
  UserPlus,
  Trash2,
  Plus
} from 'lucide-react';

export default function App() {
  // Topics array, loaded from localStorage if existing, otherwise default to TOPICS_DATA
  const [topics, setTopics] = useState<Topic[]>(() => {
    try {
      const saved = localStorage.getItem('debate_topics_v1');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load local topics:', e);
    }
    return TOPICS_DATA;
  });

  // Keep track of disabled topics (inactiveIds)
  const [inactiveIds, setInactiveIds] = useState<Set<number>>(() => {
    try {
      const saved = localStorage.getItem('debate_inactive_ids_v1');
      if (saved) {
        return new Set(JSON.parse(saved));
      }
    } catch (e) {}
    return new Set<number>();
  });

  // App sequence state
  const [state, setState] = useState<AppState>('IDLE');
  const isSpeechPhase = state === 'COUNTDOWN' || state === 'SPEECH_RUNNING' || state === 'SPEECH_DONE';
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);

  // Timers and Countdowns
  const [prepTimeLeft, setPrepTimeLeft] = useState(30);
  const [speechTimeLeft, setSpeechTimeLeft] = useState(120);
  const [countdownNum, setCountdownNum] = useState<string | number>(3);
  const [isTimerPaused, setIsTimerPaused] = useState(false);

  // Audio mute toggle
  const [isMuted, setIsMuted] = useState(false);

  // Hide/Show Organizer console to ensure it's not interactive for the audience
  const [showOrganizerConsole, setShowOrganizerConsole] = useState(false);

  // Fullscreen / Projector Mode state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Round 2 vs. Round 3 configuration state
  const [currentRound, setCurrentRound] = useState<2 | 3>(() => {
    try {
      const saved = localStorage.getItem('current_round_v1');
      if (saved) {
        const val = parseInt(saved, 10);
        if (val === 2 || val === 3) return val as 2 | 3;
      }
    } catch {}
    return 2;
  });

  const [round3Students, setRound3Students] = useState<Round3Student[]>(() => {
    try {
      const saved = localStorage.getItem('debate_round3_students_v2');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 1, className: '', studentName: '', topic: null, isFinished: false, isTopicRevealed: false },
      { id: 2, className: '', studentName: '', topic: null, isFinished: false, isTopicRevealed: false },
      { id: 3, className: '', studentName: '', topic: null, isFinished: false, isTopicRevealed: false },
      { id: 4, className: '', studentName: '', topic: null, isFinished: false, isTopicRevealed: false }
    ];
  });

  const [activeRound3Idx, setActiveRound3Idx] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem('debate_active_round3_idx_v1');
      if (saved && saved !== 'null') return parseInt(saved, 10);
    } catch {}
    return null;
  });

  // Round 3 drawing state
  const [randomlyPickedIdx, setRandomlyPickedIdx] = useState<number | null>(null);
  const [isDrawingSpeaker, setIsDrawingSpeaker] = useState(false);
  const [drawDisplayIdx, setDrawDisplayIdx] = useState<number | null>(null);

  // Sync state modifications to localStorage
  useEffect(() => {
    localStorage.setItem('current_round_v1', currentRound.toString());
  }, [currentRound]);

  useEffect(() => {
    localStorage.setItem('debate_round3_students_v2', JSON.stringify(round3Students));
  }, [round3Students]);

  useEffect(() => {
    localStorage.setItem('debate_active_round3_idx_v1', activeRound3Idx !== null ? activeRound3Idx.toString() : 'null');
  }, [activeRound3Idx]);

  // Admin Authentication states
  const [isAdmin, setIsAdmin] = useState(() => {
    try {
      return localStorage.getItem('isTeamAdmin') === 'true';
    } catch {
      return false;
    }
  });
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Set tab name on mount and keep it persistent
  useEffect(() => {
    document.title = "Time to Speak Wheel";

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    if (!isMuted) playButtonFeedback();

    try {
      if (!document.fullscreenElement && !isFullscreen) {
        const root = document.getElementById('app-root-container');
        if (root) {
          if (root.requestFullscreen) {
            await root.requestFullscreen();
          } else if ((root as any).webkitRequestFullscreen) {
            await (root as any).webkitRequestFullscreen();
          } else {
            setIsFullscreen(true);
          }
        } else {
          setIsFullscreen(true);
        }
      } else {
        if (document.fullscreenElement) {
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if ((document as any).webkitExitFullscreen) {
            await (document as any).webkitExitFullscreen();
          }
        }
        setIsFullscreen(false);
      }
    } catch (err) {
      console.warn("Fullscreen toggle failed, falling back to simulated full viewport layout:", err);
      setIsFullscreen((prev) => !prev);
    }
  };

  const handleResetToWheel = () => {
    if (!isMuted) playButtonFeedback();
    setInactiveIds(new Set<number>());
    setState('IDLE');
    setSelectedTopic(null);
  };

  const handleAdminLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isMuted) playButtonFeedback();
    
    const cleanPassword = passwordInput.trim();
    if (cleanPassword === '2672026') {
      setIsAdmin(true);
      setShowLoginModal(false);
      setLoginError('');
      setPasswordInput('');
      try {
        localStorage.setItem('isTeamAdmin', 'true');
      } catch {}
      setShowOrganizerConsole(false);
      // Trigger a confetti pop for successful login!
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#d99b26', '#f4ebd0', '#0ea5e9']
      });
    } else {
      setLoginError('Invalid Password. Please try again.');
    }
  };

  const handleAdminLogout = () => {
    if (!isMuted) playButtonFeedback();
    setIsAdmin(false);
    setShowOrganizerConsole(false);
    try {
      localStorage.setItem('isTeamAdmin', 'false');
    } catch {}
  };

  // Local storage save effect
  useEffect(() => {
    localStorage.setItem('debate_topics_v1', JSON.stringify(topics));
  }, [topics]);

  useEffect(() => {
    localStorage.setItem('debate_inactive_ids_v1', JSON.stringify(Array.from(inactiveIds)));
  }, [inactiveIds]);

  // Active timers references to orchestrate correct clear intervals
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Preparation Timer Loop
  useEffect(() => {
    if (state === 'PREP_RUNNING' && !isTimerPaused) {
      timerIntervalRef.current = setInterval(() => {
        setPrepTimeLeft((prev) => {
          if (prev <= 1) {
            // Prep completed! Play ringer sound and advance state of play
            clearInterval(timerIntervalRef.current!);
            if (!isMuted) playBellRinger();
            setState('PREP_DONE');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [state, isTimerPaused, isMuted]);

  // 2. Speech Live Timer Loop
  useEffect(() => {
    if (state === 'SPEECH_RUNNING' && !isTimerPaused) {
      timerIntervalRef.current = setInterval(() => {
        setSpeechTimeLeft((prev) => {
          if (prev <= 1) {
            // Speech ended! Sound buzzer and celebrate
            clearInterval(timerIntervalRef.current!);
            handleSpeechFinished();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [state, isTimerPaused, isMuted]);

  // Trigger high-fidelity confetti burst
  const triggerConfettiSuccess = () => {
    // Left side burst
    confetti({
      particleCount: 80,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors: ['#34d399', '#f59e0b', '#60a5fa', '#f472b6']
    });
    // Right side burst
    confetti({
      particleCount: 80,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors: ['#34d399', '#f59e0b', '#60a5fa', '#f472b6']
    });
  };

  const handleSpeechFinished = () => {
    if (!isMuted) playEndBuzzer();
    setState('SPEECH_DONE');
    triggerConfettiSuccess();
    // Do another celebratory burst a bit later
    setTimeout(() => {
      triggerConfettiSuccess();
    }, 600);
  };

  // Keyboard Event Shortcut Orchestration
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore keys when typing inside forms/inputs
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'SELECT' || activeEl.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        handleEnterFlow();
      } else if (e.key === ' ') {
        e.preventDefault();
        handleSpacebarToggle();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleResetBoard();
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state, isMuted, topics, inactiveIds, isTimerPaused, prepTimeLeft, speechTimeLeft, isFullscreen, currentRound, activeRound3Idx, round3Students]);

  // Standard Enter State Sequence Trigger
  const handleEnterFlow = () => {
    if (currentRound === 2) {
      if (state === 'TOPIC_SHOWN') {
        startPrepTimer();
      } else if (state === 'PREP_DONE') {
        startSpeechCountdown();
      } else if (state === 'SPEECH_DONE') {
        handleResetBoard();
      }
    } else {
      // Round 3 Key sequence
      if (state === 'TOPIC_SHOWN') {
        startRound3Speech();
      } else if (state === 'SPEECH_DONE') {
        handleFinishRound3Student();
      }
    }
  };

  const handleSpacebarToggle = () => {
    if (state === 'PREP_RUNNING' || state === 'SPEECH_RUNNING') {
      setIsTimerPaused((prev) => !prev);
      if (!isMuted) playButtonFeedback();
    }
  };

  // State Trigger: Start 30s prep timer (Round 2)
  const startPrepTimer = () => {
    if (!isMuted) playButtonFeedback();
    setPrepTimeLeft(30);
    setIsTimerPaused(false);
    setState('PREP_RUNNING');
  };

  // State Trigger: Start 2m speech timer (Round 3)
  const startRound3Speech = () => {
    if (!isMuted) playButtonFeedback();
    setSpeechTimeLeft(120);
    setIsTimerPaused(false);
    setState('SPEECH_RUNNING');
  };

  const handleFinishRound3Student = () => {
    if (activeRound3Idx !== null) {
      setRound3Students((prev) =>
        prev.map((s, idx) => (idx === activeRound3Idx ? { ...s, isFinished: true } : s))
      );
      setActiveRound3Idx(null);
    }
    setState('IDLE');
  };

  // State Trigger: Start 3-2-1 Countdown Beeps
  const startSpeechCountdown = () => {
    if (!isMuted) playButtonFeedback();
    setState('COUNTDOWN');
    setCountdownNum(3);

    let count = 3;
    if (!isMuted) playCountdownBeep(false);

    const interval = setInterval(() => {
      count--;
      if (count > 0) {
        setCountdownNum(count);
        if (!isMuted) playCountdownBeep(false);
      } else if (count === 0) {
        setCountdownNum('GO!');
        if (!isMuted) playCountdownBeep(true);
      } else {
        clearInterval(interval);
        // Begin 2-minute speech timer immediately!
        setSpeechTimeLeft(120);
        setIsTimerPaused(false);
        setState('SPEECH_RUNNING');
      }
    }, 1000);
  };

  // Reset to initial ready and idle state
  const handleResetBoard = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (!isMuted) playButtonFeedback();
    setState('IDLE');
    setSelectedTopic(null);
    setPrepTimeLeft(30);
    setSpeechTimeLeft(120);
    setIsTimerPaused(false);
    if (currentRound === 3) {
      setActiveRound3Idx(null);
    }
  };

  // Round 3 helpers
  const generateRound3Topics = () => {
    if (!isMuted) playButtonFeedback();

    const updated = round3Students.map(s => ({ ...s, topic: null, isFinished: false, isTopicRevealed: false }));
    
    // Track globally assigned english topics to maximize uniqueness across all students in the generation batch
    const globalAssignedTexts: string[] = [];

    updated.forEach(student => {
      if (!student.className) return;
      const pool = ROUND3_TOPICS_POOL[student.className];
      if (!pool || pool.length === 0) return;

      // 1. Try to find an unused topic from their OWN class pool first
      const ownUnused = pool.filter(topic => !globalAssignedTexts.includes(topic.en));
      let selected = null;

      if (ownUnused.length > 0) {
        selected = ownUnused[Math.floor(Math.random() * ownUnused.length)];
      } else {
        // 2. FALLBACK: Ran out of topics for this class! Try to reuse/grab an unused topic from another class's pool
        const otherPoolsTopics: { en: string; ur: string }[] = [];
        Object.keys(ROUND3_TOPICS_POOL).forEach(cName => {
          if (cName !== student.className) {
            otherPoolsTopics.push(...ROUND3_TOPICS_POOL[cName]);
          }
        });

        const otherUnused = otherPoolsTopics.filter(topic => !globalAssignedTexts.includes(topic.en));
        if (otherUnused.length > 0) {
          selected = otherUnused[Math.floor(Math.random() * otherUnused.length)];
        } else {
          // 3. Ultimate fallback: reuse any topic from their own pool
          selected = pool[Math.floor(Math.random() * pool.length)];
        }
      }

      if (selected) {
        student.topic = {
          textEn: selected.en,
          textUr: selected.ur
        };
        globalAssignedTexts.push(selected.en);
      }
    });

    setRound3Students(updated);
    setRandomlyPickedIdx(null);
    setDrawDisplayIdx(null);
    
    confetti({
      particleCount: 50,
      spread: 60,
      colors: ['#d99b26', '#f4ebd0', '#34d399']
    });
  };

  const handleDrawRandomSpeaker = () => {
    if (!isMuted) playButtonFeedback();
    
    // Filter students who are registered (have a className and name) and not yet finished
    const candidates = round3Students.filter(s => s.className && s.studentName && !s.isFinished);
    if (candidates.length === 0) return;

    setIsDrawingSpeaker(true);
    setRandomlyPickedIdx(null);

    let counter = 0;
    const interval = setInterval(() => {
      const tempIdx = Math.floor(Math.random() * candidates.length);
      const realIdx = round3Students.findIndex(s => s.id === candidates[tempIdx].id);
      setDrawDisplayIdx(realIdx);
      counter++;

      if (counter > 12) {
        clearInterval(interval);
        
        const finalCandidate = candidates[Math.floor(Math.random() * candidates.length)];
        const finalIdx = round3Students.findIndex(s => s.id === finalCandidate.id);
        
        setRandomlyPickedIdx(finalIdx);
        setDrawDisplayIdx(finalIdx);
        setIsDrawingSpeaker(false);

        confetti({
          particleCount: 40,
          spread: 50,
          colors: ['#d99b26', '#f4ebd0']
        });
      }
    }, 120);
  };

  const handleResetRound3 = () => {
    if (!isMuted) playButtonFeedback();
    setRound3Students([
      { id: 1, className: '', studentName: '', topic: null, isFinished: false, isTopicRevealed: false },
      { id: 2, className: '', studentName: '', topic: null, isFinished: false, isTopicRevealed: false },
      { id: 3, className: '', studentName: '', topic: null, isFinished: false, isTopicRevealed: false },
      { id: 4, className: '', studentName: '', topic: null, isFinished: false, isTopicRevealed: false }
    ]);
    setActiveRound3Idx(null);
    setRandomlyPickedIdx(null);
    setDrawDisplayIdx(null);
    setState('IDLE');
  };

  const handleAddRound3Speaker = () => {
    if (!isMuted) playButtonFeedback();
    setRound3Students(prev => {
      const nextId = prev.length > 0 ? Math.max(...prev.map(s => s.id)) + 1 : 1;
      return [
        ...prev,
        { id: nextId, className: '', studentName: '', topic: null, isFinished: false, isTopicRevealed: false }
      ];
    });
  };

  const handleRemoveRound3Speaker = (id: number) => {
    if (!isMuted) playButtonFeedback();
    setRound3Students(prev => {
      if (prev.length <= 1) return prev;
      const updated = prev.filter(s => s.id !== id);
      return updated.map((s, idx) => ({ ...s, id: idx + 1 }));
    });
    setActiveRound3Idx(null);
    setRandomlyPickedIdx(null);
    setDrawDisplayIdx(null);
  };

  // Actions from Subcomponents
  const handleSpinStart = (index: number) => {
    setState('SPINNING');
    setSelectedTopic(null);
  };

  const handleSpinEnd = (topic: Topic) => {
    setSelectedTopic(topic);
    setPrepTimeLeft(30);
    setSpeechTimeLeft(120);
    setIsTimerPaused(false);
    setState('TOPIC_SHOWN');
    
    // Auto-remove standard selected topics from active options and queue
    setInactiveIds((prev) => {
      const next = new Set(prev);
      next.add(topic.id);
      return next;
    });

    // Light confetti burst on slot selection achievement
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.8 },
      colors: [topic.color, '#ffffff', '#fbbf24']
    });
  };

  // Toggle topics inside the accessible configuration list
  const handleToggleTopicActive = (id: number) => {
    if (!isMuted) playButtonFeedback();
    setInactiveIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        // Prevent disabling everything
        if (next.size >= topics.length - 1) {
          return prev;
        }
        next.add(id);
      }
      return next;
    });
  };

  const handleUpdateTopic = (id: number, updated: { textEn: string; textUr: string }) => {
    if (!isMuted) playButtonFeedback();
    setTopics((prev) =>
      prev.map((t) => (t.id === id ? { ...t, textEn: updated.textEn, textUr: updated.textUr } : t))
    );
  };

  const handleAddCustomTopic = (
    textEn: string,
    textUr: string,
    category: 'Society' | 'Relationships' | 'Family' | 'Ethics' | 'Education' | 'Technology'
  ) => {
    if (!isMuted) playButtonFeedback();
    
    // Pick an accent color based on the selected category
    const categoryColors: Record<string, string> = {
      Technology: '#0f766e',  // Teal
      Relationships: '#6d28d9', // Violet
      Family: '#b45309',      // Amber
      Society: '#be185d',     // Rose
      Ethics: '#047857',      // Emerald
      Education: '#4338ca'    // Indigo
    };

    const newTopic: Topic = {
      id: topics.length > 0 ? Math.max(...topics.map(t => t.id)) + 1 : 1,
      textEn,
      textUr,
      category,
      color: categoryColors[category] || '#475569'
    };

    setTopics((prev) => [...prev, newTopic]);
  };

  const handleRemoveTopic = (id: number) => {
    if (!isMuted) playButtonFeedback();
    setTopics((prev) => prev.filter((t) => t.id !== id));
    setInactiveIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleResetToDefaults = () => {
    if (!isMuted) playButtonFeedback();
    setTopics(TOPICS_DATA);
    setInactiveIds(new Set<number>());
  };

  // Select a specific topic directly (bypass spin)
  const handleSelectTopicDirectly = (id: number) => {
    const topic = topics.find((t) => t.id === id);
    if (topic && !inactiveIds.has(id)) {
      handleSpinEnd(topic);
    }
  };

  // Determine active pool (filter out disabled topics)
  const activeTopicsPool = topics.filter((t) => !inactiveIds.has(t.id));

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-poster-bg text-poster-cream font-sans relative flex flex-col justify-between items-center px-4 py-8 overflow-hidden select-none" id="admin-gate-screen">
        {/* Ambient background glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-poster-gold/10 rounded-full blur-3xl pointer-events-none select-none" />
        <div className="absolute -bottom-10 left-1/4 w-[400px] h-[400px] bg-poster-orange/5 rounded-full blur-3xl pointer-events-none select-none" />
        
        {/* Top bar with simple logo / reference */}
        <div className="w-full max-w-lg mt-4 text-center">
          <p className="text-[11.5px] font-mono tracking-[0.35em] text-poster-gold uppercase font-black">
            Inaara Garden REC Presents
          </p>
        </div>

        {/* Central Card */}
        <div className="w-full max-w-md my-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 25 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-full bg-poster-card border-2 border-poster-gold rounded-3xl p-8 shadow-2xl relative overflow-hidden"
          >
            {/* Shimmer flare line */}
            <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-poster-gold to-transparent" />
            
            {/* Icon Lock header */}
            <div className="text-center mb-6">
              <motion.div 
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                className="w-16 h-16 bg-poster-gold/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-poster-gold/30"
              >
                <KeyRound className="w-7 h-7 text-poster-gold" />
              </motion.div>
              
              <h2 className="text-2xl font-display font-black text-poster-cream tracking-tight uppercase">
                Time To Speak
              </h2>
              <p className="text-xs text-poster-cream/60 tracking-wider font-mono mt-1.5 uppercase font-bold text-poster-gold">
                Admin Security Lock
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleAdminLogin} className="space-y-5">
              <div>
                <label htmlFor="gate-password" className="block text-xs font-mono text-poster-gold uppercase tracking-widest mb-2 font-bold select-none">
                  Enter Event Password
                </label>
                <div className="relative">
                  <input
                    id="gate-password"
                    type={showPassword ? "text" : "password"}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter admin password..."
                    autoFocus
                    className="w-full bg-poster-bg text-poster-cream px-4 py-3.5 rounded-2xl border border-poster-border focus:outline-none focus:border-poster-gold focus:ring-1 focus:ring-poster-gold font-sans tracking-wide pr-12 text-base transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-poster-cream/40 hover:text-poster-cream transition-colors cursor-pointer animate-fadeIn"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {loginError && (
                <motion.p
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-xs text-[#ff2d55] font-mono font-bold text-center bg-[#ff2d55]/15 py-2.5 px-4 rounded-xl border border-[#ff2d55]/30"
                >
                  ⚠️ {loginError}
                </motion.p>
              )}

              <button
                type="submit"
                className="w-full py-4 bg-poster-gold hover:bg-poster-gold/90 text-poster-bg rounded-2xl text-sm font-mono font-black uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-95 shadow-[0_8px_20px_rgba(217,155,38,0.25)] cursor-pointer"
              >
                Unlock Platform
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-poster-border/40 text-center">
              <span className="text-[10px] font-mono text-poster-cream/40 uppercase tracking-widest block leading-relaxed">
                Authorized Event Console Credentials Required
              </span>
            </div>
          </motion.div>
        </div>

        {/* Footer info line */}
        <div className="w-full text-center mb-4">
          <p className="text-[10px] font-mono text-poster-cream/30 tracking-widest uppercase">
            Inaara Garden REC &bull; Session Control v2.4 &bull; June 2026
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-poster-bg text-poster-cream font-sans selection:bg-poster-gold selection:text-poster-bg relative flex flex-col justify-between transition-all duration-300 ${isFullscreen ? 'fixed inset-0 w-screen h-screen z-50 overflow-y-auto pb-12' : ''}`} id="app-root-container">
      {/* Background Decorative Cosmic Starburst Highlights */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-poster-card/25 rounded-full blur-3xl pointer-events-none select-none" />
      <div className="absolute bottom-10 right-1/4 w-[500px] h-[500px] bg-poster-orange/5 rounded-full blur-3xl pointer-events-none select-none" />

      {/* STUNNING VISUAL NAVIGATION HEADER */}
      <header className="border-b border-poster-border/50 bg-poster-bg/95 backdrop-blur sticky top-0 z-50 px-4 py-3 sm:px-6 flex items-center justify-between" id="app-navigation-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-poster-gold flex items-center justify-center text-poster-bg shadow-md transform hover:rotate-12 transition-transform duration-300">
            <Mic className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="font-display font-black text-base sm:text-xl tracking-tight text-poster-cream uppercase flex items-center gap-2">
              Time to Speak
              <span className="text-[10px] font-mono tracking-wider font-black uppercase text-poster-gold bg-poster-gold/10 px-2 py-0.5 rounded-md border border-poster-gold/20 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-poster-orange animate-pulse" />
                Round {currentRound}
              </span>
            </h1>
            <p className="text-[10px] sm:text-xs text-poster-gold font-mono tracking-widest uppercase font-extrabold font-bold">Inaara Garden Rec Presents</p>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex items-center gap-3">
          {/* Round Selector Tab Switcher */}
          <div className="flex bg-poster-card border border-poster-border rounded-xl p-0.5 shadow-md mr-1 sm:mr-3">
            <button
              onClick={() => {
                if (!isMuted) playButtonFeedback();
                setCurrentRound(2);
                handleResetBoard();
              }}
              className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[10px] font-mono font-extrabold uppercase tracking-wider transition-all select-none cursor-pointer ${
                currentRound === 2
                  ? 'bg-poster-gold text-poster-bg font-black shadow-md'
                  : 'text-poster-cream/60 hover:text-white hover:bg-poster-bg/40'
              }`}
            >
              Round 2
            </button>
            <button
              onClick={() => {
                if (!isMuted) playButtonFeedback();
                setCurrentRound(3);
                handleResetBoard();
              }}
              className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[10px] font-mono font-extrabold uppercase tracking-wider transition-all select-none cursor-pointer ${
                currentRound === 3
                  ? 'bg-poster-gold text-poster-bg font-black shadow-md'
                  : 'text-poster-cream/60 hover:text-white hover:bg-poster-bg/40'
              }`}
            >
              Round 3
            </button>
          </div>

          {/* Quick Clear/Reset All Topics Button (Round 2 specific) */}
          {currentRound === 2 ? (
            <button
              onClick={handleResetToWheel}
              className="px-3 py-1.5 rounded-xl border border-poster-border bg-poster-card text-poster-gold font-mono text-xs font-extrabold select-none hover:bg-poster-bg hover:text-white transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="Reset All Topics Back to Wheel"
            >
              <ListRestart className="w-4 h-4" />
              <span className="hidden sm:inline">Reset Wheel</span>
            </button>
          ) : (
            <button
              onClick={handleResetRound3}
              className="px-3 py-1.5 rounded-xl border border-poster-border bg-poster-card text-poster-gold font-mono text-xs font-extrabold select-none hover:bg-poster-bg hover:text-white transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="Reset Round 3 Setup & Topics"
            >
              <ListRestart className="w-4 h-4" />
              <span className="hidden sm:inline">Reset Round 3</span>
            </button>
          )}

          {/* Settings Control Toggle for host */}
          <button
            onClick={() => {
              if (!isMuted) playButtonFeedback();
              if (isAdmin) {
                setShowOrganizerConsole((prev) => !prev);
              } else {
                setShowLoginModal(true);
              }
            }}
            className={`px-3 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer text-xs font-mono font-extrabold select-none ${
              showOrganizerConsole
                ? 'bg-poster-gold text-poster-bg border-poster-gold shadow-lg hover:scale-105 active:scale-95'
                : 'bg-poster-card text-[#f4ebd0]/80 border-poster-border hover:bg-poster-bg hover:text-white hover:scale-105 active:scale-95'
            }`}
            title={showOrganizerConsole ? 'Hide Host Configuration Console' : 'Show Host Configuration Console'}
          >
            {isAdmin ? (
              <Settings className={`w-4 h-4 ${showOrganizerConsole ? 'animate-spin' : ''}`} />
            ) : (
              <Lock className="w-4 h-4 text-poster-gold" />
            )}
            <span>{showOrganizerConsole ? 'Hide Config' : 'Show Config'}</span>
          </button>

          {/* Admin Logout button if logged in */}
          {isAdmin && (
            <button
              onClick={handleAdminLogout}
              className="px-2 sm:px-3 py-1.5 rounded-xl border border-[#ff2d55]/40 bg-poster-card text-[#ff2d55] font-mono text-xs font-extrabold select-none hover:bg-poster-bg hover:text-white transition-all flex items-center gap-1 cursor-pointer active:scale-95"
              title="Logout from Admin Mode"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}

          {/* Projector Fullscreen Mode Button */}
          <button
            onClick={handleToggleFullscreen}
            className={`px-3 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer text-xs font-mono font-extrabold select-none ${
              isFullscreen
                ? 'bg-poster-gold text-poster-bg border-poster-gold shadow-lg hover:scale-105 active:scale-95'
                : 'bg-poster-card text-poster-cream/80 border-poster-border hover:bg-poster-bg hover:text-white hover:scale-105 active:scale-95'
            }`}
            title={isFullscreen ? 'Exit Projector Fullscreen Mode' : 'Enter Projector Fullscreen Mode'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 animate-pulse" /> : <Maximize2 className="w-4 h-4" />}
            <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
          </button>

          {/* Mute Audio Toggle Button */}
          <button
            onClick={() => setIsMuted((prev) => !prev)}
            className={`p-2 rounded-xl border transition-all flex items-center justify-center cursor-pointer ${
              isMuted
                ? 'bg-rose-950/30 text-rose-400 border-rose-900/50 hover:bg-rose-950/50'
                : 'bg-poster-card text-poster-cream border-poster-border hover:text-white'
            }`}
            title={isMuted ? 'Unmute countdown synthesized beeps' : 'Mute countdown synthesized beeps'}
            aria-label={isMuted ? 'Unmute countdown beeps' : 'Mute countdown beeps'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* CORE DISPLAY STAGE */}
      <main className="max-w-7xl mx-auto px-4 py-6 sm:py-10 flex-grow w-full flex flex-col gap-10" id="main-content-layout">
        <AnimatePresence mode="wait">
          {/* STATE 1: TOPIC_SHOWN (Fullscreen Topic Reveal for both Round 2 and Round 3) */}
          {state === 'TOPIC_SHOWN' ? (
            <motion.div
              key="fullscreen-topic-reveal"
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -30 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-4xl mx-auto bg-poster-card border-2 border-poster-gold rounded-3xl p-8 sm:p-12 text-center shadow-[0_20px_50px_rgba(217,155,38,0.15)] relative overflow-hidden flex flex-col justify-between min-h-[420px]"
              id="fullscreen-topic-panel"
            >
              {/* Starburst backdrop lights */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-poster-gold/10 rounded-full blur-3xl pointer-events-none select-none" />

              {/* Speaker Metadata Indicator */}
              <div className="mb-4">
                <span className="text-xs sm:text-sm font-mono tracking-[0.2em] text-poster-gold uppercase font-black bg-poster-gold/5 px-4 py-1.5 rounded-full border border-poster-gold/20">
                  {currentRound === 2 
                    ? `Round 2 Selected Topic` 
                    : `Round 3 Speaker &bull; Class ${activeRound3Idx !== null ? round3Students[activeRound3Idx].className : ''}`}
                </span>
              </div>

              {currentRound === 3 && activeRound3Idx !== null && !round3Students[activeRound3Idx].isTopicRevealed ? (
                /* Topic is hidden / sealed at first */
                <div className="my-6 flex flex-col items-center justify-center flex-grow">
                  <div className="mb-4">
                    <span className="text-[10px] font-mono tracking-widest text-poster-gold uppercase font-black bg-poster-gold/10 px-4 py-1.5 rounded-full border border-poster-gold/20 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-poster-gold animate-ping" />
                      Speaker Invited to Stage
                    </span>
                  </div>
                  
                  <h3 className="font-display text-3xl sm:text-5xl font-black text-poster-cream leading-tight uppercase tracking-tight my-2">
                    {round3Students[activeRound3Idx].studentName || `Speaker ${round3Students[activeRound3Idx].id}`}
                  </h3>
                  <p className="font-mono text-xs sm:text-sm tracking-wider text-poster-gold font-bold">
                    Class {round3Students[activeRound3Idx].className} &bull; Ready to Present
                  </p>

                  {/* Golden Sealed Card */}
                  <div className="w-full max-w-md mt-6 mb-8 bg-poster-bg/60 border border-poster-gold/30 rounded-2xl p-6 text-center relative overflow-hidden group shadow-lg">
                    <div className="absolute inset-0 bg-gradient-to-r from-poster-gold/5 via-poster-gold/10 to-poster-gold/5 animate-shimmer pointer-events-none" />
                    <Sparkles className="w-10 h-10 text-poster-gold/40 mx-auto mb-2 animate-pulse" />
                    <h4 className="font-display font-black text-poster-gold text-base uppercase tracking-wider">
                      Speech Topic is Sealed
                    </h4>
                    <p className="text-[10px] text-poster-cream/50 font-mono tracking-wider mt-1 uppercase">
                      Class {round3Students[activeRound3Idx].className} Syllabus Question
                    </p>
                  </div>

                  {/* Reveal Button */}
                  <button
                    onClick={() => {
                      if (!isMuted) playButtonFeedback();
                      setRound3Students(prev => prev.map((s, idx) => idx === activeRound3Idx ? { ...s, isTopicRevealed: true } : s));
                      confetti({
                        particleCount: 100,
                        spread: 80,
                        colors: ['#d99b26', '#f4ebd0', '#34d399']
                      });
                    }}
                    className="px-8 py-4 bg-poster-gold hover:bg-poster-gold/90 text-poster-bg rounded-2xl font-mono text-xs sm:text-sm font-black uppercase tracking-widest transition-all hover:scale-[1.04] active:scale-95 shadow-[0_12px_24px_rgba(217,155,38,0.25)] cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4.5 h-4.5 fill-current" />
                    Reveal Speech Topic
                  </button>
                </div>
              ) : (
                /* Topic is revealed (or Round 2) */
                <>
                  {/* High Contrast English Heading */}
                  <div className="my-8">
                    <h2 className="font-display text-2xl sm:text-4xl md:text-5xl font-black text-poster-cream leading-snug tracking-tight px-4 sm:px-10">
                      {currentRound === 2 ? selectedTopic?.textEn : activeRound3Idx !== null ? round3Students[activeRound3Idx].topic?.textEn : ''}
                    </h2>
                  </div>

                  {/* Extremely Prominent Urdu Translation Subtext */}
                  <div className="my-6">
                    <p className="text-xl sm:text-2xl md:text-3xl font-sans font-extrabold text-poster-gold leading-relaxed tracking-wide px-4 sm:px-10">
                      {currentRound === 2 ? selectedTopic?.textUr : activeRound3Idx !== null ? round3Students[activeRound3Idx].topic?.textUr : ''}
                    </p>
                  </div>

                  {/* Interactive Stage Control */}
                  <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                    <button
                      onClick={currentRound === 2 ? startPrepTimer : startRound3Speech}
                      className="w-full sm:w-auto px-8 py-4 bg-poster-gold hover:bg-poster-gold/90 text-poster-bg rounded-2xl font-mono text-sm font-black uppercase tracking-widest transition-all hover:scale-[1.03] active:scale-95 shadow-[0_12px_24px_rgba(217,155,38,0.3)] cursor-pointer flex items-center justify-center gap-2 animate-pulse"
                    >
                      <Play className="w-5 h-5 fill-current" />
                      {currentRound === 2 ? 'Start Prep Timer (30s)' : 'Begin Speaking (2m)'}
                    </button>

                    <button
                      onClick={handleResetBoard}
                      className="w-full sm:w-auto px-6 py-4 bg-poster-card border border-poster-border/80 hover:bg-poster-bg text-poster-cream/80 hover:text-white rounded-2xl font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                    >
                      Return to Console
                    </button>
                  </div>
                </>
              )}

              <div className="mt-6 text-[10px] font-mono text-poster-cream/40 uppercase tracking-widest flex items-center justify-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-poster-gold animate-ping" />
                <span>Press <strong>[Enter]</strong> on keyboard to trigger speech block</span>
              </div>
            </motion.div>
          ) : currentRound === 2 ? (
            /* ROUND 2 INTERFACE */
            !(state !== 'IDLE' && state !== 'SPINNING') ? (
              <motion.div
                key="centered-wheel"
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -15 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center justify-center py-6 sm:py-12 max-w-xl mx-auto w-full select-none"
                id="centered-wheel-view"
              >
                {/* Big Spinning wheel container with responsive scaling */}
                <div className="relative mb-12 transform scale-110 sm:scale-120 md:scale-125 lg:scale-135 transition-all duration-300 origin-center">
                  <TopicWheel
                    topics={activeTopicsPool}
                    isSpinning={state === 'SPINNING'}
                    onSpinStart={handleSpinStart}
                    onSpinEnd={handleSpinEnd}
                    disabled={state !== 'IDLE'}
                    selectedTopicId={selectedTopic?.id || null}
                  />
                </div>

                {/* Pool info metrics card - Styled with poster palette */}
                <div className="w-full bg-poster-card/50 border border-poster-border/40 rounded-2xl p-4 text-center flex items-center justify-center gap-6 text-xs font-mono text-poster-cream/80 max-w-sm shadow-xl mt-6">
                  <div className="flex flex-col items-center">
                    <span className="text-poster-gold font-black text-sm">{activeTopicsPool.length}</span>
                    <span className="text-[9px] text-poster-cream/50 uppercase tracking-widest mt-0.5 font-bold">Active Options</span>
                  </div>
                  <div className="h-6 w-[1px] bg-poster-border/40" />
                  <div className="flex flex-col items-center">
                    <span className="text-poster-cream font-bold text-sm">30s</span>
                    <span className="text-[9px] text-poster-cream/50 uppercase tracking-widest mt-0.5 font-bold">Prep Block</span>
                  </div>
                  <div className="h-6 w-[1px] bg-poster-border/40" />
                  <div className="flex flex-col items-center">
                    <span className="text-poster-cream font-bold text-sm">2m</span>
                    <span className="text-[9px] text-poster-cream/50 uppercase tracking-widest mt-0.5 font-bold">Speaker Limit</span>
                  </div>
                </div>
              </motion.div>
            ) : (
              /* When selection is active, show the layout (2-column split or centered focused speech block) */
              <motion.div
                key={isSpeechPhase ? "focused-speech-timer" : "split-timer"}
                initial={{ opacity: 0, scale: 0.98, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: -15 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className={isSpeechPhase ? "flex flex-col items-center justify-center w-full" : "grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center justify-center w-full"}
                id="active-timer-split-layout"
              >
                {!isSpeechPhase && (
                  /* LEFT PANEL: Smaller secondary-stage wheel for visual reference (hidden during speech block) */
                  <section className="lg:col-span-5 flex flex-col items-center justify-center w-full" id="wheel-layout-area-split">
                    <div className="w-full max-w-sm flex flex-col items-center">
                      <div className="relative mb-4 transform scale-90 sm:scale-95 transition-all duration-350 origin-center opacity-80 pointer-events-none">
                        <TopicWheel
                          topics={activeTopicsPool}
                          isSpinning={state === 'SPINNING'}
                          onSpinStart={handleSpinStart}
                          onSpinEnd={handleSpinEnd}
                          disabled={true}
                          selectedTopicId={selectedTopic?.id || null}
                        />
                      </div>

                      <div className="w-full max-w-xs bg-poster-card/30 border border-poster-border/30 rounded-xl p-2 text-center flex items-center justify-center gap-2 text-[10px] font-mono text-poster-cream/60">
                        <span>🔒 Selection Completed</span>
                      </div>
                    </div>
                  </section>
                )}

                {/* RIGHT PANEL / CENTER PANEL: Slide-in active timer panel container */}
                <section className={isSpeechPhase ? "w-full max-w-4xl flex flex-col items-center justify-center" : "lg:col-span-7 flex flex-col items-center justify-center w-full"} id="timer-layout-area-split">
                  <TimerPanel
                    state={state}
                    selectedTopic={selectedTopic}
                    prepTimeLeft={prepTimeLeft}
                    speechTimeLeft={speechTimeLeft}
                    countdownNum={countdownNum}
                    isTimerPaused={isTimerPaused}
                    onStartPrep={startPrepTimer}
                    onPauseToggle={handleSpacebarToggle}
                    onSkipPrep={() => {
                      if (!isMuted) playButtonFeedback();
                      setState('PREP_DONE');
                    }}
                    onStartSpeech={startSpeechCountdown}
                    onSkipSpeech={handleSpeechFinished}
                    onReset={handleResetBoard}
                  />
                </section>
              </motion.div>
            )
          ) : (
            /* ROUND 3 INTERFACE */
            <motion.div
              key="round3-stage-container"
              initial={{ opacity: 0, scale: 0.98, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -15 }}
              transition={{ duration: 0.45 }}
              className="w-full"
              id="round3-stage-layout"
            >
              {activeRound3Idx === null ? (
                /* Round 3 Dashboard & Setup */
                <div className="w-full">
                  {/* Round 3 Title Card */}
                  <div className="w-full bg-poster-card border border-poster-border rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
                    <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                      <Award className="w-48 h-48 text-poster-gold" />
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-poster-border/40 pb-5">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-poster-gold font-bold">Inaara Garden REC &bull; Stage Arena</span>
                        <h2 className="text-2xl sm:text-3xl font-display font-black text-poster-cream uppercase tracking-wide mt-1">
                          Speech Round 3: Syllabus Topics
                        </h2>
                        <p className="text-xs sm:text-sm text-poster-cream/60 mt-1">
                          Enter student names and select their classes. Draw speakers randomly, invite them to the stage, reveal their topic, and start their speech!
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={generateRound3Topics}
                          disabled={round3Students.some(s => !s.className || !s.studentName)}
                          className="px-4 py-2 bg-poster-gold hover:bg-poster-gold/90 text-poster-bg rounded-xl font-mono text-xs font-black uppercase tracking-wider transition-all hover:scale-[1.03] active:scale-95 disabled:opacity-40 disabled:hover:scale-100 flex items-center gap-1.5 cursor-pointer shadow-[0_4px_12px_rgba(217,155,38,0.2)] font-black"
                        >
                          <Sparkles className="w-4 h-4" />
                          Generate Topics
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6">
                    {/* LEFT COLUMN: Setup Form */}
                    <div className="lg:col-span-5 bg-poster-card/50 border border-poster-border/40 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
                      <div>
                        <h3 className="font-display text-base font-black uppercase text-poster-gold tracking-wider mb-2 flex items-center gap-2">
                          <UserPlus className="w-5 h-5" />
                          1. Speaker Class &amp; Name Registry
                        </h3>
                        <p className="text-xs text-poster-cream/50 mb-6 leading-relaxed">
                          Input each speaker's name and select their class. Topics will be assigned secretly on generation.
                        </p>

                        <div className="space-y-4">
                          {round3Students.map((student, idx) => (
                            <div key={student.id} className="bg-poster-bg/40 border border-poster-border/50 rounded-xl p-3 sm:p-4 hover:border-poster-gold/40 transition-all">
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="font-mono text-xs text-poster-cream/80 font-bold flex items-center gap-1.5">
                                  <span className="w-5 h-5 rounded-full bg-poster-gold/10 text-poster-gold border border-poster-gold/30 flex items-center justify-center text-[10px] font-black">
                                    {student.id}
                                  </span>
                                  Speaker Slot {student.id}
                                </span>
                                <div className="flex items-center gap-2">
                                  {student.topic && (
                                    <span className="text-[9px] font-mono uppercase bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 px-2 py-0.5 rounded-full">
                                      Ready
                                    </span>
                                  )}
                                  {round3Students.length > 1 && (
                                    <button
                                      onClick={() => handleRemoveRound3Speaker(student.id)}
                                      className="p-1 hover:text-[#ff2d55] text-poster-cream/40 transition-colors rounded hover:bg-[#ff2d55]/10 cursor-pointer"
                                      title="Remove Speaker Slot"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <input
                                  type="text"
                                  placeholder="Enter Student Name..."
                                  value={student.studentName}
                                  onChange={(e) => {
                                    setRound3Students(prev => prev.map(s => s.id === student.id ? { ...s, studentName: e.target.value } : s));
                                  }}
                                  className="w-full bg-poster-card border border-poster-border text-poster-cream rounded-xl px-3 py-2 text-xs font-mono font-bold tracking-wider outline-none focus:border-poster-gold transition-all"
                                />

                                <div className="relative">
                                  <select
                                    value={student.className}
                                    onChange={(e) => {
                                      if (!isMuted) playButtonFeedback();
                                      setRound3Students(prev => prev.map(s => s.id === student.id ? { ...s, className: e.target.value, topic: null, isFinished: false, isTopicRevealed: false } : s));
                                    }}
                                    className="w-full bg-poster-card border border-poster-border text-poster-cream rounded-xl px-3 py-2 text-xs font-mono font-bold tracking-wider outline-none focus:border-poster-gold transition-all cursor-pointer"
                                  >
                                    <option value="">Select Class...</option>
                                    <option value="4">Class 4</option>
                                    <option value="5">Class 5</option>
                                    <option value="6">Class 6</option>
                                    <option value="8">Class 8</option>
                                    <option value="10">Class 10</option>
                                  </select>
                                </div>
                              </div>
                            </div>
                          ))}

                          <button
                            onClick={handleAddRound3Speaker}
                            className="w-full py-2.5 bg-poster-gold/5 border border-dashed border-poster-gold/30 hover:border-poster-gold hover:bg-poster-gold/10 text-poster-gold rounded-xl font-mono text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 hover:scale-[1.01]"
                          >
                            <Plus className="w-4 h-4" />
                            Add Speaker Slot
                          </button>
                        </div>
                      </div>

                      <div className="mt-6 pt-6 border-t border-poster-border/40 flex items-center justify-between gap-3">
                        <button
                          onClick={handleResetRound3}
                          className="px-3 py-2 bg-poster-card/30 border border-poster-border/60 hover:bg-[#ff2d55]/10 hover:text-[#ff2d55] text-poster-cream/70 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer"
                        >
                          Clear Setup
                        </button>
                        <span className="text-[10px] font-mono text-poster-cream/30 uppercase tracking-widest text-right">
                          {round3Students.length} slots active
                        </span>
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Speaking Queue & Draws */}
                    <div className="lg:col-span-7 bg-poster-card/50 border border-poster-border/40 rounded-2xl p-6 shadow-xl">
                      <h3 className="font-display text-base font-black uppercase text-poster-gold tracking-wider mb-2 flex items-center gap-2">
                        <Users className="w-5 h-5" />
                        2. Draw &amp; Active Queue
                      </h3>
                      <p className="text-xs text-poster-cream/50 mb-6 leading-relaxed">
                        Draw next speaker randomly to build excitement, then click 'Bring to Stage' to invite them to the stage with a sealed topic!
                      </p>

                      {/* Random Speaker Draw Spotlight Panel */}
                      <div className="mb-6 p-4 bg-poster-gold/5 border border-poster-gold/25 rounded-2xl">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                          <div>
                            <h4 className="text-xs font-mono font-black uppercase text-poster-gold tracking-wider flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                              Random Selector Spotlight
                            </h4>
                            <p className="text-[10px] text-poster-cream/50 mt-1 uppercase font-mono tracking-wider">
                              Draw next presenter for maximum stage suspense!
                            </p>
                          </div>
                          
                          <button
                            onClick={handleDrawRandomSpeaker}
                            disabled={isDrawingSpeaker || !round3Students.some(s => s.className && s.studentName && s.topic && !s.isFinished)}
                            className="w-full sm:w-auto px-4 py-2.5 bg-poster-gold hover:bg-poster-gold/90 text-poster-bg rounded-xl font-mono text-xs font-black uppercase tracking-wider transition-all disabled:opacity-40 disabled:hover:scale-100 flex items-center justify-center gap-2 cursor-pointer shadow-md hover:scale-[1.02] active:scale-95"
                          >
                            <Dices className="w-4 h-4 animate-bounce" />
                            {isDrawingSpeaker ? 'Shuffling Pool...' : 'Draw Next Speaker'}
                          </button>
                        </div>

                        {/* Animated Selection Display */}
                        {(isDrawingSpeaker || drawDisplayIdx !== null || randomlyPickedIdx !== null) && (
                          <div className="mt-4 p-4 bg-poster-card border border-poster-border/60 rounded-xl flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[100px]">
                            {isDrawingSpeaker ? (
                              <div className="flex flex-col items-center">
                                <div className="text-poster-gold font-mono text-lg font-black tracking-widest uppercase animate-pulse">
                                  {round3Students[drawDisplayIdx ?? 0]?.studentName || `Speaker ${round3Students[drawDisplayIdx ?? 0]?.id}`}
                                </div>
                                <div className="text-[10px] font-mono text-poster-cream/40 uppercase mt-1 tracking-widest">
                                  Selecting Speaker...
                                </div>
                              </div>
                            ) : randomlyPickedIdx !== null ? (
                              <div className="flex flex-col items-center">
                                <div className="text-xs font-mono text-poster-gold uppercase tracking-[0.15em] font-extrabold flex items-center gap-1">
                                  🌟 SELECTED SPEAKER 🌟
                                </div>
                                <h5 className="font-display text-xl sm:text-2xl font-black text-poster-cream mt-1 uppercase tracking-tight">
                                  {round3Students[randomlyPickedIdx].studentName}
                                </h5>
                                <p className="text-xs font-mono text-poster-gold/80 mt-1 uppercase font-bold">
                                  Class {round3Students[randomlyPickedIdx].className}
                                </p>
                                
                                <button
                                  onClick={() => {
                                    if (!isMuted) playButtonFeedback();
                                    setActiveRound3Idx(randomlyPickedIdx);
                                    setState('TOPIC_SHOWN');
                                  }}
                                  className="mt-4 px-6 py-2.5 bg-poster-gold text-poster-bg hover:bg-poster-gold/90 rounded-xl font-mono text-xs font-black uppercase tracking-wider transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 shadow-lg cursor-pointer"
                                >
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                  Bring to Stage
                                </button>
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>

                      <div className="space-y-4">
                        {round3Students.map((student, idx) => {
                          const hasClassName = !!student.className;
                          const hasStudentName = !!student.studentName;
                          const hasTopic = !!student.topic;
                          
                          return (
                            <div
                              key={student.id}
                              className={`border rounded-xl p-4 transition-all relative overflow-hidden ${
                                student.isFinished
                                  ? 'bg-emerald-950/10 border-emerald-900/40 opacity-75'
                                  : hasTopic
                                  ? 'bg-poster-card border-poster-border/80 hover:border-poster-gold'
                                  : 'bg-poster-bg/25 border-dashed border-poster-border/30'
                              }`}
                            >
                              {/* Highlight background strip for active/finished */}
                              {student.isFinished && (
                                <div className="absolute top-0 bottom-0 left-0 w-1 bg-emerald-500" />
                              )}
                              {hasTopic && !student.isFinished && (
                                <div className="absolute top-0 bottom-0 left-0 w-1 bg-poster-gold" />
                              )}

                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1.5">
                                    <span className="font-mono text-xs font-black text-poster-cream">
                                      {student.studentName || `Speaker Slot ${student.id}`}
                                    </span>
                                    {hasClassName && (
                                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-poster-bg border border-poster-border font-bold">
                                        Class {student.className}
                                      </span>
                                    )}
                                  </div>

                                  {student.topic ? (
                                    <div>
                                      <p className="font-display text-sm font-black text-poster-gold leading-relaxed flex items-center gap-1">
                                        <Lock className="w-3.5 h-3.5" />
                                        Topic Sealed 🔒
                                      </p>
                                      <p className="text-[10px] font-sans text-poster-cream/50 mt-0.5 leading-relaxed">
                                        Generates syllabus question. Reveal-safe in audience view.
                                      </p>
                                    </div>
                                  ) : (
                                    <p className="text-xs text-poster-cream/40 italic">
                                      {hasClassName && hasStudentName ? "Click 'Generate Topics' above to retrieve a topic." : "Select class and input name on the left to begin setup."}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  {student.isFinished ? (
                                    <div className="flex flex-col sm:items-end gap-1.5">
                                      <span className="text-xs font-mono font-black text-emerald-400 flex items-center gap-1">
                                        <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                                        Completed
                                      </span>
                                      <button
                                        onClick={() => {
                                          if (!isMuted) playButtonFeedback();
                                          setRound3Students(prev => prev.map(s => s.id === student.id ? { ...s, isFinished: false, isTopicRevealed: false } : s));
                                        }}
                                        className="text-[10px] font-mono text-poster-cream/40 hover:text-poster-gold underline tracking-wider uppercase cursor-pointer"
                                      >
                                        Reset Speaker
                                      </button>
                                    </div>
                                  ) : hasTopic ? (
                                    <button
                                      onClick={() => {
                                        if (!isMuted) playButtonFeedback();
                                        setActiveRound3Idx(idx);
                                        setState('TOPIC_SHOWN');
                                      }}
                                      className="w-full sm:w-auto px-4 py-2 bg-poster-gold hover:bg-poster-gold/90 text-poster-bg text-xs font-mono font-black uppercase tracking-wider rounded-lg transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-1 cursor-pointer"
                                    >
                                      <Play className="w-3.5 h-3.5 fill-current" />
                                      Bring to Stage
                                    </button>
                                  ) : (
                                    <div className="w-full sm:w-auto px-4 py-2 bg-poster-bg/40 text-poster-cream/30 text-xs font-mono uppercase tracking-wider rounded-lg border border-poster-border/40 text-center">
                                      Locked
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Round 3 Active Speaker view */
                (() => {
                  const activeStudent = round3Students[activeRound3Idx];
                  return (
                    <div className="w-full max-w-2xl mx-auto flex flex-col items-center">
                      {/* Topic Card at top */}
                      <div className="w-full bg-poster-card border border-poster-border rounded-2xl p-6 mb-6 text-center shadow-lg relative overflow-hidden">
                        <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-poster-gold font-bold">
                          Round 3 &bull; Class {activeStudent.className} &bull; {activeStudent.studentName || `Speaker Slot ${activeStudent.id}`}
                        </span>
                        <h3 className="font-display text-xl sm:text-2xl font-black text-poster-cream tracking-wide mt-2">
                          {activeStudent.topic?.textEn}
                        </h3>
                        <p className="text-sm sm:text-base font-sans text-poster-cream/70 font-medium italic mt-2">
                          {activeStudent.topic?.textUr}
                        </p>
                      </div>

                      {/* Circular Timer / Status Panel */}
                      <div className="w-full bg-poster-card/95 border border-poster-border rounded-3xl p-6 sm:p-8 backdrop-blur shadow-2xl flex flex-col items-center justify-center">
                        <div className="text-center mb-4">
                          <span className="text-[9px] uppercase tracking-widest font-mono text-poster-cream/50 font-bold block">
                            Live Speaking Status
                          </span>
                          <h4 className="font-display font-black text-lg text-poster-gold uppercase tracking-wide mt-1">
                            {state === 'SPEECH_RUNNING' ? '🎙️ Live Speaking...' : state === 'SPEECH_DONE' ? '🎉 Time Completed!' : '⏳ Timer Ready'}
                          </h4>
                        </div>

                        {/* Circular clock */}
                        <div className="relative w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center mb-6">
                          <svg className="w-full h-full transform -rotate-90">
                            {/* Background ring */}
                            <circle
                              cx="50%"
                              cy="50%"
                              r="70"
                              className="stroke-poster-border/40 fill-none"
                              strokeWidth="8"
                            />
                            {/* Foreground animated ring */}
                            <circle
                              cx="50%"
                              cy="50%"
                              r="70"
                              className={`fill-none transition-all duration-1000 ${
                                speechTimeLeft <= 15
                                  ? 'stroke-[#ff2d55] drop-shadow-[0_0_8px_rgba(255,45,85,0.7)]'
                                  : speechTimeLeft <= 30
                                  ? 'stroke-[#ffaa00] drop-shadow-[0_0_8px_rgba(255,170,0,0.7)]'
                                  : 'stroke-[#00d26a] drop-shadow-[0_0_8px_rgba(0,210,106,0.7)]'
                              }`}
                              strokeWidth="8"
                              strokeDasharray={2 * Math.PI * 70}
                              strokeDashoffset={(1 - speechTimeLeft / 120) * (2 * Math.PI * 70)}
                            />
                          </svg>
                          {/* Central text display */}
                          <div className="absolute inset-0 flex flex-col items-center justify-center select-none">
                            <span className="text-3xl sm:text-4xl font-mono font-black text-poster-cream tracking-tight">
                              {Math.floor(speechTimeLeft / 60)}:{(speechTimeLeft % 60).toString().padStart(2, '0')}
                            </span>
                            <span className="text-[9px] font-mono uppercase tracking-widest text-poster-cream/50 mt-1 font-bold">
                              {isTimerPaused ? 'PAUSED' : 'TIME REMAINING'}
                            </span>
                          </div>
                        </div>

                        {/* Control Buttons */}
                        <div className="flex items-center gap-4 w-full max-w-sm">
                          {state === 'SPEECH_RUNNING' ? (
                            <button
                              onClick={handleSpacebarToggle}
                              className="flex-1 py-3 px-4 rounded-xl border border-poster-border bg-poster-card text-poster-cream font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-poster-bg transition-all active:scale-95 cursor-pointer"
                            >
                              {isTimerPaused ? <Play className="w-4 h-4 fill-current text-poster-gold" /> : <Pause className="w-4 h-4 text-poster-gold" />}
                              {isTimerPaused ? 'Resume' : 'Pause'}
                            </button>
                          ) : (
                            <button
                              onClick={startRound3Speech}
                              className="flex-1 py-3 px-4 rounded-xl bg-poster-gold hover:bg-poster-gold/90 text-poster-bg font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                            >
                              <Play className="w-4 h-4 fill-current" />
                              Start Timer
                            </button>
                          )}

                          {state === 'SPEECH_DONE' ? (
                            <button
                              onClick={handleFinishRound3Student}
                              className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
                            >
                              Complete & Return
                            </button>
                          ) : (
                            <button
                              onClick={handleSpeechFinished}
                              className="flex-1 py-3 px-4 rounded-xl bg-poster-gold hover:bg-poster-gold/95 text-poster-bg font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
                            >
                              Finish Speech
                            </button>
                          )}

                          <button
                            onClick={handleResetBoard}
                            className="p-3 rounded-xl border border-[#ff2d55]/30 hover:border-[#ff2d55]/70 bg-poster-card text-[#ff2d55] flex items-center justify-center transition-all cursor-pointer"
                            title="Cancel & Exit"
                          >
                            <ListRestart className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* BOTTOM SECTION: Configurable Speaking card directory (Only visible if toggled by organizer/host) */}
        {showOrganizerConsole && (
          <section className="w-full mt-6 flex justify-center animate-fadeIn" id="board-configuration-area">
            <TopicList
              topics={topics}
              activeTopicId={selectedTopic?.id || null}
              onSelectTopicDirectly={handleSelectTopicDirectly}
              onToggleTopicActive={handleToggleTopicActive}
              onUpdateTopic={handleUpdateTopic}
              onAddCustomTopic={handleAddCustomTopic}
              onRemoveTopic={handleRemoveTopic}
              onResetToDefaults={handleResetToDefaults}
              inactiveIds={inactiveIds}
            />
          </section>
        )}
      </main>

      {/* COMPACT FOOTER DESIGN RULES */}
      <footer className="border-t border-poster-border/40 py-6 bg-poster-bg/50 text-center" id="applet-sub-footer">
        <p className="text-[10px] font-mono text-poster-cream/40 tracking-widest uppercase font-bold">
          INAARA GARDEN REC Presents &bull; TIME TO SPEAK &bull; Friday 26th June 2026
        </p>
      </footer>

      {isFullscreen && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[101] bg-poster-bg/95 border border-poster-gold/50 px-5 py-2.5 rounded-full shadow-2xl flex items-center gap-3 text-xs font-mono text-poster-cream backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-poster-gold animate-ping" />
          <span>🖥️ <strong>Projector Mode Active</strong> &bull; Press</span>
          <button
            onClick={handleToggleFullscreen}
            className="bg-poster-gold hover:bg-poster-gold/80 hover:scale-105 active:scale-95 text-poster-bg px-2 py-0.5 rounded font-bold uppercase text-[10px] transition-all cursor-pointer"
          >
            Esc
          </button>
          <span>to minimize</span>
        </div>
      )}

      {/* BEAUTIFUL TEAM ADMIN LOGIN MODAL */}
      <AnimatePresence>
        {showLoginModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center bg-poster-bg/85 backdrop-blur-md px-4 py-6" id="admin-login-backdrop">
            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-sm bg-poster-bg border-2 border-poster-gold rounded-2xl p-6 shadow-2xl relative"
              id="admin-login-modal"
            >
              {/* Starburst Highlight */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-poster-gold/10 rounded-full blur-2xl pointer-events-none select-none" />

              {/* Header */}
              <div className="text-center mb-5 relative">
                <div className="w-12 h-12 bg-poster-gold/10 rounded-full flex items-center justify-center mx-auto mb-3 border border-poster-gold/30 animate-pulse">
                  <KeyRound className="w-6 h-6 text-poster-gold" />
                </div>
                <h3 className="text-lg font-display font-black text-poster-cream uppercase tracking-wide">
                  Admin Login
                </h3>
                <p className="text-xs text-poster-cream/60 mt-1">
                  Only authorized team members can access topic and clock configuration.
                </p>
              </div>

              {/* Login Form */}
              <form onSubmit={handleAdminLogin} className="space-y-4 relative">
                <div>
                  <label htmlFor="admin-password" className="block text-[10px] font-mono text-poster-gold uppercase tracking-wider mb-1.5 font-bold">
                    Team Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter admin password..."
                      autoFocus
                      className="w-full bg-poster-card text-poster-cream px-3 py-2.5 rounded-xl border border-poster-border/60 focus:outline-none focus:border-poster-gold/80 font-sans tracking-wide pr-10 text-sm"
                    />
                    
                    {/* Toggle password visibility */}
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-poster-cream/50 hover:text-poster-cream transition-colors cursor-pointer"
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <p className="text-xs text-[#ff2d55] font-mono mt-1 text-center bg-[#ff2d55]/10 py-1.5 px-3 rounded-lg border border-[#ff2d55]/20 animate-bounce">
                    ⚠️ {loginError}
                  </p>
                )}

                {/* Submit and Cancel Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isMuted) playButtonFeedback();
                      setShowLoginModal(false);
                      setLoginError('');
                      setPasswordInput('');
                    }}
                    className="flex-1 py-2.5 bg-poster-card hover:bg-poster-bg border border-poster-border rounded-xl text-xs font-mono font-bold text-poster-cream/80 transition-all hover:text-white cursor-pointer active:scale-95"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-poster-gold hover:bg-poster-gold/90 text-poster-bg rounded-xl text-xs font-mono font-extrabold transition-all cursor-pointer shadow-lg active:scale-95"
                  >
                    Access Options
                  </button>
                </div>
              </form>

              {/* Hint footer */}
              <div className="mt-5 pt-3.5 border-t border-poster-border/40 text-center">
                <span className="text-[9px] font-mono text-poster-cream/40 uppercase tracking-widest block">
                  Inaara Garden REC Team Secret &bull; June 2026
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
