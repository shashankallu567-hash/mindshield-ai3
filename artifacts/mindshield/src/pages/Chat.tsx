import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Loader2, Sparkles, BrainCircuit, Mic, MicOff, Music, ChevronDown, ChevronUp, Volume2 } from "lucide-react";
import { cn, EMOTION_MAP, BURNOUT_COLORS } from "@/lib/utils";

type Message = {
  id: string;
  role: 'user' | 'ai';
  content: string;
  analysis?: {
    emotion: string;
    hiddenEmotion?: string;
    burnoutRisk: string;
    confidence: number;
    spotifyPlaylistId?: string;
  };
};

type HistoryItem = { role: string; content: string };

// Browser SpeechRecognition types
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}
interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

const SpeechRecognitionAPI =
  (window as Window & { SpeechRecognition?: new () => SpeechRecognitionInstance; webkitSpeechRecognition?: new () => SpeechRecognitionInstance }).SpeechRecognition ||
  (window as Window & { SpeechRecognition?: new () => SpeechRecognitionInstance; webkitSpeechRecognition?: new () => SpeechRecognitionInstance }).webkitSpeechRecognition;

export default function Chat() {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showSpotify, setShowSpotify] = useState(false);
  const [currentPlaylistId, setCurrentPlaylistId] = useState<string | null>(null);
  const [speechSupported] = useState(!!SpeechRecognitionAPI);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: 'ai',
      content: "Hello! I'm MindShield AI, your emotional wellness companion. 🧠✨\n\nI can:\n• Detect your emotions from text OR voice\n• Answer any questions about mental health, stress, or wellbeing\n• Provide personalized coping solutions\n• Play Spotify music matched to your mood\n\nHow are you feeling today? You can type or tap the mic to speak!"
    }
  ]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  const buildHistory = (msgs: Message[]): HistoryItem[] => {
    return msgs.slice(-10).map(m => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content
    }));
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.replace(/[🧠✨⚠️🔔✅❤️😊😢😠😨😲😐]/g, ''));
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      window.speechSynthesis.speak(utterance);
    }
  };

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text.trim() };
    const currentMessages = [...messages, userMsg];
    setMessages(currentMessages);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch('/api/mindshield/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text.trim(),
          history: buildHistory(messages)
        })
      });

      const data = await response.json();

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: data.reply,
        analysis: {
          emotion: data.emotion,
          hiddenEmotion: data.hiddenEmotion,
          burnoutRisk: data.burnoutRisk,
          confidence: data.confidence,
          spotifyPlaylistId: data.spotifyPlaylistId
        }
      };

      setMessages(prev => [...prev, aiMsg]);

      if (data.spotifyPlaylistId) {
        setCurrentPlaylistId(data.spotifyPlaylistId);
        setShowSpotify(true);
      }
    } catch {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: "I'm having a moment of difficulty connecting. Please try again — I'm here for you. 💙"
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading]);

  const startListening = useCallback(() => {
    if (!SpeechRecognitionAPI || isListening) return;

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognitionRef.current = recognition;

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      const transcript = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join('');
      setInput(transcript);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
    setIsListening(true);
  }, [isListening]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleSendVoice = () => {
    if (isListening) {
      stopListening();
      if (input.trim()) {
        setTimeout(() => sendMessage(input), 300);
      }
    } else {
      startListening();
    }
  };

  const EMOTION_GRADIENTS: Record<string, string> = {
    joy: "from-yellow-500 to-orange-500",
    sadness: "from-blue-500 to-indigo-600",
    anger: "from-red-500 to-rose-600",
    fear: "from-purple-500 to-violet-600",
    love: "from-pink-500 to-rose-500",
    surprise: "from-teal-500 to-cyan-500",
    neutral: "from-slate-500 to-gray-600"
  };

  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto p-4 md:p-6 gap-4">
      {/* Header */}
      <div className="rounded-2xl p-4 flex items-center justify-between bg-gradient-to-r from-violet-600/20 to-purple-600/10 border border-violet-500/20 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
            <BrainCircuit className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-white">AI Voice Companion</h2>
            <p className="text-xs text-violet-300">Emotion detection + personalized solutions</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {speechSupported && (
            <span className="text-xs px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium">
              🎤 Voice Ready
            </span>
          )}
          {currentPlaylistId && (
            <button
              onClick={() => setShowSpotify(!showSpotify)}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30 transition-all font-medium"
            >
              <Music className="w-3.5 h-3.5" />
              Spotify
              {showSpotify ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
        </div>
      </div>

      {/* Spotify Player */}
      <AnimatePresence>
        {showSpotify && currentPlaylistId && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-2xl border border-emerald-500/20"
          >
            <iframe
              src={`https://open.spotify.com/embed/playlist/${currentPlaylistId}?utm_source=generator&theme=0`}
              width="100%"
              height="152"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto pr-1 space-y-5 pb-4">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className={cn(
                "flex gap-3 max-w-[88%] md:max-w-[78%]",
                msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
              )}
            >
              {msg.role === 'ai' ? (
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shrink-0 shadow-lg shadow-violet-500/30 text-lg">
                  🧠
                </div>
              ) : (
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shrink-0 shadow-lg shadow-cyan-500/30 text-lg">
                  👤
                </div>
              )}

              <div className={cn("flex flex-col gap-2", msg.role === 'user' ? "items-end" : "items-start")}>
                <div className={cn(
                  "p-4 rounded-2xl text-sm leading-relaxed shadow-sm whitespace-pre-wrap",
                  msg.role === 'user'
                    ? "bg-gradient-to-br from-violet-600 to-purple-700 text-white rounded-tr-sm shadow-violet-500/20"
                    : "bg-white/5 backdrop-blur-sm border border-white/10 rounded-tl-sm text-foreground"
                )}>
                  {msg.content}
                  {msg.role === 'ai' && msg.content.length > 0 && (
                    <button
                      onClick={() => speakText(msg.content)}
                      className="ml-2 inline-flex items-center gap-1 text-xs opacity-50 hover:opacity-100 transition-opacity"
                      title="Read aloud"
                    >
                      <Volume2 className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {msg.analysis && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="flex flex-wrap gap-2"
                  >
                    {/* Emotion badge */}
                    <div className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white shadow-sm bg-gradient-to-r",
                      EMOTION_GRADIENTS[msg.analysis.emotion.toLowerCase()] || "from-slate-500 to-gray-600"
                    )}>
                      <span>{EMOTION_MAP[msg.analysis.emotion.toLowerCase()]?.emoji || '🧠'}</span>
                      <span className="capitalize">{msg.analysis.emotion}</span>
                      <span className="opacity-75">{Math.round(msg.analysis.confidence * 100)}%</span>
                    </div>

                    {/* Risk badge */}
                    <div className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-semibold border",
                      BURNOUT_COLORS[msg.analysis.burnoutRisk as keyof typeof BURNOUT_COLORS] || BURNOUT_COLORS.LOW
                    )}>
                      ⚡ {msg.analysis.burnoutRisk} Risk
                    </div>

                    {/* Hidden emotion */}
                    {msg.analysis.hiddenEmotion && msg.analysis.hiddenEmotion !== 'none' && (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        <Sparkles className="w-3 h-3" />
                        {msg.analysis.hiddenEmotion}
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            </motion.div>
          ))}

          {isLoading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 max-w-[78%]">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shrink-0 text-lg">
                🧠
              </div>
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl rounded-tl-sm p-4 flex items-center gap-3">
                <div className="flex gap-1">
                  {[0, 1, 2].map(i => (
                    <motion.div
                      key={i}
                      className="w-2 h-2 rounded-full bg-violet-400"
                      animate={{ y: [0, -6, 0] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">Analyzing & crafting response...</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Voice listening indicator */}
      <AnimatePresence>
        {isListening && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300"
          >
            <motion.div
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="w-3 h-3 rounded-full bg-rose-500"
            />
            <span className="text-sm font-medium">Listening... speak now</span>
            <span className="text-xs text-rose-400 ml-auto">tap mic to stop & send</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input Area */}
      <div className="flex gap-3 items-end">
        {speechSupported && (
          <motion.button
            onClick={handleSendVoice}
            whileTap={{ scale: 0.9 }}
            className={cn(
              "shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-lg",
              isListening
                ? "bg-gradient-to-br from-rose-500 to-pink-600 shadow-rose-500/30 animate-pulse"
                : "bg-gradient-to-br from-cyan-500 to-blue-600 shadow-cyan-500/20 hover:shadow-cyan-500/40"
            )}
          >
            {isListening ? <MicOff className="w-5 h-5 text-white" /> : <Mic className="w-5 h-5 text-white" />}
          </motion.button>
        )}

        <div className="flex-1 relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
            placeholder={isListening ? "Listening to your voice..." : "Type or speak your thoughts..."}
            className="w-full p-4 pr-14 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition-all min-h-[56px] max-h-[120px] shadow-inner"
            rows={2}
          />
          <motion.button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isLoading}
            whileTap={{ scale: 0.9 }}
            className="absolute right-3 bottom-3 p-2.5 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all hover:shadow-lg hover:shadow-violet-500/30 shadow-violet-500/20"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
