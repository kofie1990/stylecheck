"use client";

import { motion, Variants } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Sparkles } from "lucide-react";

const allStyles = [
  { name: "Knotless Box Braids", category: "Braids", image: "/gallery/knotless_box_braids.jpg", gender: "Female" },
  { name: "Voluminous Afro", category: "Natural", image: "/gallery/voluminous_afro.jpg", gender: "Female" },
  { name: "Sleek Cornrows", category: "Braids", image: "/gallery/sleek_cornrowsjpg.jpg", gender: "Female" },
  { name: "Short TWA", category: "Natural", image: "/gallery/Short_TWA.jpg", gender: "Female" },
  { name: "Faux Locs", category: "Locs", image: "/gallery/Faux_Locs.jpg", gender: "Female" },
  { name: "Burst Fade & Full Beard", category: "Fade & Beard", image: "/gallery/burst_fade_&_full_beard.jpg", gender: "Male" },
  { name: "Short Locs & Goatee", category: "Locs & Beard", image: "/gallery/short_locs_&_goatee.jpg", gender: "Male" },
  { name: "360 Waves & Line-up", category: "Short Hair", image: "/gallery/360_wave.jpg", gender: "Male" },
  { name: "Mini Twists & Stubble", category: "Twists & Beard", image: "/gallery/mini_twist.jpg", gender: "Male" },
  { name: "Thick Full Beard Only", category: "Beard Only", image: "/gallery/thick_full_beard.jpg", gender: "Male" },
  { name: "Buzz Cut & Faded Beard", category: "Short & Beard", image: "/gallery/buzz_cut_faded_beard.jpg", gender: "Male" },
];

const container: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.2 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

export default function DiscoverPage() {
  return (
    <div className="min-h-screen pt-12 px-4 md:px-8 pb-32">
      <div className="max-w-6xl mx-auto">
        <div className="mb-12 text-center">
          <h1 className="text-4xl md:text-5xl font-serif tracking-tight text-atelier-fg mb-4">
            The Gallery
          </h1>
          <p className="text-atelier-muted text-lg max-w-xl mx-auto">
            Browse our curated collection of premium styles. Find the perfect look, then step into The Studio to try it on.
          </p>
        </div>

        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6"
        >
          {allStyles.map((style, i) => (
            <motion.div
              key={i}
              variants={item}
              className="group relative break-inside-avoid overflow-hidden rounded-3xl border border-atelier-border bg-zinc-900 cursor-pointer hover:border-atelier-accent/50 transition-all duration-500"
            >
              <div className="relative aspect-[3/4] overflow-hidden">
                <Image
                  src={style.image}
                  alt={style.name}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />
              </div>

              <div className="absolute bottom-0 inset-x-0 p-6 z-10">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] uppercase tracking-widest text-atelier-accent font-semibold">{style.category}</span>
                  <span className="text-[10px] uppercase tracking-widest text-atelier-muted">· {style.gender}</span>
                </div>
                <h3 className="text-xl font-serif text-white leading-tight mb-3">{style.name}</h3>
                <Link href="/try-on">
                  <span className="inline-flex items-center gap-1.5 text-xs text-atelier-accent font-medium tracking-wider uppercase opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                    <Sparkles className="w-3 h-3" />
                    Try it on
                  </span>
                </Link>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
