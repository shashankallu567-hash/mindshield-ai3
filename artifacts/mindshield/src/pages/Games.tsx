import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Wind, MousePointerClick, Target, Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

// --- Game 1: Breathing ---
function BreathingGame() {
  const [phase, setPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    if (!isActive) return;
    
    let timer: NodeJS.Timeout;
    if (phase === 'Inhale') {
      timer = setTimeout(() => setPhase('Hold'), 4000);
    } else if (phase === 'Hold') {
      timer = setTimeout(() => setPhase('Exhale'), 7000); // 4-7-8 breathing
    } else {
      timer = setTimeout(() => setPhase('Inhale'), 8000);
    }
    return () => clearTimeout(timer);
  }, [phase, isActive]);

  const scale = phase === 'Inhale' ? 1.5 : phase === 'Hold' ? 1.5 : 1;
  const duration = phase === 'Inhale' ? 4 : phase === 'Hold' ? 7 : 8;

  return (
    <div className="flex flex-col items-center justify-center h-[500px] w-full">
      {!isActive ? (
        <button 
          onClick={() => { setIsActive(true); setPhase('Inhale'); }}
          className="px-8 py-4 rounded-full bg-primary text-white font-bold text-lg hover:scale-105 transition-transform flex items-center gap-2 shadow-xl shadow-primary/20"
        >
          <Play fill="currentColor" /> Start 4-7-8 Breathing
        </button>
      ) : (
        <div className="relative w-64 h-64 flex items-center justify-center">
          <motion.div
            initial={{ scale: 1 }}
            animate={{ scale }}
            transition={{ duration, ease: "easeInOut" }}
            className="absolute inset-0 bg-gradient-to-tr from-secondary/40 to-primary/40 rounded-full blur-md"
          />
          <motion.div
            initial={{ scale: 1 }}
            animate={{ scale }}
            transition={{ duration, ease: "easeInOut" }}
            className="absolute inset-4 bg-gradient-to-tr from-secondary to-primary rounded-full shadow-2xl shadow-primary/50 flex items-center justify-center border-2 border-white/20"
          >
            <span className="text-white font-display font-bold text-2xl drop-shadow-md z-10">
              {phase}
            </span>
          </motion.div>
          <button 
            onClick={() => setIsActive(false)}
            className="absolute -bottom-20 text-muted-foreground hover:text-white flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Stop
          </button>
        </div>
      )}
    </div>
  );
}

