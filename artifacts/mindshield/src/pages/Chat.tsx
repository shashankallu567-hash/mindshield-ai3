import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Loader2, Info, Sparkles, BrainCircuit } from "lucide-react";
import { useAnalyzeMessage } from "@workspace/api-client-react";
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
  };
};

export default function Chat() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: 'ai',
      content: "Hello. I am MindShield, your emotional wellness companion. How are you feeling today? You can vent, share your thoughts, or just chat."
    }
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const analyzeMutation = useAnalyzeMessage();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, analyzeMutation.isPending]);

  const handleSend = () => {
    if (!input.trim() || analyzeMutation.isPending) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput("");

    analyzeMutation.mutate({ data: { message: userMsg.content } }, {
      onSuccess: (data) => {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'ai',
          content: data.wellnessSuggestion,
          analysis: {
            emotion: data.emotion,
            hiddenEmotion: data.hiddenEmotion,
            burnoutRisk: data.burnoutRisk,
            confidence: data.confidence
          }
        }]);
      },
      onError: () => {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'ai',
          content: "I'm having trouble analyzing right now. Could you try again in a moment?"
        }]);
      }
    });
  };

  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto p-4 md:p-6 gap-4">
      
      <div className="glass-panel rounded-2xl p-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30">
            <BrainCircuit className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-lg">Mind Chat</h2>
            <p className="text-xs text-muted-foreground">Real-time emotional analysis</p>
          </div>
        </div>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto pr-2 space-y-6 pb-4"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3 }}
              className={cn(
                "flex gap-3 max-w-[85%] md:max-w-[75%]",
                msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
              )}
            >
              {msg.role === 'ai' ? (
                <img 
                  src={`${import.meta.env.BASE_URL}images/ai-avatar.png`}
                  alt="AI"
                  className="w-8 h-8 rounded-full shadow-lg border border-white/10 shrink-0 object-cover bg-background"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-accent to-blue-500 shrink-0 shadow-lg" />
              )}

              <div className={cn(
                "flex flex-col gap-2",
                msg.role === 'user' ? "items-end" : "items-start"
              )}>
                <div className={cn(
                  "p-4 rounded-2xl text-sm md:text-base shadow-sm leading-relaxed",
                  msg.role === 'user' 
                    ? "bg-gradient-to-br from-primary to-primary/80 text-white rounded-tr-sm" 
                    : "glass-panel rounded-tl-sm"
                )}>
                  {msg.content}
                </div>

                {msg.analysis && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="flex flex-wrap gap-2 mt-1"
                  >
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium glass-panel border-white/10">
                      <span>{EMOTION_MAP[msg.analysis.emotion.toLowerCase()]?.emoji || '🧠'}</span>
                      <span className="capitalize">{msg.analysis.emotion}</span>
                      <span className="text-muted-foreground ml-1">{Math.round(msg.analysis.confidence * 100)}%</span>
                    </div>
                    
                    <div className={cn(
                      "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border",
                      BURNOUT_COLORS[msg.analysis.burnoutRisk as keyof typeof BURNOUT_COLORS] || BURNOUT_COLORS.LOW
                    )}>
                      Risk: {msg.analysis.burnoutRisk}
                    </div>

                    {msg.analysis.hiddenEmotion && (
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-accent/20 text-accent-foreground border border-accent/30">
                        <Sparkles className="w-3 h-3" />
                        Hidden: {msg.analysis.hiddenEmotion}
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            </motion.div>
          ))}
          
          {analyzeMutation.isPending && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex gap-3 max-w-[75%]"
            >
              <img 
                src={`${import.meta.env.BASE_URL}images/ai-avatar.png`}
                alt="AI"
                className="w-8 h-8 rounded-full shadow-lg border border-white/10 shrink-0 object-cover bg-background"
              />
              <div className="glass-panel rounded-2xl rounded-tl-sm p-4 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">Analyzing patterns...</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="relative mt-auto">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Type your thoughts here..."
          className="w-full p-4 pr-14 rounded-2xl glass-panel text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all min-h-[60px] max-h-[120px]"
          rows={2}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || analyzeMutation.isPending}
          className="absolute right-3 bottom-3 p-2.5 rounded-xl bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95 shadow-lg shadow-primary/20"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
