import React from 'react';
import { AppState, Topic } from '../types';
import {
  Timer,
  Play,
  Pause,
  SkipForward,
  PlayCircle,
  HelpCircle,
  Trophy,
  Users,
  AlertCircle,
  BookOpen,
  CornerDownLeft,
  Settings
} from 'lucide-react';

interface TimerPanelProps {
  state: AppState;
  selectedTopic: Topic | null;
  prepTimeLeft: number;
  speechTimeLeft: number;
  countdownNum: string | number;
  isTimerPaused: boolean;
  onStartPrep: () => void;
  onPauseToggle: () => void;
  onSkipPrep: () => void;
  onStartSpeech: () => void;
  onSkipSpeech: () => void;
  onReset: () => void;
}

export default function TimerPanel({
  state,
  selectedTopic,
  prepTimeLeft,
  speechTimeLeft,
  countdownNum,
  isTimerPaused,
  onStartPrep,
  onPauseToggle,
  onSkipPrep,
  onStartSpeech,
  onSkipSpeech,
  onReset
}: TimerPanelProps) {
  if (!selectedTopic || state === 'IDLE' || state === 'SPINNING') {
    return null;
  }

  // General helpers
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Circular progress SVG variables
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  const getPercentageProgress = () => {
    if (state === 'PREP_RUNNING') {
      return ((30 - prepTimeLeft) / 30) * 100;
    }
    if (state === 'SPEECH_RUNNING') {
      return ((120 - speechTimeLeft) / 120) * 100;
    }
    return 100;
  };

  const strokeDashoffset = circumference - (getPercentageProgress() / 100) * circumference;
  
  const isSpeechPhase = state === 'COUNTDOWN' || state === 'SPEECH_RUNNING' || state === 'SPEECH_DONE';

  // Dynamic colors based on time thresholds - bright electric projector colors
  const getTimerBorderColor = () => {
    if (state === 'PREP_RUNNING') {
      if (prepTimeLeft <= 5) return 'text-[#ff2d55] drop-shadow-[0_0_8px_rgba(255,45,85,0.7)]';
      if (prepTimeLeft <= 10) return 'text-[#ffaa00] drop-shadow-[0_0_8px_rgba(255,170,0,0.7)]';
      return 'text-[#00bcd4] drop-shadow-[0_0_8px_rgba(0,188,212,0.7)]';
    }
    if (state === 'SPEECH_RUNNING') {
      if (speechTimeLeft <= 15) return 'text-[#ff2d55] drop-shadow-[0_0_8px_rgba(255,45,85,0.7)]';
      if (speechTimeLeft <= 30) return 'text-[#ffaa00] drop-shadow-[0_0_8px_rgba(255,170,0,0.7)]';
      return 'text-[#00d26a] drop-shadow-[0_0_8px_rgba(0,210,106,0.7)]';
    }
    return 'text-[#ffaa00]';
  };

  const getTipForCategory = (category: string) => {
    switch (category) {
      case 'Technology':
        return "Argue both social isolation and connectivity benefits. Contrast present times with pre-smartphone childhoods.";
      case 'Education':
        return "Differentiate memorization from comprehension. Draw on personal experience or compare standard scoring vs practical projects.";
      case 'Society':
        return "Focus on societal pressures vs. individual value systems. Look at generational differences or moral consistency.";
      case 'Family':
        return "Frame with empathy. Look at both protective nurturing and the need to allow struggle to foster resilience.";
      case 'Ethics':
        return "Ponder integrity vs. easy convenience. Address trust, accountability, and standard of human character.";
      case 'Relationships':
        return "Debate boundary rules in close relationships. Focus on mutual respect, common interests, and modern communication.";
      default:
        return "Structure your thoughts: Make an engaging Hook, deliver 2 distinct central points, and summarize with a Call to Action.";
    }
  };

  if (isSpeechPhase) {
    return (
      <div className="w-full max-w-4xl bg-poster-card/95 border-2 border-poster-border rounded-3xl p-8 md:p-12 backdrop-blur shadow-2xl transition-all duration-300 relative overflow-hidden flex flex-col items-center text-center" id="timer-panel-focused">
        {/* Decorative category neon back-glow */}
        <div
          className="absolute inset-0 bg-gradient-to-b from-poster-gold/5 via-transparent to-transparent pointer-events-none"
        />

        {/* 1. Timer at the top - Big and Clear */}
        <div className="mb-6 flex flex-col items-center justify-center w-full">
          {state === 'COUNTDOWN' ? (
            <div className="flex flex-col items-center justify-center select-none w-full py-4">
              <span className="text-xs font-mono tracking-[0.3em] text-poster-gold uppercase font-black bg-poster-gold/10 px-4 py-1.5 rounded-full border border-poster-gold/20 mb-4 animate-pulse">
                Get Ready
              </span>
              <div className="text-8xl sm:text-9xl font-display font-black text-poster-gold animate-bounce duration-1000">
                {countdownNum}
              </div>
            </div>
          ) : state === 'SPEECH_RUNNING' ? (
            <div className="flex flex-col items-center justify-center select-none w-full">
              <span className="text-xs font-mono tracking-[0.3em] text-[#00d26a] uppercase font-black bg-[#00d26a]/10 px-4 py-1.5 rounded-full border border-[#00d26a]/20 mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#00d26a] animate-ping" />
                Live Speaking Active
              </span>
              <div className={`font-mono text-8xl sm:text-9xl md:text-[10rem] font-black tracking-tighter leading-none ${isTimerPaused ? 'text-poster-cream/50 animate-pulse' : 'text-[#00d26a] drop-shadow-[0_0_20px_rgba(0,210,106,0.4)]'}`}>
                {formatTime(speechTimeLeft)}
              </div>
            </div>
          ) : state === 'SPEECH_DONE' ? (
            <div className="flex flex-col items-center justify-center select-none w-full py-4">
              <span className="text-xs font-mono tracking-[0.3em] text-[#ff2d55] uppercase font-black bg-[#ff2d55]/10 px-4 py-1.5 rounded-full border border-[#ff2d55]/20 mb-4">
                Speech Ended
              </span>
              <div className="text-6xl sm:text-8xl font-display font-black text-[#ff2d55] drop-shadow-[0_0_25px_rgba(255,45,85,0.4)] uppercase tracking-wide">
                Time's Up
              </div>
            </div>
          ) : null}
        </div>

        {/* Divider line */}
        <div className="w-full max-w-lg h-[1px] bg-poster-border/40 my-4" />

        {/* 2. Under the timer: Topic (Center, Big, Bold) */}
        <div className="my-6 max-w-3xl w-full">
          <span className="text-[11px] font-mono tracking-[0.25em] text-poster-gold uppercase block mb-3 font-bold">
            Category: {selectedTopic.category}
          </span>
          <h2 className="font-display text-2xl sm:text-4xl md:text-5xl font-black text-poster-cream leading-snug tracking-tight px-4 mb-4">
            {selectedTopic.textEn}
          </h2>
          <p className="text-xl sm:text-2xl md:text-3xl font-sans font-extrabold text-poster-gold leading-relaxed tracking-wide px-4">
            {selectedTopic.textUr}
          </p>
        </div>

        {/* Controls */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-md">
          {state === 'SPEECH_RUNNING' && (
            <>
              <button
                onClick={onPauseToggle}
                className="w-full sm:w-auto px-6 py-3 bg-poster-card hover:bg-poster-bg border border-poster-border text-poster-cream font-mono text-xs font-bold rounded-xl uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isTimerPaused ? (
                  <>
                    <Play className="w-4 h-4 fill-poster-cream" /> Resume Speech
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4 fill-poster-cream" /> Pause Speech
                  </>
                )}
              </button>
              <button
                onClick={onSkipSpeech}
                className="w-full sm:w-auto px-6 py-3 bg-poster-orange/90 hover:bg-poster-orange border border-poster-orange/50 text-poster-cream font-mono text-xs font-bold rounded-xl uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <SkipForward className="w-4 h-4" /> End Speech
              </button>
            </>
          )}

          {state === 'SPEECH_DONE' && (
            <button
              onClick={onReset}
              className="px-8 py-3.5 bg-poster-gold hover:bg-poster-gold/90 text-poster-bg font-display font-black text-sm rounded-xl uppercase tracking-widest transition-all hover:scale-105 active:scale-95 shadow-lg cursor-pointer"
            >
              Back to Wheel
            </button>
          )}
        </div>

        {/* Footer Hotkeys */}
        <div className="mt-8 border-t border-poster-border/20 pt-4 w-full flex flex-wrap items-center justify-center gap-y-2 gap-x-5 text-[10px] font-mono text-poster-cream/30 text-center">
          <span className="flex items-center gap-1">
            <kbd className="bg-poster-bg px-1.5 py-0.5 rounded border border-poster-border/40 font-bold">Space</kbd>
            <span>to Play/Pause</span>
          </span>
          <span className="flex items-center gap-1">
            <kbd className="bg-poster-bg px-1.5 py-0.5 rounded border border-poster-border/40 font-bold">R</kbd>
            <span>to Reset Board</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl bg-poster-card/95 border border-poster-border rounded-3xl p-6 md:p-8 backdrop-blur shadow-2xl transition-all duration-300 relative overflow-hidden" id="timer-panel-container">
      {/* Decorative category neon back-glow */}
      <div
        className="absolute -top-16 -right-16 w-36 h-36 rounded-full opacity-10 blur-2xl pointer-events-none"
        style={{ backgroundColor: selectedTopic.color }}
      />
      
      {/* Header Topic Category Tag */}
      <div className="flex items-center justify-between mb-4 border-b border-poster-border/40 pb-4">
        <div className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full animate-pulse"
            style={{ backgroundColor: selectedTopic.color }}
          />
          <span className="font-mono text-xs text-poster-cream/80 tracking-wider uppercase font-bold">
            Topic {selectedTopic.id} &bull; {selectedTopic.category}
          </span>
        </div>
        <div className="flex gap-2 text-xs font-mono text-poster-cream/50">
          <span className="bg-poster-bg px-2 py-1 rounded border border-poster-border/60 font-semibold">[Enter] Hotkey</span>
        </div>
      </div>

      {/* Main Selected Topic Card */}
      <div className="mb-6 select-text text-center md:text-left">
        <h3 className="font-display text-xl md:text-2xl font-extrabold text-poster-cream leading-relaxed mb-2">
          {selectedTopic.textEn}
        </h3>
        <p className="text-sm md:text-base font-sans text-poster-cream/70 font-medium italic mb-2">
          {selectedTopic.textUr}
        </p>
      </div>

      {/* TIMING CONTROL VIEWS */}
      <div className="flex flex-col items-center justify-center p-4 bg-poster-bg/80 border border-poster-border/50 rounded-2xl mb-6">
        {/* Phase Subtitle Status Banner */}
        <div className="mb-3 text-center">
          <span className="text-[10px] uppercase tracking-widest font-mono text-poster-cream/50 font-bold block">
            Current Stage
          </span>
          <h4 className="font-display font-black text-lg text-poster-gold uppercase tracking-wide mt-1">
            {state === 'TOPIC_SHOWN' && '⏳ Step 1: Ready to Prepare'}
            {state === 'PREP_RUNNING' && '📋 Step 1: Preparing Your Speech'}
            {state === 'PREP_DONE' && '✅ Step 1: Prep Done! Ready to Talk'}
          </h4>
        </div>

        {/* Circular Timing Display (when timer is actively running or shown) */}
        {state === 'PREP_RUNNING' && (
          <div className="relative w-44 h-44 flex items-center justify-center my-2">
            {/* SVG Track */}
            <svg className="w-full h-full -rotate-90">
              <circle
                cx="88"
                cy="88"
                r={radius}
                fill="none"
                stroke="rgba(244, 235, 208, 0.12)"
                strokeWidth="10"
              />
              <circle
                cx="88"
                cy="88"
                r={radius}
                fill="none"
                className={`transition-all duration-1000 ease-linear ${getTimerBorderColor()}`}
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            
            {/* Timing Text in Center */}
            <div className="absolute flex flex-col items-center justify-center select-none text-center">
              <span className={`font-mono text-4xl font-extrabold tracking-tight ${isTimerPaused ? 'text-poster-cream/50 animate-pulse' : 'text-poster-cream'}`}>
                {state === 'PREP_RUNNING' ? prepTimeLeft : formatTime(speechTimeLeft)}
              </span>
              <span className="text-[9px] font-mono tracking-widest text-poster-cream/50 uppercase mt-1">
                {isTimerPaused ? '🔴 PAUSED' : '⏲️ SECS LEFT'}
              </span>
            </div>
          </div>
        )}

        {/* Step-by-Step Prompt Views */}

        {/* 1. TOPIC SHOWN - READY TO PREPARE */}
        {state === 'TOPIC_SHOWN' && (
          <div className="text-center py-6 flex flex-col items-center max-w-md">
            <div className="w-16 h-16 rounded-full bg-poster-card border border-poster-border flex items-center justify-center mb-4 text-poster-gold shadow-lg">
              <Timer className="w-8 h-8" />
            </div>
            <p className="text-sm text-poster-cream/80 font-sans mb-5 leading-relaxed">
              Take <strong className="text-poster-gold">30 seconds</strong> to map your thoughts, draft your arguments, and find your rhythm.
            </p>
            <button
              onClick={onStartPrep}
              className="flex items-center gap-2 px-6 py-3.5 bg-poster-gold hover:bg-poster-gold/80 hover:scale-105 active:scale-95 text-poster-bg font-display font-black text-sm rounded-xl tracking-wide uppercase shadow-lg shadow-poster-bg/40 transform transition-all duration-200 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-poster-bg" />
              Start Preparation (30s)
            </button>
          </div>
        )}

        {/* 2. PREP RUNNING */}
        {state === 'PREP_RUNNING' && (
          <div className="text-center py-1 flex flex-col items-center col-span-1">
            <p className="text-xs text-poster-cream/60 font-mono tracking-wide uppercase mb-3">
              Preparation Time Remaining
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={onPauseToggle}
                className="flex items-center gap-1.5 px-4 py-2 bg-poster-card hover:bg-poster-bg border border-poster-border text-poster-cream font-mono text-xs rounded-lg uppercase tracking-wider cursor-pointer"
              >
                {isTimerPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-poster-cream" /> Resume
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-poster-cream" /> Pause
                  </>
                )}
              </button>
              <button
                onClick={onSkipPrep}
                className="flex items-center gap-1.5 px-4 py-2 bg-poster-card hover:bg-poster-bg border border-poster-border text-poster-gold font-mono text-xs rounded-lg uppercase tracking-wider cursor-pointer font-bold"
              >
                <SkipForward className="w-3.5 h-3.5" /> Skip
              </button>
            </div>
          </div>
        )}

        {/* 3. PREP DONE */}
        {state === 'PREP_DONE' && (
          <div className="text-center py-6 flex flex-col items-center max-w-md">
            <div className="w-16 h-16 rounded-full bg-poster-card border border-poster-border/40 flex items-center justify-center mb-4 text-poster-gold shadow-glow shadow-poster-gold/20">
              <PlayCircle className="w-9 h-9" />
            </div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-poster-gold font-bold mb-1">
              Preparation Finished!
            </p>
            <h5 className="font-display font-black text-xl text-poster-cream mb-2">
              Ready to Speak?
            </h5>
            <p className="text-xs text-poster-cream/70 font-sans mb-5 leading-relaxed">
              Stand tall, breathe deeply. On start, we will countdown 3 seconds and then commence the 2-minute speaker clock.
            </p>
            <button
              onClick={onStartSpeech}
              className="flex items-center gap-2 px-6 py-3.5 bg-poster-gold hover:bg-poster-gold/80 hover:scale-105 active:scale-95 text-poster-bg font-display font-black text-sm rounded-xl tracking-wide uppercase shadow-lg shadow-poster-bg/40 transform transition-all duration-200 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-poster-bg" />
              Begin Countdown Beeps
            </button>
          </div>
        )}
      </div>

      {/* Footer Hotkey Guides */}
      <div className="mt-5 border-t border-poster-border/40 pt-4 flex flex-wrap items-center justify-center gap-y-2 gap-x-5 text-[10px] font-mono text-poster-cream/40 text-center">
        <span className="flex items-center gap-1">
          <CornerDownLeft className="w-3 h-3 text-poster-cream/30" />
          <kbd className="bg-poster-bg px-1.5 py-0.5 rounded border border-poster-border/60 font-bold min-w-8 inline-block">Enter</kbd>
          <span>to advance stages</span>
        </span>
        <span className="flex items-center gap-1">
          <kbd className="bg-poster-bg px-1.5 py-0.5 rounded border border-poster-border/60 font-bold min-w-8 inline-block">Space</kbd>
          <span>to Play/Pause</span>
        </span>
        <span className="flex items-center gap-1">
          <kbd className="bg-poster-bg px-1.5 py-0.5 rounded border border-poster-border/60 font-bold min-w-8 inline-block">R</kbd>
          <span>to Reset Topic</span>
        </span>
      </div>
    </div>
  );
}
