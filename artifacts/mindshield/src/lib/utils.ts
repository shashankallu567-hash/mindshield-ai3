import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const EMOTION_MAP: Record<string, { emoji: string, color: string }> = {
  joy: { emoji: "😊", color: "text-chart-5" },
  sadness: { emoji: "😢", color: "text-chart-2" },
  anger: { emoji: "😠", color: "text-destructive" },
  fear: { emoji: "😨", color: "text-chart-4" },
  love: { emoji: "❤️", color: "text-pink-500" },
  surprise: { emoji: "😲", color: "text-chart-3" },
  neutral: { emoji: "😐", color: "text-muted-foreground" },
};

export const BURNOUT_COLORS = {
  HIGH: "bg-destructive/20 text-destructive border-destructive/30",
  MEDIUM: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  LOW: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
};
