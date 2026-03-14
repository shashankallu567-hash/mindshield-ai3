import { useGetDashboard } from "@workspace/api-client-react";
import { format, parseISO } from "date-fns";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend, RadialBarChart, RadialBar
} from "recharts";
import { Activity, AlertTriangle, HeartPulse, Loader2, Calendar, TrendingUp, Brain } from "lucide-react";
import { cn, EMOTION_MAP, BURNOUT_COLORS } from "@/lib/utils";
import { motion } from "framer-motion";

const EMOTION_COLORS = {
  joy: '#f59e0b',
  sadness: '#3b82f6',
  anger: '#ef4444',
  fear: '#8b5cf6',
  love: '#ec4899',
  surprise: '#14b8a6',
  neutral: '#6b7280'
};

const PIE_COLORS = ['#8b5cf6', '#3b82f6', '#14b8a6', '#ec4899', '#f59e0b', '#10b981', '#f43f5e'];

export default function Dashboard() {
  const { data, isLoading, isError } = useGetDashboard();

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}>
            <Loader2 className="w-12 h-12 text-violet-400" />
          </motion.div>
          <p className="text-muted-foreground font-medium">Loading your emotional analytics...</p>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4 border border-red-500/30">
          <AlertTriangle className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-xl font-bold mb-2">Dashboard unavailable</h2>
        <p className="text-muted-foreground max-w-md">Chat with MindShield first to generate your emotional analytics!</p>
      </div>
    );
  }

  const historyData = [...data.history].reverse().map(record => ({
    time: format(parseISO(record.timestamp), 'MMM d HH:mm'),
    confidence: Math.round(record.confidence * 100),
    emotion: record.emotion
  }));

  const emotionCounts = data.history.reduce((acc, curr) => {
    acc[curr.emotion] = (acc[curr.emotion] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(emotionCounts).map(([name, value]) => ({ name, value }));

  const weeklyData = (data.weeklyTrend || []).map(p => ({
    date: format(parseISO(p.date), 'MMM d'),
    score: p.score,
    count: p.count
  }));

  const stabilityColor = data.stabilityScore >= 70 ? '#10b981' : data.stabilityScore >= 45 ? '#f59e0b' : '#ef4444';
  const burnoutColor = data.burnoutLevel === 'HIGH' ? '#ef4444' : data.burnoutLevel === 'MEDIUM' ? '#f59e0b' : '#10b981';
  const radialData = [{ name: 'Score', value: data.stabilityScore, fill: stabilityColor }];

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold mb-1">
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-pink-400 to-rose-500">Emotional</span>
          {" "}Dashboard
        </h1>
        <p className="text-muted-foreground">Your mental wellness metrics and trends</p>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Stability Score */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="p-6 rounded-2xl border border-white/10 bg-gradient-to-br from-violet-600/15 to-purple-600/5 relative overflow-hidden"
        >
          <div className="absolute -right-8 -top-8 w-32 h-32 bg-violet-500/10 rounded-full blur-2xl" />
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Stability Score</h3>
            <Activity className="text-violet-400 w-5 h-5" />
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <RadialBarChart width={80} height={80} innerRadius={25} outerRadius={38} data={radialData} startAngle={90} endAngle={-270}>
                <RadialBar dataKey="value" cornerRadius={8} background={{ fill: 'rgba(255,255,255,0.05)' }} />
              </RadialBarChart>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-bold" style={{ color: stabilityColor }}>{data.stabilityScore}</span>
              </div>
            </div>
            <div>
              <div className="text-4xl font-bold" style={{ color: stabilityColor }}>{data.stabilityScore}</div>
              <div className="text-xs text-muted-foreground">out of 100</div>
            </div>
          </div>
          <div className="mt-4 w-full bg-white/5 h-2 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }} animate={{ width: `${data.stabilityScore}%` }} transition={{ duration: 1.2, delay: 0.5 }}
              className="h-full rounded-full"
              style={{ background: `linear-gradient(to right, ${stabilityColor}88, ${stabilityColor})` }}
            />
          </div>
        </motion.div>

        {/* Dominant Emotion */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="p-6 rounded-2xl border border-white/10 bg-gradient-to-br from-cyan-600/15 to-blue-600/5 relative overflow-hidden"
        >
          <div className="absolute -right-8 -top-8 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl" />
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Dominant Emotion</h3>
            <HeartPulse className="text-cyan-400 w-5 h-5" />
          </div>
          <div className="flex items-center gap-4">
            <div className="text-5xl">{EMOTION_MAP[data.dominantEmotion.toLowerCase()]?.emoji || '🧠'}</div>
            <div>
              <div className="text-2xl font-bold capitalize text-cyan-300">{data.dominantEmotion}</div>
              <div className="text-xs text-muted-foreground">{data.history.length} total sessions</div>
            </div>
          </div>
          {pieData.length > 0 && (
            <div className="mt-4 flex gap-2 flex-wrap">
              {pieData.slice(0, 4).map((e, i) => (
                <div key={e.name} className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg bg-white/5 border border-white/5">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="capitalize">{e.name}</span>
                  <span className="text-muted-foreground">×{e.value}</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Burnout Risk */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="p-6 rounded-2xl border border-white/10 bg-gradient-to-br from-rose-600/15 to-pink-600/5 relative overflow-hidden"
        >
          <div className="absolute -right-8 -top-8 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl" />
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Burnout Risk</h3>
            <AlertTriangle className="text-rose-400 w-5 h-5" />
          </div>
          <div
            className="text-5xl font-black mb-3"
            style={{ color: burnoutColor }}
          >
            {data.burnoutLevel === 'HIGH' ? '🔥' : data.burnoutLevel === 'MEDIUM' ? '⚡' : '✅'}
          </div>
          <div className={cn(
            "inline-flex px-4 py-2 rounded-xl border font-bold text-lg",
            BURNOUT_COLORS[data.burnoutLevel as keyof typeof BURNOUT_COLORS] || BURNOUT_COLORS.LOW
          )}>
            {data.burnoutLevel} RISK
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            {data.burnoutLevel === 'HIGH' ? 'Rest immediately. Seek support.' :
              data.burnoutLevel === 'MEDIUM' ? 'Practice regular self-care.' :
                'Keep up the healthy habits!'}
          </p>
        </motion.div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Wellness Timeline */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35 }}
          className="p-6 rounded-2xl border border-white/10 bg-white/3 backdrop-blur-sm lg:col-span-2"
        >
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="w-5 h-5 text-violet-400" />
            <h3 className="font-bold text-lg">7-Day Wellness Score</h3>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
                <XAxis dataKey="date" stroke="#ffffff40" fontSize={11} tickMargin={8} />
                <YAxis stroke="#ffffff40" fontSize={11} domain={[0, 100]} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: '#1a1a2e', borderColor: '#ffffff15', borderRadius: '12px', fontSize: '12px' }}
                  formatter={(val) => [`${val}`, 'Wellness Score']}
                />
                <Bar dataKey="score" fill="url(#barGradient)" radius={[6, 6, 0, 0]} />
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Emotion Distribution Pie */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }}
          className="p-6 rounded-2xl border border-white/10 bg-white/3 backdrop-blur-sm flex flex-col"
        >
          <div className="flex items-center gap-2 mb-4">
            <Brain className="w-5 h-5 text-pink-400" />
            <h3 className="font-bold text-lg">Emotion Mix</h3>
          </div>
          {pieData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
              No data yet — start chatting!
            </div>
          ) : (
            <>
              <div className="h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                      {pieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} stroke="transparent" />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: '#1a1a2e', borderColor: '#ffffff15', borderRadius: '12px', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 mt-3 justify-center">
                {pieData.map((entry, i) => (
                  <div key={entry.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="capitalize">{entry.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>
      </div>

      {/* Confidence Timeline */}
      {historyData.length > 1 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
          className="p-6 rounded-2xl border border-white/10 bg-white/3 backdrop-blur-sm"
        >
          <div className="flex items-center gap-2 mb-6">
            <Activity className="w-5 h-5 text-cyan-400" />
            <h3 className="font-bold text-lg">Confidence Timeline</h3>
          </div>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyData.slice(-20)} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
                <XAxis dataKey="time" stroke="#ffffff40" fontSize={10} tickMargin={8} />
                <YAxis stroke="#ffffff40" fontSize={10} domain={[0, 100]} tickFormatter={v => `${v}%`} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: '#1a1a2e', borderColor: '#ffffff15', borderRadius: '12px', fontSize: '12px' }}
                  formatter={(val) => [`${val}%`, 'Confidence']}
                />
                <Line type="monotone" dataKey="confidence" stroke="#06b6d4" strokeWidth={2.5}
                  dot={{ fill: '#06b6d4', r: 3, strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#fff', stroke: '#06b6d4', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      {/* History Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
        className="rounded-2xl border border-white/10 bg-white/3 backdrop-blur-sm overflow-hidden"
      >
        <div className="p-5 border-b border-white/5 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-rose-400" />
          <h3 className="font-bold text-lg">Recent Sessions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-muted-foreground bg-white/3 uppercase border-b border-white/5">
                <th className="px-5 py-3 text-left font-semibold">Time</th>
                <th className="px-5 py-3 text-left font-semibold">Message</th>
                <th className="px-5 py-3 text-left font-semibold">Emotion</th>
                <th className="px-5 py-3 text-left font-semibold">Risk</th>
                <th className="px-5 py-3 text-left font-semibold">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.history.slice(0, 15).map((record) => {
                const emo = record.emotion.toLowerCase();
                return (
                  <tr key={record.id} className="hover:bg-white/3 transition-colors">
                    <td className="px-5 py-3.5 text-muted-foreground text-xs whitespace-nowrap">
                      {format(parseISO(record.timestamp), 'MMM d, HH:mm')}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="truncate block max-w-[200px] text-sm">{record.message}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{EMOTION_MAP[emo]?.emoji}</span>
                        <span className="capitalize font-medium text-sm"
                          style={{ color: EMOTION_COLORS[emo as keyof typeof EMOTION_COLORS] || '#6b7280' }}>
                          {record.emotion}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-bold border",
                        BURNOUT_COLORS[record.burnoutRisk as keyof typeof BURNOUT_COLORS] || BURNOUT_COLORS.LOW
                      )}>
                        {record.burnoutRisk}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${record.confidence * 100}%`,
                              backgroundColor: EMOTION_COLORS[emo as keyof typeof EMOTION_COLORS] || '#6b7280'
                            }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">{Math.round(record.confidence * 100)}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {data.history.length === 0 && (
            <div className="p-10 text-center text-muted-foreground">
              <Brain className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No sessions yet. Chat with MindShield to start tracking your emotions!</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
