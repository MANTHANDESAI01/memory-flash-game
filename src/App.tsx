import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, Flame, RotateCcw, Zap, Clock, BrainCircuit,
  Settings2, ListOrdered, Music, Move, Shuffle,
  EyeOff, Skull, ArrowUp, ArrowRight, ArrowDown, ArrowLeft, 
  ArrowUpRight, ArrowDownRight, ArrowDownLeft, ArrowUpLeft, Circle, ChevronLeft, AudioLines, Gift
} from 'lucide-react';

const HINDI_MESSAGES = [
  "Kya bhai itna bhi nahi hota 😭",
  "Tere se na ho payega 😂",
  "Focus kar bhai, reel kam dekh 📱",
  "Memory gaya kya vacation pe? 🧠✈️",
  "Itna easy tha yaar 😩",
  "Dimaag ON kar bhai 🔥",
  "Try again... is baar sach me 😂",
  "Gajab beizzati hai yaar 🤦",
  "Ekdum waqt badal diye, jazbaat badal diye 😭",
  "Badam khana shuru kar de bhai 🥜",
  "Chyawanprash nahi khaya kya aaj? 🥄",
  "Aise kaise chalega bhaiya? 🤔",
  "System hang ho gaya kya tera? 🖥️",
  "Tujhse accha toh chhota baccha khelega 🍼",
  "Bas itni hi memory thi? 😂",
  "WiFi chhod, dimaag recharge kar le 📶",
  "Neend mein khel raha hai kya? 😴",
  "Lagta hai tera processor slow hai 🐢",
  "Khatam! Tata! Bye Bye! 👋",
  "Beta tumse na ho payega 🤷",
  "Dimag ki batti jala de bhai 💡",
  "Reel scroll karna band kar ab 🎬",
  "Chullu bhar paani mein dub ja 💧"
];

type GameState = 'CATEGORY_SELECT' | 'START' | 'SHOWING' | 'WAITING' | 'GAMEOVER' | 'WATCHING_AD';
type GameMode = 'COLOR' | 'NUMBER' | 'SOUND' | 'DIRECTION' | 'MIXED' | 'SPEED' | 'REVERSE' | 'INVISIBLE' | 'TRAP' | 'SHUFFLE' | 'CHAOS';

interface ModeDef {
  id: GameMode;
  name: string;
  desc: string;
  icon: any;
  unlockLevel: number;
}

const GAME_MODES: ModeDef[] = [
  { id: 'COLOR', name: 'Color Mode', desc: 'Distinct colors for every tile', icon: Zap, unlockLevel: 1 },
  { id: 'NUMBER', name: 'Number Mode', desc: 'Tiles show sequence numbers', icon: ListOrdered, unlockLevel: 2 },
  { id: 'SOUND', name: 'Sound Mode', desc: 'Melodic audio patterns', icon: Music, unlockLevel: 3 },
  { id: 'DIRECTION', name: 'Direction Mode', desc: 'Follow the arrows', icon: Move, unlockLevel: 5 },
  { id: 'SPEED', name: 'Speed Mode', desc: 'Ultra-fast flashing patterns', icon: Clock, unlockLevel: 7 },
  { id: 'REVERSE', name: 'Reverse Mode', desc: 'Repeat the pattern backwards', icon: RotateCcw, unlockLevel: 10 },
  { id: 'INVISIBLE', name: 'Invisible Mode', desc: 'Faint barely-visible patterns', icon: EyeOff, unlockLevel: 12 },
  { id: 'TRAP', name: 'Trap Mode', desc: 'Ignore fake distracting flashes', icon: Flame, unlockLevel: 15 },
  { id: 'SHUFFLE', name: 'Shuffle Mode', desc: 'Tiles scramble after pattern', icon: Shuffle, unlockLevel: 18 },
  { id: 'MIXED', name: 'Mixed Mode', desc: 'Random game mode every level', icon: Settings2, unlockLevel: 20 },
  { id: 'CHAOS', name: 'Chaos Mode', desc: 'Absolute unpredictability', icon: Skull, unlockLevel: 25 },
];

const ARROWS = [ArrowUpLeft, ArrowUp, ArrowUpRight, ArrowLeft, Circle, ArrowRight, ArrowDownLeft, ArrowDown, ArrowDownRight];