// --- Game 2: Calm Bubbles ---
function CalmBubbleGame() {
  const [bubbles, setBubbles] = useState<{ id: number, x: number, y: number, color: string }[]>([]);
  const [score, setScore] = useState(0);
  const [isActive, setIsActive] = useState(false);

  const colors = ['bg-blue-400', 'bg-purple-400', 'bg-teal-400', 'bg-pink-400'];

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setBubbles(prev => {
        if (prev.length > 10) return prev; // max 10 bubbles
        const newBubble = {
          id: Date.now() + Math.random(),
          x: Math.random() * 80 + 10, // 10% to 90%
          y: Math.random() * 80 + 10,
          color: colors[Math.floor(Math.random() * colors.length)]
        };
        return [...prev, newBubble];
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive]);

  const popBubble = (id: number) => {
    setBubbles(prev => prev.filter(b => b.id !== id));
    setScore(s => s + 1);
  };

  return (
    <div className="relative h-[500px] w-full bg-background/50 rounded-2xl overflow-hidden border border-white/5">
      <div className="absolute top-4 left-4 z-10 glass-panel px-4 py-2 rounded-xl">
        <span className="font-bold text-xl text-primary">Score: {score}</span>
      </div>

      {!isActive ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-20">
          <button 
            onClick={() => { setIsActive(true); setScore(0); setBubbles([]); }}
            className="px-8 py-4 rounded-full bg-primary text-white font-bold text-lg hover:scale-105 transition-transform flex items-center gap-2 shadow-xl"
          >
            <Play fill="currentColor" /> Play Bubble Pop
          </button>
        </div>
      ) : (
        <button 
          onClick={() => setIsActive(false)}
          className="absolute top-4 right-4 z-10 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
      )}

      <AnimatePresence>
        {bubbles.map(bubble => (
          <motion.div
            key={bubble.id}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.8, y: [0, -20, 0] }}
            exit={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 0.5, y: { repeat: Infinity, duration: 2, ease: "easeInOut" } }}
            onClick={() => popBubble(bubble.id)}
            className={cn(
              "absolute w-16 h-16 rounded-full cursor-pointer shadow-lg backdrop-blur-md border border-white/30 flex items-center justify-center hover:opacity-100",
              bubble.color
            )}
            style={{ left: `${bubble.x}%`, top: `${bubble.y}%` }}
          >
            <div className="w-3 h-3 bg-white/50 rounded-full absolute top-3 left-3" />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// --- Game 3: Focus Dot ---
function FocusDotGame() {
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [isActive, setIsActive] = useState(false);
  const [clicks, setClicks] = useState(0);

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setPos({
        x: Math.random() * 80 + 10,
        y: Math.random() * 80 + 10
      });
    }, 2000 - Math.min(clicks * 50, 1500)); // gets faster!
    
    return () => clearInterval(interval);
  }, [isActive, clicks]);

  const handleClick = () => {
    setClicks(c => c + 1);
    setPos({ x: Math.random() * 80 + 10, y: Math.random() * 80 + 10 });
  };

  return (
    <div className="relative h-[500px] w-full bg-background/50 rounded-2xl overflow-hidden border border-white/5">
      <div className="absolute top-4 left-4 z-10 glass-panel px-4 py-2 rounded-xl">
        <span className="font-bold text-xl text-accent">Focus: {clicks}</span>
      </div>

      {!isActive ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-20">
          <button 
            onClick={() => { setIsActive(true); setClicks(0); }}
            className="px-8 py-4 rounded-full bg-accent text-white font-bold text-lg hover:scale-105 transition-transform flex items-center gap-2 shadow-xl shadow-accent/20"
          >
            <Play fill="currentColor" /> Start Focus Training
          </button>
        </div>
      ) : (
        <button 
          onClick={() => setIsActive(false)}
          className="absolute top-4 right-4 z-10 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
      )}

      {isActive && (
        <motion.button
          animate={{ left: `${pos.x}%`, top: `${pos.y}%` }}
          transition={{ type: "spring", stiffness: 50, damping: 10 }}
          onClick={handleClick}
          className="absolute w-12 h-12 bg-accent rounded-full shadow-[0_0_30px_rgba(var(--color-accent),0.8)] border-2 border-white/50 -translate-x-1/2 -translate-y-1/2"
        />
      )}
    </div>
  );
}


export default function Games() {
  const [activeTab, setActiveTab] = useState<'breathing' | 'bubbles' | 'focus'>('breathing');

  const TABS = [
    { id: 'breathing', label: 'Breathing', icon: Wind, color: 'text-primary' },
    { id: 'bubbles', label: 'Calm Pop', icon: MousePointerClick, color: 'text-secondary' },
    { id: 'focus', label: 'Focus Dot', icon: Target, color: 'text-accent' },
  ] as const;

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-4xl font-display font-bold text-white mb-4">Mindful Exercises</h1>
        <p className="text-muted-foreground text-lg">Take a break. Play these simple exercises to reduce burnout, regain focus, and re-center your mind.</p>
      </div>

      <div className="flex justify-center mb-8">
        <div className="glass-panel p-1.5 rounded-2xl inline-flex gap-1">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "px-6 py-3 rounded-xl font-medium flex items-center gap-2 transition-all relative",
                activeTab === tab.id ? "text-white" : "text-muted-foreground hover:text-white hover:bg-white/5"
              )}
            >
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="gameTab" 
                  className="absolute inset-0 bg-white/10 rounded-xl"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <tab.icon className={cn("w-5 h-5 relative z-10", activeTab === tab.id ? tab.color : "")} />
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <motion.div 
        key={activeTab}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="glass-panel rounded-3xl p-6 md:p-10 shadow-2xl"
      >
        {activeTab === 'breathing' && <BreathingGame />}
        {activeTab === 'bubbles' && <CalmBubbleGame />}
        {activeTab === 'focus' && <FocusDotGame />}
      </motion.div>
    </div>
  );
}
