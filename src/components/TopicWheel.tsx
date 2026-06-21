import React, { useRef, useState, useEffect } from 'react';
import { Topic } from '../types';
import { playTick, playButtonFeedback } from '../utils/audio';
import { Mic } from 'lucide-react';

interface TopicWheelProps {
  topics: Topic[];
  isSpinning: boolean;
  onSpinStart: (selectedIndex: number) => void;
  onSpinEnd: (selectedTopic: Topic) => void;
  disabled: boolean;
  selectedTopicId: number | null;
}

export default function TopicWheel({
  topics,
  isSpinning,
  onSpinStart,
  onSpinEnd,
  disabled,
  selectedTopicId
}: TopicWheelProps) {
  const wheelRef = useRef<SVGSVGElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const [rotation, setRotation] = useState(0);
  const rotationRef = useRef(0);
  const prevSelectedId = useRef<number | null>(null);

  // Sound and boundary tracking variables during animation
  const lastSegmentRef = useRef(-1);

  // SVG parameters
  const size = 380;
  const center = size / 2;
  const radius = size / 2 - 15; // padding for outermost ring
  const numSlices = topics.length || 1;
  const sliceAngle = 360 / numSlices;

  const handleSpin = () => {
    if (disabled || isSpinning) return;
    playButtonFeedback();

    // Select a random topic index (0 to numSlices - 1)
    const activeIndices = topics.map((_, i) => i);
    const randomIndex = activeIndices[Math.floor(Math.random() * activeIndices.length)];

    // Target angle formula to make slice index stop at 12 o'clock (270 degrees)
    // Slices start at 3 o'clock (0 deg) and go clockwise. 
    // To place index `randomIndex` at top (270 deg), the required stop angle of wheel is:
    const stopAngle = (270 - (randomIndex * sliceAngle + sliceAngle / 2) + 720) % 360;

    // Minimum degrees to spin: 5 full rotations (1800 degrees) plus stopAngle
    const currentRot = rotationRef.current;
    const baseRot = currentRot - (currentRot % 360);
    let targetRot = baseRot + 1800 + stopAngle;
    if (targetRot <= currentRot + 360) {
      targetRot += 360;
    }

    onSpinStart(randomIndex);

    // Dynamic animation timing for ticking sounds
    const startAngle = currentRot;
    const deltaAngle = targetRot - startAngle;
    const duration = 5000; // 5 seconds
    const startTime = performance.now();

    lastSegmentRef.current = -1;

    function animateWheel(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Custom cubic-bezier easing: cubic-bezier(0.15, 0, 0.1, 1) ease-out
      // Approximation of easeOutCubic: 1 - Math.pow(1 - progress, 3)
      // We will use a custom quintic ease-out for a realistic heavy wheel experience:
      const ease = 1 - Math.pow(1 - progress, 5);
      const currentAngle = startAngle + deltaAngle * ease;

      if (wheelRef.current) {
        wheelRef.current.style.transform = `rotate(${currentAngle}deg)`;
      }
      rotationRef.current = currentAngle;

      // Track boundary crossing to play tick sound and wobble the physical pointer
      // Slices boundary occurs every sliceAngle degrees relative to initial 0 degrees.
      // Top Pointer is at 270 degrees. 
      // The relative wheel angle at the Pointer is: (270 - currentAngle) % 360
      const pointerAngle = (270 - currentAngle + 720000) % 360;
      const currentSegment = Math.floor(pointerAngle / sliceAngle);

      if (currentSegment !== lastSegmentRef.current && lastSegmentRef.current !== -1) {
        playTick();
        if (pointerRef.current) {
          pointerRef.current.animate([
            { transform: 'translateX(-50%) rotate(0deg)' },
            { transform: 'translateX(-50%) rotate(-15deg)' },
            { transform: 'translateX(-50%) rotate(10deg)' },
            { transform: 'translateX(-50%) rotate(-3deg)' },
            { transform: 'translateX(-50%) rotate(0deg)' }
          ], {
            duration: 110,
            easing: 'ease-out'
          });
        }
      }
      lastSegmentRef.current = currentSegment;

      if (progress < 1) {
        requestAnimationFrame(animateWheel);
      } else {
        // Complete spin
        setRotation(targetRot);
        onSpinEnd(topics[randomIndex]);
      }
    }

    requestAnimationFrame(animateWheel);
  };

  // Ultra-bright high-contrast vibrant colors designed specifically for washed-out projector screens
  const getPosterCategoryColor = (category: string) => {
    switch (category) {
      case 'Technology': return '#00bcd4';   // Extremely Bright Electric Cyan
      case 'Relationships': return '#ff2d55';// Vibrant Hot Magenta Rose
      case 'Family': return '#ffaa00';       // Glowing Sunflower Amber Yellow
      case 'Society': return '#ff3b30';      // Intense Coral Red / Crimson
      case 'Ethics': return '#00d26a';       // High-Luminance Emerald Green
      case 'Education': return '#5856d6';    // Rich Deep Violet Blue
      default: return '#0ea5e9';
    }
  };

  // Build the pie slices
  const renderSlices = () => {
    return topics.map((topic, index) => {
      const startDeg = index * sliceAngle;
      const endDeg = (index + 1) * sliceAngle;

      const startRad = (startDeg * Math.PI) / 180;
      const endRad = (endDeg * Math.PI) / 180;

      // Outer point coords
      const x1 = center + radius * Math.cos(startRad);
      const y1 = center + radius * Math.sin(startRad);
      const x2 = center + radius * Math.cos(endRad);
      const y2 = center + radius * Math.sin(endRad);

      // Radial layout for text at the slice midpoint - deep insertion for maximum digit space
      const midDeg = startDeg + sliceAngle / 2;
      const midRad = (midDeg * Math.PI) / 180;
      const labelRadius = radius * 0.73;
      const tx = center + labelRadius * Math.cos(midRad);
      const ty = center + labelRadius * Math.sin(midRad);

      // Check if this topic is the currently selected or active topic
      const isSelected = selectedTopicId === topic.id;
      const sliceColor = getPosterCategoryColor(topic.category);

      return (
        <g key={topic.id} className="select-none">
          {/* Slice Path */}
          <path
            d={`M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z`}
            fill={sliceColor}
            stroke="#0a1923"
            strokeWidth="3"
            opacity={isSpinning ? 0.95 : isSelected ? 1 : 0.85}
            className="transition-all duration-300 transform"
          />
          
          {/* Radial label Group rotated dynamically - Scaled layout for high projector legibility */}
          <g transform={`translate(${tx}, ${ty}) rotate(${midDeg + 90})`}>
            <circle
              r="18"
              fill="#ffffff"
              stroke="#0a1923"
              strokeWidth="2.5"
              className="shadow-md"
            />
            <text
              textAnchor="middle"
              alignmentBaseline="central"
              y="0"
              fill="#0a1923"
              fontSize="18px"
              fontFamily="system-ui, Inter, -apple-system, sans-serif"
              fontWeight="900"
            >
              {topic.id}
            </text>
          </g>
        </g>
      );
    });
  };

  // Build the outer ring led dots (equal dynamically to segment numbers)
  const renderLedDots = () => {
    const dots = [];
    for (let i = 0; i < numSlices; i++) {
      const angle = i * sliceAngle;
      const rad = (angle * Math.PI) / 180;
      const rimRadius = radius + 6;
      const dx = center + rimRadius * Math.cos(rad);
      const dy = center + rimRadius * Math.sin(rad);

      dots.push(
        <circle
          key={`led-${i}`}
          cx={dx}
          cy={dy}
          r="4.5"
          className={`${
            isSpinning
              ? i % 2 === 0
                ? 'animate-led-even shadow-glow-amber'
                : 'animate-led-odd'
              : 'fill-poster-cream'
          } transition-all duration-200`}
        />
      );
    }
    return dots;
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        {/* Outer Circular Shadow Board */}
        <div className="absolute inset-0 rounded-full border-4 border-poster-border bg-poster-bg flex items-center justify-center shadow-[0_12px_40px_rgba(0,0,0,0.6)] overflow-hidden min-h-[380px] min-w-[380px]" id="wheel-outer-shadow">
          <div className="absolute inset-1 rounded-full border border-poster-border/40" />
        </div>

        {/* Physical Top Pointer Flag - Perfectly Horizontally Centered and Shifted Downwards */}
        <div
          ref={pointerRef}
          className="absolute top-[10px] left-1/2 z-40 origin-top -translate-x-1/2"
          style={{ width: 0, height: 0 }}
        >
          {/* Solid golden triangle needle pointing inwards */}
          <div className="absolute top-0 -left-[14px] w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[30px] border-t-amber-400 filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]" />
          <div className="absolute top-[3px] -left-[10px] w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[22px] border-t-amber-100 opacity-80" />
          <div className="absolute -top-3 -left-2 w-4 h-4 bg-poster-card rounded-full border-2 border-amber-400 shadow-md" />
        </div>

        {/* The rotating SVG element */}
        <svg
          ref={wheelRef}
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="keep-natural absolute top-0 left-0 z-10 select-none pointer-events-none origin-center"
          style={{
            transform: `rotate(${rotation}deg)`,
            filter: 'drop-shadow(0 10px 15px rgba(0,0,0,0.5))'
          }}
        >
          {/* Slices group */}
          <g id="slices-group">{renderSlices()}</g>

          {/* Golden Outer Rim Border to encapsulate slices */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#1d4e68"
            strokeWidth="3.5"
          />

          {/* Decorative outer dots rim */}
          <g id="rim-leds">{renderLedDots()}</g>
        </svg>

        {/* Inner Hub and SPIN Button */}
        <div className="absolute inset-x-0 inset-y-0 flex items-center justify-center z-30 pointer-events-none">
          <button
            onClick={handleSpin}
            disabled={disabled || isSpinning}
            className={`
              pointer-events-auto
              relative
              w-[96px] h-[96px]
              rounded-full
              border-[6px] border-poster-bg
              bg-gradient-to-br from-poster-cream via-white to-poster-gold
              text-poster-bg font-sans font-black text-xs tracking-wider uppercase
              flex flex-col items-center justify-center
              shadow-[0_12px_28px_rgba(217,155,38,0.55),_inset_0_2px_4px_rgba(255,255,255,0.8)]
              active:scale-95 hover:scale-105 active:shadow-[0_4px_10px_rgba(217,155,38,0.3)]
              disabled:from-poster-card disabled:via-poster-bg disabled:to-poster-bg
              disabled:text-poster-cream/30 disabled:border-poster-border disabled:shadow-none disabled:scale-100
              transition-all duration-300 select-none cursor-pointer
              overflow-hidden
            `}
          >
            {/* Gloss shine reflection overlay */}
            <div className="absolute inset-0.5 rounded-full bg-gradient-to-b from-white/50 to-transparent h-1/2 select-none pointer-events-none" />
            
            <Mic className="w-5 h-5 text-poster-bg stroke-[2.5] mt-1 relative z-10" />
            
            <span className="text-[14px] font-black tracking-widest mt-0.5 relative z-10">SPIN</span>
          </button>
        </div>

        {/* Center Golden Axle Core Frame ring (aesthetic) */}
        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
          <div className="w-[112px] h-[112px] rounded-full bg-poster-card border-2 border-poster-gold shadow-lg" />
        </div>
      </div>

      {/* Speed dial legend indicators */}
      <p className="text-[11px] font-mono text-poster-gold mt-3 tracking-widest uppercase font-bold">
        {isSpinning ? '🌀 Selecting Speaking Topic...' : '⚡ PRESS THE SPIN BUTTON TO START'}
      </p>
    </div>
  );
}
