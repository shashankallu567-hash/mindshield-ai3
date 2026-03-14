import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, CameraOff, Loader2, RefreshCw, AlertCircle } from "lucide-react";
import { cn, EMOTION_MAP, BURNOUT_COLORS } from "@/lib/utils";

type DetectionResult = {
  emotion: string;
  confidence: number;
  description: string;
  burnoutRisk: string;
  timestamp: string;
};

const EMOTION_GRADIENTS: Record<string, string> = {
  joy: "from-yellow-400 to-orange-500",
  sadness: "from-blue-500 to-indigo-600",
  anger: "from-red-500 to-rose-600",
  fear: "from-purple-500 to-violet-700",
  love: "from-pink-500 to-rose-500",
  surprise: "from-teal-400 to-cyan-500",
  neutral: "from-slate-500 to-gray-600"
};

const EMOTION_BG: Record<string, string> = {
  joy: "bg-yellow-500/10 border-yellow-500/30",
  sadness: "bg-blue-500/10 border-blue-500/30",
  anger: "bg-red-500/10 border-red-500/30",
  fear: "bg-purple-500/10 border-purple-500/30",
  love: "bg-pink-500/10 border-pink-500/30",
  surprise: "bg-cyan-500/10 border-cyan-500/30",
  neutral: "bg-slate-500/10 border-slate-500/30"
};

