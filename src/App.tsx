import React, { useState, useEffect, useRef } from 'react';
import { AppState, Topic } from './types';
import { TOPICS_DATA } from './data';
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
  Minimize2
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
  }, [state, isMuted, topics, inactiveIds, isTimerPaused, prepTimeLeft, speechTimeLeft, isFullscreen]);

  // Standard Enter State Sequence Trigger
  const handleEnterFlow = () => {
    if (state === 'TOPIC_SHOWN') {
      startPrepTimer();
    } else if (state === 'PREP_DONE') {
      startSpeechCountdown();
    } else if (state === 'SPEECH_DONE') {
      handleResetBoard();
    }
  };

  const handleSpacebarToggle = () => {
    if (state === 'PREP_RUNNING' || state === 'SPEECH_RUNNING') {
      setIsTimerPaused((prev) => !prev);
      if (!isMuted) playButtonFeedback();
    }
  };

  // State Trigger: Start 30s prep timer
  const startPrepTimer = () => {
    if (!isMuted) playButtonFeedback();
    setPrepTimeLeft(30);
    setIsTimerPaused(false);
    setState('PREP_RUNNING');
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
    setState('PREP_RUNNING');
    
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
              <span className="h-2.5 w-2.5 rounded-full bg-poster-orange animate-pulse hidden sm:inline-block" title="Ready to speak" />
            </h1>
            <p className="text-[10px] sm:text-xs text-poster-gold font-mono tracking-widest uppercase font-extrabold font-bold">Inaara Garden Rec Presents</p>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex items-center gap-3">
          {/* Quick Clear/Reset All Topics Button */}
          <button
            onClick={handleResetToWheel}
            className="px-3 py-1.5 rounded-xl border border-poster-border bg-poster-card text-poster-gold font-mono text-xs font-extrabold select-none hover:bg-poster-bg hover:text-white transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            title="Reset All Topics Back to Wheel"
          >
            <ListRestart className="w-4 h-4" />
            <span className="hidden sm:inline">Reset Wheel</span>
          </button>

          {/* Settings Control Toggle for host */}
          <button
            onClick={() => {
              if (!isMuted) playButtonFeedback();
              setShowOrganizerConsole((prev) => !prev);
            }}
            className={`px-3 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer text-xs font-mono font-extrabold select-none ${
              showOrganizerConsole
                ? 'bg-poster-gold text-poster-bg border-poster-gold shadow-lg hover:scale-105 active:scale-95'
                : 'bg-poster-card text-poster-cream/80 border-poster-border hover:bg-poster-bg hover:text-white hover:scale-105 active:scale-95'
            }`}
            title={showOrganizerConsole ? 'Hide Host Configuration Console' : 'Show Host Configuration Console'}
          >
            <Settings className={`w-4 h-4 ${showOrganizerConsole ? 'animate-spin' : ''}`} />
            <span>{showOrganizerConsole ? 'Hide Config' : 'Show Config'}</span>
          </button>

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
          {/* If no topic is active (IDLE or SPINNING), show the big centered wheel */}
          {!(state !== 'IDLE' && state !== 'SPINNING') ? (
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
            /* When selection is active, show the 2-column layout (the timer box "comes in") */
            <motion.div
              key="split-timer"
              initial={{ opacity: 0, scale: 0.98, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -15 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center justify-center w-full"
              id="active-timer-split-layout"
            >
              
              {/* LEFT PANEL: Smaller secondary-stage wheel for visual reference */}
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

              {/* RIGHT PANEL: Slide-in active timer panel container */}
              <section className="lg:col-span-7 flex flex-col items-center justify-center w-full" id="timer-layout-area-split">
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
    </div>
  );
}
