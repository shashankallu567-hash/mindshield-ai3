import { useGetDashboard } from "@workspace/api-client-react";
import { format, parseISO } from "date-fns";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import { Activity, AlertTriangle, HeartPulse, Loader2, Calendar } from "lucide-react";
import { cn, EMOTION_MAP, BURNOUT_COLORS } from "@/lib/utils";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data, isLoading, isError } = useGetDashboard();

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-muted-foreground font-medium animate-pulse">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8 text-destructive" />
        </div>
        <h2 className="text-xl font-bold mb-2">Unable to load dashboard</h2>
        <p className="text-muted-foreground max-w-md">There was an error fetching your emotional analytics. This might be because the API backend hasn't generated enough data yet.</p>
      </div>
    );
  }

  // Process data for charts
  const historyData = [...data.history].reverse().map(record => ({
    time: format(parseISO(record.timestamp), 'MMM d, HH:mm'),
    confidence: Math.round(record.confidence * 100),
    emotion: record.emotion
  }));

  // Group emotions for pie chart
  const emotionCounts = data.history.reduce((acc, curr) => {
    const emotion = curr.emotion.toLowerCase();
    acc[emotion] = (acc[emotion] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(emotionCounts).map(([name, value]) => ({
    name, value
  }));

  const PIE_COLORS = ['#8b5cf6', '#3b82f6', '#0ea5e9', '#ec4899', '#f59e0b', '#10b981', '#f43f5e'];

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold text-white mb-2">Emotional Overview</h1>
        <p className="text-muted-foreground">Your mental wellness metrics and recent history.</p>
      </div>

      {/* Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="glass-panel p-6 rounded-2xl relative overflow-hidden"
        >
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-primary/20 rounded-full blur-2xl" />
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-muted-foreground">Stability Score</h3>
            <Activity className="text-primary w-5 h-5" />
          </div>
          <div className="flex items-end gap-2">
            <span className="text-5xl font-display font-bold">{data.stabilityScore}</span>
            <span className="text-muted-foreground mb-1">/ 100</span>
          </div>
          <div className="w-full bg-white/5 h-2 rounded-full mt-4 overflow-hidden">
            <motion.div 
              initial={{ width: 0 }} animate={{ width: `${data.stabilityScore}%` }} transition={{ duration: 1, delay: 0.5 }}
              className="h-full bg-gradient-to-r from-secondary to-primary rounded-full"
            />
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="glass-panel p-6 rounded-2xl"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-muted-foreground">Dominant Emotion</h3>
            <HeartPulse className="text-secondary w-5 h-5" />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-4xl">{EMOTION_MAP[data.dominantEmotion.toLowerCase()]?.emoji || '🧠'}</span>
            <span className="text-3xl font-display font-bold capitalize">{data.dominantEmotion}</span>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="glass-panel p-6 rounded-2xl"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-muted-foreground">Burnout Risk</h3>
            <AlertTriangle className={cn("w-5 h-5", 
              data.burnoutLevel === 'HIGH' ? 'text-destructive' : 
              data.burnoutLevel === 'MEDIUM' ? 'text-amber-500' : 'text-emerald-500'
            )} />
          </div>
          <div className={cn(
            "inline-flex px-4 py-2 rounded-xl border font-bold text-xl",
            BURNOUT_COLORS[data.burnoutLevel as keyof typeof BURNOUT_COLORS] || BURNOUT_COLORS.LOW
          )}>
            {data.burnoutLevel} RISK
          </div>
        </motion.div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }}
          className="glass-panel p-6 rounded-2xl lg:col-span-2"
        >
          <h3 className="font-display font-semibold text-lg mb-6">Confidence Timeline</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="time" stroke="#ffffff50" fontSize={12} tickMargin={10} />
                <YAxis stroke="#ffffff50" fontSize={12} tickFormatter={(val) => `${val}%`} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#1e1e2d', borderColor: '#ffffff20', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="confidence" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={3}
                  dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, fill: '#fff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 }}
          className="glass-panel p-6 rounded-2xl flex flex-col items-center justify-center"
        >
          <h3 className="font-display font-semibold text-lg mb-2 w-full text-left">Distribution</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#1e1e2d', borderColor: '#ffffff20', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-4">
            {pieData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                <span className="capitalize">{entry.name}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* History Table */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
        className="glass-panel rounded-2xl overflow-hidden"
      >
        <div className="p-6 border-b border-white/5">
          <h3 className="font-display font-semibold text-lg">Recent Interactions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground bg-white/5 uppercase">
              <tr>
                <th className="px-6 py-4 font-medium">Time</th>
                <th className="px-6 py-4 font-medium">MessageSnippet</th>
                <th className="px-6 py-4 font-medium">Emotion</th>
                <th className="px-6 py-4 font-medium">Burnout Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.history.slice(0, 10).map((record) => (
                <tr key={record.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-muted-foreground flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {format(parseISO(record.timestamp), 'MMM d, HH:mm')}
                  </td>
                  <td className="px-6 py-4">
                    <span className="truncate block max-w-[200px] md:max-w-md">{record.message}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <span>{EMOTION_MAP[record.emotion.toLowerCase()]?.emoji}</span>
                      <span className="capitalize font-medium">{record.emotion}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2.5 py-1 rounded-md text-xs font-semibold border",
                      BURNOUT_COLORS[record.burnoutRisk as keyof typeof BURNOUT_COLORS] || BURNOUT_COLORS.LOW
                    )}>
                      {record.burnoutRisk}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.history.length === 0 && (
            <div className="p-8 text-center text-muted-foreground">
              No history found. Try chatting with MindShield first!
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