export default function VideoDetect() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [isActive, setIsActive] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<DetectionResult | null>(null);
  const [history, setHistory] = useState<DetectionResult[]>([]);
  const [permission, setPermission] = useState<'pending' | 'granted' | 'denied'>('pending');

  const captureAndAnalyze = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || isAnalyzing) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx || video.videoWidth === 0) return;

    canvas.width = 320;
    canvas.height = 240;
    ctx.drawImage(video, 0, 0, 320, 240);
    const base64 = canvas.toDataURL('image/jpeg', 0.7).split(',')[1];

    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/mindshield/analyze-frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64 })
      });

      const data = await response.json();
      const result: DetectionResult = {
        ...data,
        timestamp: new Date().toLocaleTimeString()
      };

      setCurrentResult(result);
      setHistory(prev => [result, ...prev.slice(0, 9)]);
    } catch {
      // silently fail on analysis errors - keep camera running
    } finally {
      setIsAnalyzing(false);
    }
  }, [isAnalyzing]);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setPermission('granted');
      setIsActive(true);

      // Analyze every 4 seconds
      intervalRef.current = setInterval(captureAndAnalyze, 4000);
    } catch (err) {
      const e = err as Error;
      if (e.name === 'NotAllowedError') {
        setPermission('denied');
        setError("Camera access denied. Please allow camera permission and try again.");
      } else {
        setError("Could not start camera: " + e.message);
      }
    }
  };

  const stopCamera = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
    setIsAnalyzing(false);
  };

  useEffect(() => {
    if (isActive && intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(captureAndAnalyze, 4000);
    }
  }, [captureAndAnalyze, isActive]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const emotionKey = currentResult?.emotion.toLowerCase() ?? 'neutral';
  const emotionGrad = EMOTION_GRADIENTS[emotionKey] || EMOTION_GRADIENTS.neutral;
  const emotionBg = EMOTION_BG[emotionKey] || EMOTION_BG.neutral;

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-1">
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">Video</span> Emotion Detection
        </h1>
        <p className="text-muted-foreground">AI analyzes your facial expression every 4 seconds using your camera</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Camera Feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-black border border-white/10 aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              className={cn("w-full h-full object-cover", !isActive && "hidden")}
              muted
              playsInline
            />
            <canvas ref={canvasRef} className="hidden" />

            {!isActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-slate-900 to-slate-800">
                <div className="w-20 h-20 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                  <Camera className="w-10 h-10 text-cyan-400" />
                </div>
                {permission === 'denied' ? (
                  <div className="text-center px-8">
                    <AlertCircle className="w-6 h-6 text-red-400 mx-auto mb-2" />
                    <p className="text-red-400 font-medium">Camera Access Denied</p>
                    <p className="text-xs text-muted-foreground mt-1">Allow camera permission in your browser settings</p>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">Camera is off — click Start to begin</p>
                )}
              </div>
            )}

            {/* Scanning overlay */}
            {isActive && (
              <div className="absolute inset-0 pointer-events-none">
                {/* Corner brackets */}
                <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-cyan-400 rounded-tl-lg" />
                <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-cyan-400 rounded-tr-lg" />
                <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-cyan-400 rounded-bl-lg" />
                <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-cyan-400 rounded-br-lg" />

                {/* Scanning line */}
                <motion.div
                  className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-60"
                  animate={{ top: ["10%", "90%", "10%"] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                />

                {/* Analysis status */}
                {isAnalyzing && (
                  <div className="absolute top-3 right-3 flex items-center gap-2 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs text-cyan-300 border border-cyan-500/30">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Analyzing...
                  </div>
                )}
              </div>
            )}

            {/* Live emotion overlay */}
            <AnimatePresence>
              {isActive && currentResult && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute bottom-4 left-4 right-4 flex items-center justify-between bg-black/70 backdrop-blur-md rounded-xl px-4 py-3 border border-white/10"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{EMOTION_MAP[emotionKey]?.emoji || '🧠'}</span>
                    <div>
                      <p className={cn("font-bold capitalize text-sm bg-clip-text text-transparent bg-gradient-to-r", emotionGrad)}>
                        {currentResult.emotion}
                      </p>
                      <p className="text-xs text-muted-foreground">{Math.round(currentResult.confidence * 100)}% confidence</p>
                    </div>
                  </div>
                  <span className={cn(
                    "text-xs px-2 py-1 rounded-lg border font-semibold",
                    BURNOUT_COLORS[currentResult.burnoutRisk as keyof typeof BURNOUT_COLORS] || BURNOUT_COLORS.LOW
                  )}>
                    {currentResult.burnoutRisk}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Error */}
          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-start gap-3">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {/* Controls */}
          <div className="flex gap-3">
            {!isActive ? (
              <motion.button
                onClick={startCamera}
                whileTap={{ scale: 0.95 }}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-all"
              >
                <Camera className="w-5 h-5" />
                Start Camera Detection
              </motion.button>
            ) : (
              <>
                <motion.button
                  onClick={stopCamera}
                  whileTap={{ scale: 0.95 }}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 text-white font-semibold shadow-lg shadow-red-500/20 hover:shadow-red-500/40 transition-all"
                >
                  <CameraOff className="w-5 h-5" />
                  Stop Camera
                </motion.button>
                <motion.button
                  onClick={captureAndAnalyze}
                  disabled={isAnalyzing}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-3.5 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={cn("w-5 h-5", isAnalyzing && "animate-spin")} />
                </motion.button>
              </>
            )}
          </div>
        </div>

        {/* Right panel */}
        <div className="space-y-4">
          {/* Current Detection */}
          <AnimatePresence mode="wait">
            {currentResult ? (
              <motion.div
                key={currentResult.timestamp}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={cn("p-6 rounded-2xl border", emotionBg)}
              >
                <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-4">Current Detection</h3>
                <div className="text-center space-y-3">
                  <div className={cn("inline-flex w-20 h-20 rounded-full items-center justify-center text-4xl bg-gradient-to-br shadow-2xl mx-auto", emotionGrad)}>
                    {EMOTION_MAP[emotionKey]?.emoji || '🧠'}
                  </div>
                  <div>
                    <p className={cn("text-2xl font-bold capitalize bg-clip-text text-transparent bg-gradient-to-r", emotionGrad)}>
                      {currentResult.emotion}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">{currentResult.description}</p>
                  </div>
                  <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${currentResult.confidence * 100}%` }}
                      className={cn("h-full bg-gradient-to-r rounded-full", emotionGrad)}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">{Math.round(currentResult.confidence * 100)}% confidence</p>
                  <div className={cn(
                    "inline-flex px-3 py-1.5 rounded-lg border text-xs font-bold",
                    BURNOUT_COLORS[currentResult.burnoutRisk as keyof typeof BURNOUT_COLORS]
                  )}>
                    ⚡ Burnout Risk: {currentResult.burnoutRisk}
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="p-6 rounded-2xl border border-white/5 bg-white/2 text-center">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
                  <Camera className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground text-sm">Start camera to begin facial emotion detection</p>
              </div>
            )}
          </AnimatePresence>

          {/* Detection History */}
          {history.length > 0 && (
            <div className="rounded-2xl border border-white/5 bg-white/2 overflow-hidden">
              <div className="px-4 py-3 border-b border-white/5">
                <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Detection History</h3>
              </div>
              <div className="divide-y divide-white/5 max-h-64 overflow-y-auto">
                {history.map((item, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3">
                    <span className="text-xl">{EMOTION_MAP[item.emotion.toLowerCase()]?.emoji || '🧠'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium capitalize">{item.emotion}</p>
                      <p className="text-xs text-muted-foreground">{item.timestamp}</p>
                    </div>
                    <div className={cn(
                      "text-xs px-2 py-0.5 rounded border",
                      BURNOUT_COLORS[item.burnoutRisk as keyof typeof BURNOUT_COLORS]
                    )}>
                      {item.burnoutRisk}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
