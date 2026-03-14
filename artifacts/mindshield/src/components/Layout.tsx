import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { MessageSquareHeart, LayoutDashboard, Gamepad2, Shield, Menu, X, Video } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/chat", label: "AI Voice Chat", icon: MessageSquareHeart, gradient: "from-violet-500 to-purple-600" },
  { href: "/video", label: "Video Detect", icon: Video, gradient: "from-cyan-500 to-blue-600" },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, gradient: "from-pink-500 to-rose-600" },
  { href: "/games", label: "Stress Relief", icon: Gamepad2, gradient: "from-emerald-500 to-teal-600" },
];

const QUOTES = [
  "\"Peace comes from within. Do not seek it without.\"",
  "\"You don't have to control your thoughts. You just have to stop letting them control you.\"",
  "\"In the middle of every difficulty lies opportunity.\"",
  "\"The greatest glory is not in never falling, but in rising every time we fall.\""
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const quote = QUOTES[Math.floor(Date.now() / 86400000) % QUOTES.length];

  const activeHref = location === "/" ? "/chat" : location;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-white/5 z-20 relative bg-sidebar">
        {/* Gradient top glow */}
        <div className="absolute top-0 left-0 right-0 h-48 bg-gradient-to-b from-violet-600/20 to-transparent pointer-events-none" />

        <div className="p-6 flex items-center gap-3 relative z-10">
          <div className="p-2 bg-gradient-to-br from-violet-500 to-purple-700 rounded-xl shadow-lg shadow-violet-500/30">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-pink-400">
              MindShield
            </span>
            <p className="text-xs text-muted-foreground">AI Wellness Guardian</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1.5 relative z-10">
          {NAV_ITEMS.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden",
                  isActive
                    ? "text-white font-medium shadow-lg"
                    : "text-muted-foreground hover:text-white hover:bg-white/5"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className={cn("absolute inset-0 rounded-xl opacity-90 bg-gradient-to-r", item.gradient)}
                    initial={false}
                    transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                  />
                )}
                <item.icon className={cn("w-5 h-5 relative z-10 transition-transform group-hover:scale-110", isActive ? "text-white" : "")} />
                <span className="relative z-10 text-sm font-medium">{item.label}</span>
                {isActive && (
                  <span className="ml-auto relative z-10 w-1.5 h-1.5 bg-white rounded-full opacity-70" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 relative z-10">
          <div className="p-4 rounded-xl bg-gradient-to-br from-violet-500/10 to-purple-500/5 border border-violet-500/20">
            <p className="text-xs text-violet-400 mb-2 font-semibold uppercase tracking-wider">Daily Insight</p>
            <p className="text-xs italic text-muted-foreground leading-relaxed">{quote}</p>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden absolute top-0 left-0 right-0 h-16 z-30 flex items-center justify-between px-4 border-b border-white/5 bg-background/90 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-gradient-to-br from-violet-500 to-purple-700 rounded-lg">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-pink-400">
            MindShield
          </span>
        </div>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 text-muted-foreground hover:text-white transition-colors"
        >
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden absolute top-16 left-0 right-0 z-20 border-b border-white/10 bg-background/95 backdrop-blur-xl shadow-2xl flex flex-col p-4 gap-2"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
                  activeHref === item.href
                    ? `bg-gradient-to-r ${item.gradient} text-white font-medium`
                    : "text-muted-foreground hover:bg-white/5"
                )}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 relative overflow-hidden pt-16 md:pt-0">
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-pink-600/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        </div>
        <div className="relative z-10 h-full overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