const AudioContextRef = typeof window !== 'undefined' ? window.AudioContext || (window as any).webkitAudioContext : null;
let audioCtx: AudioContext | null = null;
const getAudioCtx = () => {
  if (!audioCtx && AudioContextRef) {
    audioCtx = new AudioContextRef();
  }
  return audioCtx;
};

const PENTATONIC_FREQS = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99];

export const playSound = (type: 'CLICK' | 'TONE' | 'ERROR', index = 0, durationMs = 300) => {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    
    // Resume without awaiting just in case
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (type === 'CLICK') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'ERROR') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.3);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'TONE') {
      osc.type = 'triangle'; // Clearer, audible on weak speakers
      osc.frequency.setValueAtTime(PENTATONIC_FREQS[index % 9] || 440, now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
      
      const holdTime = Math.max(0.05, (durationMs / 1000) - 0.05);
      gain.gain.setValueAtTime(0.2, now + holdTime);
      gain.gain.exponentialRampToValueAtTime(0.001, now + holdTime + 0.1);
      
      osc.start(now);
      osc.stop(now + holdTime + 0.15);
    }
  } catch (e) {
    console.warn("Audio playback issue:", e);
  }
};

const MODE_THEMES: Record<string, { accent: string; glow: string; bg: string; radial: string }> = {
  'CATEGORY_SELECT': { accent: '#00ff9d', glow: 'rgba(0, 255, 157, 0.5)', bg: '#0a0a0c', radial: '#1a1a24' },
  'COLOR': { accent: '#00ff9d', glow: 'rgba(0, 255, 157, 0.5)', bg: '#0a0a0c', radial: '#1a1a24' },
  'NUMBER': { accent: '#00d2ff', glow: 'rgba(0, 210, 255, 0.5)', bg: '#05111a', radial: '#0b2438' },
  'SOUND': { accent: '#b52eff', glow: 'rgba(181, 46, 255, 0.5)', bg: '#0f051a', radial: '#211036' },
  'DIRECTION': { accent: '#ff8a00', glow: 'rgba(255, 138, 0, 0.5)', bg: '#170c00', radial: '#331a00' },
  'SPEED': { accent: '#ff2e93', glow: 'rgba(255, 46, 147, 0.5)', bg: '#1a0510', radial: '#360920' },
  'REVERSE': { accent: '#ff3636', glow: 'rgba(255, 54, 54, 0.5)', bg: '#1a0505', radial: '#360a0a' },
  'INVISIBLE': { accent: '#a0a0a0', glow: 'rgba(160, 160, 160, 0.3)', bg: '#080808', radial: '#141414' },
  'TRAP': { accent: '#ff00ff', glow: 'rgba(255, 0, 255, 0.5)', bg: '#140014', radial: '#280028' },
  'SHUFFLE': { accent: '#ffd700', glow: 'rgba(255, 215, 0, 0.5)', bg: '#141100', radial: '#292200' },
  'MIXED': { accent: '#00ff9d', glow: 'rgba(0, 255, 157, 0.5)', bg: '#0a0a0c', radial: '#1a1a24' },
  'CHAOS': { accent: '#ff0000', glow: 'rgba(255, 0, 0, 0.6)', bg: '#120000', radial: '#290000' }
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>('CATEGORY_SELECT');
  const [gameMode, setGameMode] = useState<GameMode>('COLOR');
  const [activeMode, setActiveMode] = useState<GameMode>('COLOR');
  
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  
  const [highScore, setHighScore] = useState(() => parseInt(localStorage.getItem('memoryFlashHighScore') || '0', 10));
  const [maxReachedLevel, setMaxReachedLevel] = useState(() => parseInt(localStorage.getItem('memoryFlashMaxLevel') || '1', 10));
  
  const [streak, setStreak] = useState(0);
  const [pattern, setPattern] = useState<number[]>([]);
  const [playerStep, setPlayerStep] = useState(0);
  
  const [activeTile, setActiveTile] = useState<number | null>(null);
  const [fakeTile, setFakeTile] = useState<number | null>(null);
  const [shuffledIndices, setShuffledIndices] = useState<number[]>(Array.from({ length: 9 }, (_, i) => i));
  const [isReverse, setIsReverse] = useState(false);
  const [hasUsedContinue, setHasUsedContinue] = useState(false);
  const [adTimeLeft, setAdTimeLeft] = useState(0);

  // Audio context initialization on first interaction
  useEffect(() => {
    const initAudio = () => {
      const ctx = getAudioCtx();
      if (ctx?.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('click', initAudio, { once: true });
    window.addEventListener('touchstart', initAudio, { once: true, passive: true });
    return () => {
      window.removeEventListener('click', initAudio);
      window.removeEventListener('touchstart', initAudio);
    };
  }, []);
  const [distraction, setDistraction] = useState(false);
  
  const [timeLeft, setTimeLeft] = useState(10);
  const [hindiMessage, setHindiMessage] = useState("");
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const updateMaxLevel = (lvl: number) => {
    if (lvl > maxReachedLevel) {
      setMaxReachedLevel(lvl);
      localStorage.setItem('memoryFlashMaxLevel', lvl.toString());
    }
  };

  const startLevel = useCallback((currentLevel: number) => {
    const newPattern: number[] = [];
    const targetLength = currentLevel + 2; 
    
    for (let i = 0; i < targetLength; i++) {
      newPattern.push(Math.floor(Math.random() * 9));
    }
    
    setPattern(newPattern);
    setLevel(currentLevel);
    updateMaxLevel(currentLevel);
    setPlayerStep(0);
    setGameState('SHOWING');
    
    // Evaluate active mode
    let currentMode = gameMode;
    if (gameMode === 'MIXED') {
      const basicModes: GameMode[] = ['COLOR', 'NUMBER', 'SOUND', 'DIRECTION', 'SPEED', 'REVERSE', 'INVISIBLE', 'TRAP', 'SHUFFLE'];
      currentMode = basicModes[Math.floor(Math.random() * basicModes.length)];
    }
    setActiveMode(currentMode);

    const isChaos = gameMode === 'CHAOS';
    
    setIsReverse(currentMode === 'REVERSE' || isChaos || (currentMode === 'COLOR' && currentLevel >= 15 && Math.random() > 0.5));
    setDistraction(currentMode === 'TRAP' || isChaos || (currentMode === 'COLOR' && currentLevel >= 10 && Math.random() > 0.6));
    
    setShuffledIndices(Array.from({ length: 9 }, (_, i) => i));

    playSequence(newPattern, currentLevel, currentMode, isChaos);
  }, [gameMode]);

  const playSequence = async (seq: number[], lvl: number, mode: GameMode, isChaos: boolean) => {
    let timePerTile = Math.max(400, 800 - (lvl * 30));
      
    if (mode === 'SPEED' || isChaos) timePerTile *= 0.45;
    if (lvl >= 30 && mode !== 'SPEED' && !isChaos) timePerTile = Math.max(50, timePerTile);
    
    const activeTime = timePerTile * 0.7;
    const gapTime = timePerTile * 0.3;

    for (let i = 0; i < seq.length; i++) {
      if ((mode === 'TRAP' || isChaos || (mode === 'COLOR' && lvl >= 20)) && Math.random() > 0.6) {
        setFakeTile(Math.floor(Math.random() * 9));
        await new Promise(r => setTimeout(r, activeTime / 2));
        setFakeTile(null);
      }

      setActiveTile(seq[i]);
      if (mode === 'SOUND' || isChaos) {
        playSound('TONE', seq[i], activeTime);
      } else {
        playSound('CLICK');
      }
      
      await new Promise(r => setTimeout(r, activeTime));
      setActiveTile(null);
      await new Promise(r => setTimeout(r, gapTime));
    }

    if (mode === 'SHUFFLE' || isChaos) {
      setShuffledIndices(prev => [...prev].sort(() => Math.random() - 0.5));
    }

    setGameState('WAITING');
    const inputTime = Math.max(3, 10 - Math.floor(lvl / 5) + (seq.length * 0.5));
    setTimeLeft(inputTime);
  };

  useEffect(() => {
    if (gameState === 'WAITING' && timeLeft > 0) {
      timerRef.current = setTimeout(() => setTimeLeft(prev => prev - 0.1), 100);
    } else if (gameState === 'WAITING' && timeLeft <= 0) {
      handleGameOver();
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [gameState, timeLeft]);

  const handleTileClick = (index: number) => {
    if (gameState !== 'WAITING') return;

    const expectedTile = isReverse 
      ? pattern[pattern.length - 1 - playerStep]
      : pattern[playerStep];

    if (index === expectedTile) {
      // Correct
      if (activeMode === 'SOUND' || gameMode === 'CHAOS') {
        playSound('TONE', index, 300);
      } else {
        playSound('CLICK');
      }
      
      const newStep = playerStep + 1;
      setPlayerStep(newStep);
      
      setActiveTile(index);
      setTimeout(() => setActiveTile(null), 150);

      if (newStep === pattern.length) {
        setGameState('SHOWING');
        const comboMultiplier = 1 + (streak * 0.1);
        const levelPoints = 10 * comboMultiplier;
        const timeBonus = Math.floor(timeLeft) * 2;
        
        setScore(prev => prev + Math.floor(levelPoints + timeBonus));
        setStreak(prev => prev + 1);
        
        setTimeout(() => {
          startLevel(level + 1);
        }, 1000);
      }
    } else {
      // Wrong
      playSound('ERROR');
      handleGameOver();
      setActiveTile(index);
      setTimeout(() => setActiveTile(null), 300);
    }
  };

  const handleGameOver = () => {
    setGameState('GAMEOVER');
    setStreak(0);
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('memoryFlashHighScore', score.toString());
    }
    const msg = level === 1 
      ? "Level 1 pe hi out? 😭"
      : HINDI_MESSAGES[Math.floor(Math.random() * HINDI_MESSAGES.length)];
    setHindiMessage(level >= 15 && msg.includes("easy") ? "Okay it was hard.. 😂" : msg);
  };

  const resetGame = () => {
    setScore(0);
    setHasUsedContinue(false);
    startLevel(1);
  };

  const startGameWithMode = (mode: GameMode) => {
    playSound('CLICK');
    setGameMode(mode);
    setHasUsedContinue(false);
    setGameState('START');
  };

  const resumeGame = () => {
    setHasUsedContinue(true);
    setPlayerStep(0);
    setGameState('SHOWING');
    playSequence(pattern, level, activeMode, gameMode === 'CHAOS');
  };

  const handleWatchAd = () => {
    playSound('CLICK');
    setGameState('WATCHING_AD');
    setAdTimeLeft(3);
  };

  useEffect(() => {
    if (gameState === 'WATCHING_AD' && adTimeLeft > 0) {
      const timer = setTimeout(() => setAdTimeLeft(prev => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [gameState, adTimeLeft]);

  let currentThemeKey = activeMode;
  if (gameState === 'CATEGORY_SELECT') currentThemeKey = 'CATEGORY_SELECT';
  else if (gameState === 'START') currentThemeKey = gameMode;
  
  const theme = MODE_THEMES[currentThemeKey] || MODE_THEMES['COLOR'];

  return (
    <div className="min-h-screen text-[var(--color-text-main)] font-sans flex flex-col items-center justify-center relative overflow-hidden transition-all duration-700"
      style={{ 
        backgroundColor: theme.bg,
        background: `radial-gradient(circle at 50% 50%, ${theme.radial} 0, ${theme.bg} 100%)`,
        '--color-accent': theme.accent,
        '--color-accent-glow': theme.glow,
        '--color-bg': theme.bg
      } as React.CSSProperties}
    >
      <div className={`absolute inset-0 z-0 pointer-events-none transition-all duration-1000 ease-in-out opacity-20
        ${distraction && gameState === 'SHOWING' ? 'rotate-1 scale-105' : 'rotate-0 scale-100'}`}
      />

      {(gameState === 'SHOWING' || gameState === 'WAITING' || gameState === 'GAMEOVER') && (
        <header className="absolute top-[20px] sm:top-[40px] w-full flex justify-between px-[20px] sm:px-[60px] items-start z-10 max-w-[1024px]">
          <div className="flex flex-col gap-[4px] items-start">
            <span className="text-[10px] sm:text-[12px] uppercase tracking-[2px] text-[var(--color-text-dim)] flex items-center gap-1">Score</span>
            <span className="text-[24px] sm:text-[32px] font-bold text-[var(--color-accent)] drop-shadow-[0_0_10px_var(--color-accent-glow)]">{score.toString().padStart(4, '0')}</span>
          </div>
          <div className="flex flex-col gap-[4px] items-center text-center">
            <span className="text-[10px] sm:text-[12px] uppercase tracking-[2px] text-[var(--color-text-dim)] flex items-center gap-1">
               Level
            </span>
            <span className="text-[24px] sm:text-[32px] font-bold text-[var(--color-accent)] drop-shadow-[0_0_10px_var(--color-accent-glow)]">{level}</span>
          </div>
          <div className="flex flex-col gap-[4px] items-end text-right">
            <span className="text-[10px] sm:text-[12px] uppercase tracking-[2px] text-[var(--color-text-dim)] flex items-center gap-1">
               {activeMode} MODE
            </span>
            <span className="text-[14px] font-bold text-[var(--color-text-dim)]">{isReverse ? '(REVERSE)' : ''}</span>
          </div>
        </header>
      )}

      {gameState === 'CATEGORY_SELECT' && (
        <div className="absolute inset-0 z-50 bg-[var(--color-bg)] overflow-y-auto px-4 py-12 flex flex-col items-center">
          <div className="text-[32px] sm:text-[42px] font-[800] text-[var(--color-accent)] mb-[10px] uppercase text-center animate-pulse">
            Select Game Mode
          </div>
          <p className="text-[var(--color-text-dim)] mb-8 text-center max-w-md">
            Unlock new modes as you reach higher levels. Your highest level reached is <strong className="text-[var(--color-accent)]">{maxReachedLevel}</strong>.
          </p>

          <div className="flex flex-col gap-4 w-full max-w-xl">
            {GAME_MODES.map((mode) => {
              const isLocked = maxReachedLevel < mode.unlockLevel;
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  disabled={isLocked}
                  onClick={() => startGameWithMode(mode.id)}
                  className={`flex items-center p-4 rounded-2xl border transition-all duration-300 text-left
                    ${isLocked 
                      ? 'bg-white/5 border-white/5 opacity-50 cursor-not-allowed' 
                      : 'bg-white/5 border-white/10 hover:bg-white/10 hover:scale-[1.02] active:scale-[0.98] cursor-pointer'
                    }`}
                >
                  <div className={`p-3 rounded-full mr-4 ${isLocked ? 'bg-white/10 text-white/50' : 'bg-[var(--color-accent)]/20 text-[var(--color-accent)]'}`}>
                    <Icon size={24} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className={`font-bold text-[18px] ${isLocked ? 'text-white/50' : 'text-white'}`}>{mode.name}</h3>
                      {isLocked && <span className="text-[12px] text-[var(--color-danger)] font-bold tracking-widest uppercase">Unlocks LVL {mode.unlockLevel}</span>}
                    </div>
                    <p className="text-[14px] text-[var(--color-text-dim)] mt-1">{mode.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(gameState === 'SHOWING' || gameState === 'WAITING') && (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 w-full mt-16 sm:mt-0">
          <div className={`relative w-full max-w-[420px] aspect-square bg-[var(--color-surface)] border border-white/5 rounded-[20px] p-[15px] sm:p-[20px] grid grid-cols-3 grid-rows-3 gap-[10px] sm:gap-[15px] shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-transform duration-300
            ${distraction && gameState === 'SHOWING' ? 'scale-95 rotate-1' : 'scale-100 rotate-0'}
          `}>
            {streak > 1 && (
              <div className="absolute -right-[20px] -top-[20px] bg-[var(--color-accent)] text-[var(--color-bg)] w-[40px] h-[40px] rounded-full flex items-center justify-center font-extrabold text-[14px] shadow-[0_0_15px_var(--color-accent-glow)] z-20">
                {streak}
              </div>
            )}

            {shuffledIndices.map((originalIndex, layoutPosition) => {
              const i = originalIndex;
              const isActive = activeTile === i;
              const isFake = fakeTile === i;
              
              const isFaint = activeMode === 'INVISIBLE';
              const ArrowIcon = ARROWS[i];
              
              let bgStyle = 'rgba(255,255,255,0.03)';
              let boxStyle = 'none';
              let borderStyle = '1px solid rgba(255,255,255,0.05)';
              
              let highlightColor = 'var(--color-accent)';
              if (activeMode === 'COLOR' || gameMode === 'CHAOS') {
                highlightColor = ['#FF2E93', '#FF8A00', '#FFD700', '#00D2FF', '#00FF9D', '#B52EFF', '#FF3636', '#8A2BE2', '#39FF14'][i];
              }
              
              if (isActive) {
                bgStyle = isFaint ? `${highlightColor}33` : highlightColor;
                boxStyle = isFaint ? 'none' : `0 0 30px ${highlightColor}80`;
                borderStyle = `1px solid ${highlightColor}`;
              } else if (isFake) {
                bgStyle = isFaint ? 'rgba(255, 0, 255, 0.2)' : '#ff00ff';
                boxStyle = isFaint ? 'none' : `0 0 30px rgba(255,0,255,0.5)`;
                borderStyle = '1px solid #ff00ff';
              }

              return (
                <button
                  key={i}
                  onClick={() => handleTileClick(i)}
                  disabled={gameState !== 'WAITING'}
                  className={`flex items-center justify-center w-full h-full rounded-[12px] transition-all duration-150 relative 
                    ${gameState === 'WAITING' ? 'cursor-pointer hover:bg-white/5' : 'cursor-default'}
                  `}
                  style={{
                    background: bgStyle,
                    boxShadow: boxStyle,
                    border: borderStyle
                  }}
                >
                  {(activeMode === 'NUMBER' || gameMode === 'CHAOS') && isActive && (
                    <span className="text-white text-4xl font-bold drop-shadow-md">{i + 1}</span>
                  )}
                  {(activeMode === 'DIRECTION' || gameMode === 'CHAOS') && isActive && (
                    <ArrowIcon size={40} className="text-white drop-shadow-md" />
                  )}
                  {activeMode === 'SOUND' && isActive && (
                    <AudioLines size={40} className="text-white animate-pulse drop-shadow-md" />
                  )}
                </button>
              )
            })}
          </div>

          <div className="mt-[20px] sm:mt-[40px] text-center w-full max-w-[420px]">
            <AnimatePresence mode="wait">
              {gameState === 'SHOWING' && (
                <motion.div 
                  key="showing"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center justify-center gap-2 text-[20px] tracking-[1px] font-light mb-[10px] h-[24px] text-white"
                >
                  <Zap size={20} className="animate-pulse" />
                  <span>Watch the Pattern</span>
                </motion.div>
              )}

              {gameState === 'WAITING' && (
                <motion.div 
                  key="waiting"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center w-full"
                >
                  <div className="flex items-center justify-center gap-2 text-[20px] tracking-[1px] font-light mb-[10px] h-[24px] text-[var(--color-accent)]">
                      <BrainCircuit size={20} />
                      <span>{isReverse ? 'Your Turn! (REVERSE)' : 'Your Turn!'}</span>
                  </div>
                  <div className="w-full h-[4px] bg-white/10 rounded-[2px] overflow-hidden mt-[10px]">
                    <motion.div 
                      className="h-full bg-[var(--color-accent)] transition-all duration-100 ease-linear"
                      style={{ 
                        width: `${Math.max(0, (timeLeft / (10 - Math.floor(level / 5) + (pattern.length * 0.5))) * 100)}%`
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      )}

      <AnimatePresence>
        {gameState === 'START' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[var(--color-bg)]/90 backdrop-blur-md px-4"
          >
            <button onClick={() => setGameState('CATEGORY_SELECT')} className="absolute top-6 left-6 text-white/50 hover:text-white flex items-center gap-2 transition-colors">
              <ChevronLeft size={24} /> Back to Modes
            </button>
            <div className="text-[36px] sm:text-[48px] text-center font-[800] text-[var(--color-accent)] mb-[10px] uppercase">{GAME_MODES.find(m => m.id === gameMode)?.name}</div>
            <div className="text-[18px] sm:text-[22px] text-[var(--color-text-main)] mb-[30px] italic text-center">
              {GAME_MODES.find(m => m.id === gameMode)?.desc}
            </div>

            <button
              onClick={() => resetGame()}
              className="bg-[var(--color-accent)] text-[var(--color-bg)] border-none px-[40px] py-[16px] text-[18px] font-bold rounded-full cursor-pointer uppercase tracking-[2px] transition-transform duration-200 hover:scale-105 active:scale-95"
            >
              Start Game
            </button>
          </motion.div>
        )}

        {gameState === 'GAMEOVER' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[var(--color-bg)]/90 backdrop-blur-md px-4"
          >
            <div className="text-[36px] sm:text-[48px] text-center font-[800] text-[var(--color-danger)] mb-[10px] uppercase">Game Over</div>
            <div className="text-[18px] sm:text-[22px] text-[var(--color-text-main)] mb-[30px] italic text-center">
              {hindiMessage}
            </div>

            <div className="grid grid-cols-2 gap-[40px] mb-[40px]">
              <div className="text-center flex flex-col gap-1">
                <div className="text-[12px] uppercase tracking-[2px] text-[var(--color-text-dim)]">Final Score</div>
                <div className="text-[32px] font-bold text-[var(--color-accent)]" style={{ textShadow: '0 0 10px var(--color-accent-glow)' }}>{score}</div>
              </div>
              <div className="text-center flex flex-col gap-1">
                <div className="text-[12px] uppercase tracking-[2px] text-[var(--color-text-dim)]">Max Level</div>
                <div className="text-[32px] font-bold text-[var(--color-accent)]" style={{ textShadow: '0 0 10px var(--color-accent-glow)' }}>{level}</div>
              </div>
            </div>

            <div className="flex flex-col gap-3 w-full max-w-sm">
              {!hasUsedContinue && (
                <button
                  onClick={handleWatchAd}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 text-white border-none px-[30px] py-[16px] text-[16px] font-bold rounded-full cursor-pointer uppercase tracking-[1px] transition-transform duration-200 hover:scale-105 active:scale-95 text-center flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(181,46,255,0.4)]"
                >
                  <Gift size={20} /> Watch Ad to Continue
                </button>
              )}
              <div className="flex flex-col sm:flex-row gap-3 w-full">
                <button
                  onClick={() => resetGame()}
                  className="flex-1 bg-[var(--color-accent)] text-[var(--color-bg)] border-none px-[20px] py-[16px] text-[16px] font-bold rounded-full cursor-pointer uppercase tracking-[1px] transition-transform duration-200 hover:scale-[1.02] active:scale-95 text-center flex items-center justify-center"
                >
                  Try Again
                </button>
                <button
                  onClick={() => setGameState('CATEGORY_SELECT')}
                  className="flex-1 bg-white/10 text-white border-none px-[20px] py-[16px] text-[14px] font-bold rounded-full cursor-pointer uppercase tracking-[1px] transition-transform duration-200 hover:bg-white/20 active:scale-95 text-center flex items-center justify-center gap-2"
                >
                  <Settings2 size={18} /> Modes
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {gameState === 'WATCHING_AD' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 backdrop-blur-xl px-4"
          >
            <div className="text-white/50 uppercase tracking-widest text-sm mb-8 animate-pulse text-center">Simulated Ad Break</div>
            
            <div className="w-full max-w-md aspect-video bg-gray-900 rounded-2xl border border-white/10 flex flex-col items-center justify-center relative overflow-hidden mb-8 shadow-2xl">
              <Gift size={48} className="text-purple-500/50 mb-4 animate-bounce" />
              <div className="text-white/30 text-sm">Pretend an ad is playing here...</div>
              <div className="absolute bottom-4 left-4 right-4 h-1 bg-white/10 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-purple-500"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 3, ease: "linear" }}
                />
              </div>
            </div>

            {adTimeLeft > 0 ? (
              <div className="text-white/70 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs">{adTimeLeft}</span>
                Reward in {adTimeLeft}...
              </div>
            ) : (
              <button
                onClick={resumeGame}
                className="bg-purple-600 text-white border-none px-8 py-4 text-sm font-bold rounded-full cursor-pointer tracking-widest hover:bg-purple-500 transition-colors animate-pulse"
              >
                CLAIM REWARD & CONTINUE
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
