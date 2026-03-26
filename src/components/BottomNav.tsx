"use client";

import { motion } from "framer-motion";
import { Home, Sparkles, User, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { icon: Home, label: "Studio", href: "/" },
  { icon: Search, label: "Discover", href: "/discover" },
  { icon: Sparkles, label: "Try-On", href: "/try-on" },
  { icon: User, label: "Profile", href: "/profile" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-6 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
      <motion.nav 
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="glass-panel pointer-events-auto flex items-center gap-1 sm:gap-2 px-3 py-2 rounded-full shadow-2xl"
      >
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={`relative flex flex-col items-center justify-center w-14 h-14 rounded-full transition-colors duration-300 ${isActive ? "text-atelier-fg" : "text-atelier-muted hover:text-atelier-fg hover:bg-white/5"}`}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute inset-0 bg-white/10 rounded-full"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <item.icon className="w-5 h-5 z-10" strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] uppercase tracking-widest mt-1 z-10 font-medium opacity-80">
                {item.label}
              </span>
            </Link>
          );
        })}
      </motion.nav>
    </div>
  );
}
