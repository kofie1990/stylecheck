"use client";

import { motion } from "framer-motion";
import { Check, Sparkles, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function PricingPage() {
  const router = useRouter();

  const handleSelectPlan = (plan: "single" | "monthly" | "yearly") => {
    // Navigate to profile with intent
    router.push(`/profile?setupSubscription=true&plan=${plan}`);
  };

  return (
    <div className="min-h-screen pt-24 px-4 md:px-8 pb-32 flex flex-col items-center bg-atelier-bg relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60vw] h-[60vw] rounded-full bg-atelier-accent/5 blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-16 relative z-10"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-atelier-border bg-white/5 backdrop-blur-md text-xs uppercase tracking-widest text-atelier-accent mb-6">
          <Sparkles className="w-3 h-3" />
          Pricing
        </div>
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif tracking-tight text-atelier-fg mb-4">
          Invest in your aesthetic.
        </h1>
        <p className="text-atelier-muted max-w-xl mx-auto text-lg font-light">
          Choose a plan that fits your vision. Transform your hairstyle instantly before committing at the salon.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl w-full relative z-10 mx-auto">
        {/* Tier 1: Single Look */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="glass-panel p-8 rounded-3xl flex flex-col relative bg-zinc-900 border border-atelier-border"
        >
          <h3 className="text-2xl font-serif text-atelier-fg mb-2">Single Look</h3>
          <div className="flex items-baseline gap-1 mb-6">
            <span className="text-4xl font-serif text-white">₵10</span>
            <span className="text-atelier-muted">/look</span>
          </div>
          <p className="text-atelier-muted text-sm mb-8 flex-grow">
            Perfect for trying a quick transformation. Pay as you go per generation.
          </p>
          <ul className="space-y-4 mb-8">
            {["High quality generation", "1 AI Hairstyle swap", "Download access"].map((feature, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-atelier-muted">
                <Check className="w-4 h-4 text-atelier-accent mt-0.5" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
          <Link href="/try-on">
            <button className="w-full py-4 rounded-full border border-atelier-border text-atelier-fg hover:bg-white/5 transition-colors tracking-wide">
              Try Once
            </button>
          </Link>
        </motion.div>

        {/* Tier 2: Yearly (Best Offer) */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1.05 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="glass-panel p-8 rounded-3xl flex flex-col relative bg-zinc-900 border border-atelier-accent shadow-[0_0_40px_rgba(194,166,117,0.15)] z-20 md:scale-105"
        >
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-atelier-accent text-zinc-950 px-4 py-1 rounded-full text-xs font-bold tracking-widest uppercase shadow-lg">
            Best Offer
          </div>
          <h3 className="text-2xl font-serif text-atelier-fg mb-2 mt-4">Atelier Premium</h3>
          <div className="flex items-baseline gap-1 mb-6">
            <span className="text-5xl font-serif text-white">₵400</span>
            <span className="text-atelier-muted">/year</span>
          </div>
          <p className="text-atelier-muted text-sm mb-8 flex-grow">
            Unlimited exploration. Perfect for professionals, enthusiasts, and frequent salon visitors.
          </p>
          <ul className="space-y-4 mb-8">
            {["Everything in Monthly", "Unlimited AI look generations", "Priority generation speed", "Save your favorite looks"].map((feature, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-atelier-muted">
                <Check className="w-4 h-4 text-atelier-accent mt-0.5" />
                <span className="text-atelier-fg">{feature}</span>
              </li>
            ))}
          </ul>
          <button 
            onClick={() => handleSelectPlan("yearly")}
            className="w-full py-4 rounded-full bg-atelier-accent text-zinc-950 hover:bg-[#d4ba8a] transition-colors tracking-wide font-medium shadow-lg hover:scale-105"
          >
            Start Yearly Plan
          </button>
        </motion.div>

        {/* Tier 3: Monthly */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="glass-panel p-8 rounded-3xl flex flex-col relative bg-zinc-900 border border-atelier-border"
        >
          <h3 className="text-2xl font-serif text-atelier-fg mb-2">Signature Monthly</h3>
          <div className="flex items-baseline gap-1 mb-6">
            <span className="text-4xl font-serif text-white">₵50</span>
            <span className="text-atelier-muted">/month</span>
          </div>
          <p className="text-atelier-muted text-sm mb-8 flex-grow">
            Continuous styling freedom for changing seasons.
          </p>
          <ul className="space-y-4 mb-8">
            {["Unlimited AI look generations", "Standard generation speed", "Save your favorite looks"].map((feature, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-atelier-muted">
                <Check className="w-4 h-4 text-atelier-accent mt-0.5" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
          <button 
            onClick={() => handleSelectPlan("monthly")}
            className="w-full py-4 rounded-full border border-atelier-border text-atelier-fg hover:bg-white/5 transition-colors tracking-wide"
          >
            Start Monthly Plan
          </button>
        </motion.div>
      </div>
    </div>
  );
}
