"use client";

import { motion, Variants } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

export default function Home() {
  const container: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.3,
      },
    },
  };

  const item: Variants = {
    hidden: { opacity: 0, y: 30, filter: "blur(4px)" },
    show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } },
  };

  return (
    <div className="relative min-h-screen bg-atelier-bg overflow-hidden flex flex-col items-center justify-center">
      {/* Abstract Background Orbs */}
      <motion.div
        animate={{
          scale: [1, 1.05, 1],
          opacity: [0.4, 0.6, 0.4]
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-atelier-accent/10 blur-[100px] pointer-events-none"
      />

      <motion.div
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.3, 0.5, 0.3]
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] rounded-full bg-white/5 blur-[120px] pointer-events-none"
      />

      <div className="container relative z-10 px-6 mx-auto flex flex-col items-center text-center mt-[-10vh]">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="max-w-4xl"
        >
          <motion.div variants={item} className="mb-6 flex justify-center">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-atelier-border bg-white/5 backdrop-blur-md text-xs uppercase tracking-widest text-atelier-muted">
              <Sparkles className="w-3 h-3 text-atelier-accent" />
              StyleCheck
            </span>
          </motion.div>

          <motion.h1
            variants={item}
            className="text-5xl md:text-7xl lg:text-8xl font-serif tracking-tight leading-[1.1] text-atelier-fg mb-6"
          >
            Try on your <br />
            <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-atelier-accent to-white">
              new look.
            </span>
          </motion.h1>

          <motion.p
            variants={item}
            className="text-lg md:text-xl text-atelier-muted max-w-2xl mx-auto mb-12 font-light leading-relaxed"
          >
            Try on hairstyles with state-of-the-art AI precision, before ever stepping into the salon.
          </motion.p>

          <motion.div variants={item} className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/try-on">
              <button className="group relative px-8 py-4 bg-atelier-fg text-atelier-bg rounded-full overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(255,255,255,0.1)]">
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-in-out" />
                <span className="relative flex items-center gap-2 font-medium tracking-wide">
                  Enter the Studio
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </button>
            </Link>

            <Link href="/discover">
              <button className="px-8 py-4 text-atelier-fg border border-atelier-border rounded-full hover:bg-white/5 transition-colors duration-300 tracking-wide">
                View Gallery
              </button>
            </Link>
          </motion.div>
        </motion.div>
      </div>

      {/* Decorative vertical lines for atelier aesthetic */}
      <div className="absolute inset-0 pointer-events-none flex justify-between px-12 md:px-24 opacity-20">
        <div className="w-[1px] h-full bg-gradient-to-b from-transparent via-atelier-border to-transparent" />
        <div className="w-[1px] h-full bg-gradient-to-b from-transparent via-atelier-border to-transparent hidden md:block" />
        <div className="w-[1px] h-full bg-gradient-to-b from-transparent via-atelier-border to-transparent hidden md:block" />
        <div className="w-[1px] h-full bg-gradient-to-b from-transparent via-atelier-border to-transparent" />
      </div>
    </div>
  );
}
