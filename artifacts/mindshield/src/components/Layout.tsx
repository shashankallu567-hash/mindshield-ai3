import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { MessageSquareHeart, LayoutDashboard, Gamepad2, Shield, Menu, X } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/chat", label: "Mind Chat", icon: MessageSquareHeart },
  { href: "/dashboard", label: "Analytics", icon: LayoutDashboard },
  { href: "/games", label: "Stress Relief", icon: Gamepad2 },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col glass-panel border-r border-y-0 border-l-0 z-20 relative">
        <div className="p-6 flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-primary to-secondary rounded-xl shadow-lg shadow-primary/20">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <span className="font-display font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
            MindShield
          </span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.href;
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden",
                  isActive 
                    ? "text-white font-medium" 
                    : "text-muted-foreground hover:text-white hover:bg-white/5"
                )}
              >
                {isActive && (
                  <motion.div 
                    layoutId="activeTab" 
                    className="absolute inset-0 bg-gradient-to-r from-primary/20 to-secondary/20 border border-white/10 rounded-xl"
                    initial={false}
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <item.icon className={cn("w-5 h-5 relative z-10", isActive ? "text-primary" : "")} />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        
        <div className="p-6">
          <div className="p-4 rounded-xl bg-white/5 border border-white/5">
            <p className="text-xs text-muted-foreground mb-2">Daily Quote</p>
            <p className="text-sm italic font-medium">"Peace comes from within. Do not seek it without."</p>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden absolute top-0 left-0 right-0 h-16 glass-panel z-30 flex items-center justify-between px-4 border-b-0 border-x-0">
        <div className="flex items-center gap-2">
          <Shield className="w-6 h-6 text-primary" />
          <span className="font-display font-bold text-lg">MindShield</span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 text-muted-foreground hover:text-white"
        >
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden absolute top-16 left-0 right-0 glass-panel z-20 border-b border-white/10 flex flex-col p-4 shadow-2xl"
          >
            {NAV_ITEMS.map((item) => (
              <Link 
                key={item.href} 
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-4 rounded-xl",
                  location === item.href ? "bg-primary/20 text-white" : "text-muted-foreground"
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
        <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
          <img 
            src={`${import.meta.env.BASE_URL}images/mindshield-hero.png`} 
            alt="Hero Background" 
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative z-10 h-full overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
