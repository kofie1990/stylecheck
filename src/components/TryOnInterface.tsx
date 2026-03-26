"use client";

import { useState, useRef, useCallback } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Camera, Sparkles, ArrowRight, RotateCcw, User, X, AlertCircle, Download, CreditCard } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import Link from "next/link";

type Gender = "female" | "male" | null;
type HairstyleSource = "preset" | "custom" | null;

// Maps our preset names → fal.ai target_hairstyle enum values
type FalHairstyle = "short_hair" | "medium_long_hair" | "long_hair" | "curly_hair" | "wavy_hair" | "high_ponytail" | "bun" | "bob_cut" | "pixie_cut" | "braids" | "straight_hair" | "afro" | "dreadlocks" | "buzz_cut" | "mohawk" | "bangs" | "side_part" | "middle_part";

interface Hairstyle {
    id: string;
    name: string;
    category: string;
    gradient: string;
    gender: "female" | "male";
    image?: string;
    falStyle: FalHairstyle;
    falColor?: string;
}

const presetHairstyles: Hairstyle[] = [
    // Female Black Hairstyles
    { id: "f1", name: "Knotless Box Braids", category: "Braids", gradient: "from-black via-black/50 to-transparent", gender: "female", image: "/gallery/knotless_box_braids.jpg", falStyle: "braids", falColor: "black" },
    { id: "f2", name: "Voluminous Afro", category: "Natural", gradient: "from-black via-black/50 to-transparent", gender: "female", image: "/gallery/voluminous_afro.jpg", falStyle: "afro", falColor: "black" },
    { id: "f3", name: "Sleek Cornrows", category: "Braids", gradient: "from-black via-black/50 to-transparent", gender: "female", image: "/gallery/sleek_cornrowsjpg.jpg", falStyle: "braids", falColor: "black" },
    { id: "f4", name: "Short TWA", category: "Natural", gradient: "from-black via-black/50 to-transparent", gender: "female", image: "/gallery/Short_TWA.jpg", falStyle: "short_hair", falColor: "black" },
    { id: "f5", name: "Faux Locs", category: "Locs", gradient: "from-black via-black/50 to-transparent", gender: "female", image: "/gallery/Faux_Locs.jpg", falStyle: "dreadlocks", falColor: "black" },

    // Male Black Hairstyles & Beards
    { id: "m1", name: "Burst Fade & Full Beard", category: "Fade & Beard", gradient: "from-black via-zinc-900/80 to-transparent", gender: "male", image: "/gallery/burst_fade_&_full_beard.jpg", falStyle: "buzz_cut", falColor: "black" },
    { id: "m2", name: "Short Locs & Goatee", category: "Locs & Beard", gradient: "from-[#4a3b22] via-[#8a724d]/80 to-transparent", gender: "male", image: "/gallery/short_locs_&_goatee.jpg", falStyle: "dreadlocks", falColor: "black" },
    { id: "m3", name: "360 Waves & Line-up", category: "Short Hair", gradient: "from-black via-zinc-900/80 to-transparent", gender: "male", image: "/gallery/360_wave.jpg", falStyle: "short_hair", falColor: "black" },
    { id: "m4", name: "Mini Twists & Stubble", category: "Twists & Beard", gradient: "from-[#2a2214] via-[#634e2e]/80 to-transparent", gender: "male", image: "/gallery/mini_twist.jpg", falStyle: "curly_hair", falColor: "black" },
    { id: "m5", name: "Thick Full Beard Only", category: "Beard Only", gradient: "from-black via-zinc-900/80 to-transparent", gender: "male", image: "/gallery/thick_full_beard.jpg", falStyle: "short_hair", falColor: "black" },
    { id: "m6", name: "Buzz Cut & Faded Beard", category: "Short & Beard", gradient: "from-black via-zinc-900/80 to-transparent", gender: "male", image: "/gallery/buzz_cut_faded_beard.jpg", falStyle: "buzz_cut", falColor: "black" },
];

export function TryOnInterface() {
    const [step, setStep] = useState<"gender" | "style-source" | "portrait" | "generating" | "result">("gender");

    const [gender, setGender] = useState<Gender>(null);
    const [styleSource, setStyleSource] = useState<HairstyleSource>(null);
    const [selectedStyle, setSelectedStyle] = useState<Hairstyle | null>(null);
    const [customStyleImage, setCustomStyleImage] = useState<string | null>(null);
    const [portraitImage, setPortraitImage] = useState<string | null>(null);
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [checkingPayment, setCheckingPayment] = useState(false);

    const customFileRef = useRef<HTMLInputElement>(null);
    const portraitFileRef = useRef<HTMLInputElement>(null);

    const filteredStyles = presetHairstyles.filter(s => s.gender === gender);

    const handleGenderSelect = (selected: Gender) => {
        setGender(selected);
        setStep("style-source");
    };

    const handleStyleSelection = async () => {
        if (styleSource === "preset" && !selectedStyle) return;
        if (styleSource === "custom" && !customStyleImage) return;

        setCheckingPayment(true);

        // Check local credit
        const anonCredits = parseInt(localStorage.getItem('anon_credits') || "0");
        if (anonCredits > 0) {
            setCheckingPayment(false);
            setStep("portrait");
            return;
        }

        // Check supabase sub
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            const { data: prof } = await supabase.from('profiles').select('subscription_status').eq('id', session.user.id).single();
            if (prof && (prof.subscription_status === 'monthly' || prof.subscription_status === 'yearly')) {
                setCheckingPayment(false);
                setStep("portrait");
                return;
            }
        }

        setCheckingPayment(false);
        setShowPaymentModal(true);
    };

    const handlePaymentSuccess = async () => {
        setShowPaymentModal(false);

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            await supabase.from('transactions').insert([{
                profile_id: session.user.id,
                amount: 10,
                type: 'single_look'
            }]);
        } else {
            localStorage.setItem('anon_credits', "1");
        }

        setStep("portrait");
    };

    const handleFileToDataUrl = (file: File): Promise<string> => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
        });
    };

    const handleCustomStyleFile = async (file: File) => {
        if (!file.type.startsWith("image/")) return;
        const dataUrl = await handleFileToDataUrl(file);
        setCustomStyleImage(dataUrl);
    };

    const handlePortraitFile = async (file: File) => {
        if (!file.type.startsWith("image/")) return;
        const dataUrl = await handleFileToDataUrl(file);
        setPortraitImage(dataUrl);
        setStep("generating");
        setError(null);
        setGeneratedImage(null);

        try {
            // Retry logic for 503 (model warming up)
            let lastError = "";
            for (let attempt = 0; attempt < 3; attempt++) {
                const response = await fetch("/api/generate", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        image_url: dataUrl,
                        target_hairstyle: selectedStyle?.falStyle || "long_hair",
                        hair_color: selectedStyle?.falColor || "natural",
                    }),
                });

                const data = await response.json();

                if (response.status === 503) {
                    lastError = data.error || "Model is warming up...";
                    // Wait 15s before retrying
                    await new Promise(r => setTimeout(r, 15000));
                    continue;
                }

                if (!response.ok) {
                    throw new Error(data.error || "Generation failed");
                }

                setGeneratedImage(data.image_url);

                // Deduct credit
                const { data: { session } } = await supabase.auth.getSession();
                let hasSub = false;
                if (session) {
                    const { data: prof } = await supabase.from('profiles').select('subscription_status').eq('id', session.user.id).single();
                    if (prof && (prof.subscription_status === 'monthly' || prof.subscription_status === 'yearly')) hasSub = true;
                }
                if (!hasSub) {
                    localStorage.setItem('anon_credits', "0");
                }

                setStep("result");
                return;
            }
            throw new Error(lastError || "Model took too long to load. Please try again.");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
            setError(message);
            setStep("result");
        }
    };

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const reset = () => {
        setStep("gender");
        setGender(null);
        setStyleSource(null);
        setSelectedStyle(null);
        setCustomStyleImage(null);
        setPortraitImage(null);
        setGeneratedImage(null);
        setError(null);
    };

    return (
        <div className="w-full relative">
            <AnimatePresence>
                {showPaymentModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white text-black p-8 rounded-3xl max-w-sm w-full relative">
                            <button onClick={() => setShowPaymentModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black"><X className="w-5 h-5" /></button>
                            <div className="text-center mb-6">
                                <div className="w-12 h-12 bg-[#09a58b] rounded-full mx-auto flex items-center justify-center mb-4">
                                    <CreditCard className="w-6 h-6 text-white" />
                                </div>
                                <h2 className="text-xl font-bold">Paystack Checkout</h2>
                                <p className="text-sm text-gray-500 mt-1">Single Look Test Generation</p>
                            </div>
                            <div className="bg-gray-50 p-4 rounded-xl mb-6 text-center">
                                <p className="text-3xl font-bold mt-1">₵10</p>
                            </div>
                            <button
                                onClick={() => {
                                    setCheckingPayment(true);
                                    setTimeout(() => {
                                        setCheckingPayment(false);
                                        handlePaymentSuccess();
                                    }, 1500);
                                }}
                                disabled={checkingPayment}
                                className="w-full bg-[#09a58b] text-white py-4 rounded-xl font-medium tracking-wide hover:bg-[#088c76] transition-colors disabled:opacity-70 disabled:cursor-not-allowed mb-3"
                            >
                                {checkingPayment ? "Processing..." : "Pay 10 GHS Now"}
                            </button>
                            <div className="text-center text-sm">
                                <span className="text-gray-500">Want unlimited looks?</span> <Link href="/pricing" className="text-[#09a58b] font-medium hover:underline">Subscribe</Link>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence mode="wait">

                {/* STEP 1: GENDER SELECTION */}
                {step === "gender" && (
                    <motion.div
                        key="gender"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.5 }}
                        className="w-full flex flex-col items-center"
                    >
                        <h3 className="text-3xl font-serif text-atelier-fg mb-4">Who are we styling today?</h3>
                        <p className="text-atelier-muted mb-12 text-center max-w-md">
                            Select your preference so we can curate the perfect hairstyles for you.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-2xl">
                            <button
                                onClick={() => handleGenderSelect("female")}
                                className="group relative overflow-hidden glass-panel rounded-3xl p-10 flex flex-col items-center justify-center hover:border-atelier-accent transition-all duration-500"
                            >
                                <div className="absolute inset-0 bg-gradient-to-br from-[#c2a675]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                <User className="w-12 h-12 text-atelier-muted group-hover:text-atelier-accent mb-4 transition-colors" />
                                <span className="text-xl font-medium tracking-wide">Female</span>
                            </button>

                            <button
                                onClick={() => handleGenderSelect("male")}
                                className="group relative overflow-hidden glass-panel rounded-3xl p-10 flex flex-col items-center justify-center hover:border-atelier-accent transition-all duration-500"
                            >
                                <div className="absolute inset-0 bg-gradient-to-br from-[#c2a675]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                <User className="w-12 h-12 text-atelier-muted group-hover:text-atelier-accent mb-4 transition-colors" />
                                <span className="text-xl font-medium tracking-wide">Male</span>
                            </button>
                        </div>
                    </motion.div>
                )}

                {/* STEP 2: HAIRSTYLE SOURCE & SELECTION */}
                {step === "style-source" && (
                    <motion.div
                        key="style-source"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.5 }}
                        className="w-full flex flex-col items-center"
                    >
                        <button onClick={() => { setStep("gender"); setStyleSource(null); setSelectedStyle(null); setCustomStyleImage(null); }} className="absolute left-0 top-0 text-sm text-atelier-muted hover:text-atelier-fg transition-colors flex items-center gap-2">
                            <RotateCcw className="w-3 h-3" /> Back
                        </button>

                        <h3 className="text-3xl font-serif text-atelier-fg mb-4 mt-8 md:mt-0">Choose your desired look</h3>
                        <p className="text-atelier-muted mb-8 text-center max-w-md">
                            Select from our curated gallery of premium styles, or upload a reference photo.
                        </p>

                        {/* Toggle Source */}
                        <div className="flex bg-white/5 rounded-full p-1 mb-8 shadow-inner border border-atelier-border/50">
                            <button
                                onClick={() => setStyleSource("preset")}
                                className={`px-8 py-3 rounded-full text-sm font-medium tracking-wide transition-all ${styleSource === "preset" ? "bg-atelier-fg text-atelier-bg shadow-md" : "text-atelier-muted hover:text-white"}`}
                            >
                                Curated Gallery
                            </button>
                            <button
                                onClick={() => setStyleSource("custom")}
                                className={`px-8 py-3 rounded-full text-sm font-medium tracking-wide transition-all ${styleSource === "custom" ? "bg-atelier-fg text-atelier-bg shadow-md" : "text-atelier-muted hover:text-white"}`}
                            >
                                Upload Reference
                            </button>
                        </div>

                        {/* PRESET GALLERY */}
                        {styleSource === "preset" && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-5xl">
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mb-8">
                                    {filteredStyles.map((style) => (
                                        <div
                                            key={style.id}
                                            onClick={() => setSelectedStyle(style)}
                                            className={`cursor-pointer group relative overflow-hidden rounded-3xl transition-all duration-300 aspect-[4/5] sm:aspect-[3/4] flex flex-col justify-end p-6 ${selectedStyle?.id === style.id
                                                ? "border-atelier-accent border ring-2 ring-atelier-accent/50 scale-[1.02] shadow-[0_0_30px_rgba(194,166,117,0.2)]"
                                                : "border-atelier-border border hover:border-atelier-accent/50 hover:scale-[1.02] bg-zinc-900"
                                                }`}
                                        >
                                            {style.image && (
                                                <Image
                                                    src={style.image}
                                                    alt={style.name}
                                                    fill
                                                    className="object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-700"
                                                />
                                            )}
                                            <div className={`absolute inset-0 ${style.image ? 'opacity-90' : 'opacity-30'} bg-gradient-to-t ${style.gradient} transition-opacity group-hover:opacity-100`} />
                                            <div className="relative z-10 w-full translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
                                                <span className="text-[10px] sm:text-xs uppercase tracking-widest text-atelier-accent mb-2 block font-semibold drop-shadow-md">{style.category}</span>
                                                <span className="text-xl sm:text-2xl font-serif text-white leading-tight drop-shadow-xl">{style.name}</span>
                                            </div>
                                            {selectedStyle?.id === style.id && (
                                                <div className="absolute top-4 right-4 text-atelier-accent bg-black/40 rounded-full p-1 backdrop-blur-sm z-20">
                                                    <CheckCircleIcon />
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        )}

                        {/* CUSTOM UPLOAD */}
                        {styleSource === "custom" && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-2xl mb-8">
                                <input
                                    ref={customFileRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleCustomStyleFile(file);
                                    }}
                                />
                                <div
                                    className={`glass-panel rounded-3xl p-12 flex flex-col items-center justify-center text-center border-dashed border-2 transition-colors duration-300 cursor-pointer ${isDragging ? 'border-atelier-accent bg-atelier-accent/5' : customStyleImage ? 'border-atelier-accent bg-white/5' : 'border-atelier-border hover:border-atelier-accent/50'}`}
                                    onClick={() => customFileRef.current?.click()}
                                    onDragOver={handleDragOver}
                                    onDragLeave={handleDragLeave}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        setIsDragging(false);
                                        const file = e.dataTransfer.files?.[0];
                                        if (file) handleCustomStyleFile(file);
                                    }}
                                >
                                    {customStyleImage ? (
                                        <div className="relative w-full max-w-xs aspect-[3/4] rounded-2xl overflow-hidden mb-4">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={customStyleImage} alt="Custom reference" className="w-full h-full object-cover" />
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setCustomStyleImage(null); }}
                                                className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm rounded-full p-1.5 hover:bg-black/80 transition-colors"
                                            >
                                                <X className="w-4 h-4 text-white" />
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4 text-atelier-accent">
                                                <Upload className="w-6 h-6" />
                                            </div>
                                            <h4 className="text-xl font-serif text-atelier-fg mb-2">Upload a reference photo</h4>
                                            <p className="text-atelier-muted text-sm max-w-xs">
                                                Drop an image of the hairstyle you want to try on, or click to browse.
                                            </p>
                                        </>
                                    )}
                                </div>
                            </motion.div>
                        )}

                        <button
                            onClick={handleStyleSelection}
                            disabled={checkingPayment || !styleSource || (styleSource === "preset" && !selectedStyle) || (styleSource === "custom" && !customStyleImage)}
                            className={`flex items-center gap-2 px-8 py-4 rounded-full font-medium tracking-wide transition-all duration-300 ${(styleSource === "preset" && selectedStyle) || (styleSource === "custom" && customStyleImage)
                                ? "bg-atelier-accent text-black shadow-[0_0_20px_rgba(194,166,117,0.3)] hover:scale-105"
                                : "bg-white/10 text-atelier-muted/50 cursor-not-allowed"
                                }`}
                        >
                            {checkingPayment ? "Checking Authorization..." : "Continue to Portrait"}
                            {!checkingPayment && <ArrowRight className="w-4 h-4 ml-2" />}
                        </button>
                    </motion.div>
                )}

                {/* STEP 3: UPLOAD PORTRAIT */}
                {step === "portrait" && (
                    <motion.div
                        key="portrait"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.5 }}
                        className="w-full max-w-3xl mx-auto"
                    >
                        <button onClick={() => setStep("style-source")} className="absolute left-0 top-0 text-sm text-atelier-muted hover:text-atelier-fg transition-colors flex items-center gap-2">
                            <RotateCcw className="w-3 h-3" /> Back to styles
                        </button>

                        <input
                            ref={portraitFileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handlePortraitFile(file);
                            }}
                        />

                        <div className="text-center mt-12 md:mt-0 mb-8">
                            <h3 className="text-3xl font-serif text-atelier-fg mb-3">Your Canvas</h3>
                            <p className="text-atelier-muted max-w-md mx-auto">
                                Upload a clear, forward-facing photo. Tie your current hair back if possible for the cleanest results.
                            </p>
                        </div>

                        <div
                            className={`glass-panel rounded-3xl p-8 md:p-16 flex flex-col items-center justify-center text-center border-dashed border-2 transition-colors duration-500 cursor-pointer w-full min-h-[400px] ${isDragging ? 'border-atelier-accent bg-atelier-accent/5' : 'border-atelier-border hover:border-atelier-accent/50'}`}
                            onClick={() => portraitFileRef.current?.click()}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={(e) => {
                                e.preventDefault();
                                setIsDragging(false);
                                const file = e.dataTransfer.files?.[0];
                                if (file) handlePortraitFile(file);
                            }}
                        >
                            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
                                <Upload className="w-8 h-8 text-atelier-muted" />
                            </div>
                            <h4 className="text-2xl font-serif text-atelier-fg mb-2">Upload your portrait</h4>
                            <p className="text-atelier-muted mb-8 max-w-sm">
                                Drag and drop a photo here, or click to browse.
                            </p>

                            <button className="flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-full text-atelier-fg transition-all">
                                <Camera className="w-4 h-4" />
                                <span>Choose File</span>
                            </button>
                        </div>
                    </motion.div>
                )}

                {/* STEP 4: GENERATING (real AI call in progress) */}
                {step === "generating" && (
                    <motion.div
                        key="generating"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="w-full min-h-[500px] flex flex-col items-center justify-center"
                    >
                        <div className="relative w-32 h-32 mb-8">
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 rounded-full border-[1px] border-dashed border-atelier-muted/30"
                            />
                            <motion.div
                                animate={{ rotate: -360 }}
                                transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-2 rounded-full border-[1px] border-atelier-accent/50"
                            />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <motion.div
                                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                                >
                                    <Sparkles className="w-8 h-8 text-atelier-accent" />
                                </motion.div>
                            </div>
                        </div>

                        <h3 className="text-2xl font-serif text-atelier-fg mb-2">AI is crafting your new look</h3>
                        <p className="text-atelier-muted text-center max-w-sm">
                            {styleSource === "preset" ? `Applying ${selectedStyle?.name}` : "Adapting your custom reference style"}... This usually takes 15–30 seconds.
                        </p>

                        <div className="w-64 h-1 bg-white/10 rounded-full mt-8 overflow-hidden">
                            <motion.div
                                initial={{ width: "0%" }}
                                animate={{ width: "90%" }}
                                transition={{ duration: 25, ease: "easeOut" }}
                                className="h-full bg-atelier-accent"
                            />
                        </div>
                    </motion.div>
                )}

                {/* STEP 5: RESULT */}
                {step === "result" && (
                    <motion.div
                        key="result"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="w-full flex flex-col items-center"
                    >
                        {error ? (
                            /* ERROR STATE */
                            <div className="w-full max-w-xl glass-panel rounded-3xl p-12 text-center mb-8">
                                <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                                <h3 className="text-xl font-serif text-atelier-fg mb-2">Generation Failed</h3>
                                <p className="text-atelier-muted text-sm mb-6">{error}</p>
                                <button onClick={() => { setError(null); setStep("portrait"); }} className="px-6 py-3 bg-atelier-fg text-atelier-bg rounded-full font-medium hover:scale-105 transition-transform">
                                    Try Again
                                </button>
                            </div>
                        ) : (
                            /* SUCCESS STATE — Before/After */
                            <>
                                <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                    {/* Before – portrait */}
                                    <div className="relative aspect-[3/4] rounded-3xl overflow-hidden border border-atelier-border shadow-xl bg-zinc-900">
                                        {portraitImage && (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={portraitImage} alt="Your portrait" className="w-full h-full object-cover" />
                                        )}
                                        <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/70 to-transparent">
                                            <span className="text-xs uppercase tracking-widest text-atelier-muted">Before</span>
                                        </div>
                                    </div>

                                    {/* After – AI result */}
                                    <div className="relative aspect-[3/4] rounded-3xl overflow-hidden border border-atelier-accent/50 shadow-[0_0_40px_rgba(194,166,117,0.15)] bg-zinc-900">
                                        {generatedImage && (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={generatedImage} alt="AI generated result" className="w-full h-full object-cover" />
                                        )}
                                        <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/70 to-transparent flex items-center justify-between">
                                            <span className="text-xs uppercase tracking-widest text-atelier-accent">After · AI Generated</span>
                                            {generatedImage && (
                                                <a href={generatedImage} download="aura-hairstyle.png" target="_blank" rel="noopener noreferrer" className="text-atelier-muted hover:text-white transition-colors">
                                                    <Download className="w-4 h-4" />
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap justify-center gap-4">
                                    <button onClick={reset} className="px-6 py-3 border border-atelier-border text-atelier-fg rounded-full hover:bg-white/5 transition-colors">
                                        Start Over
                                    </button>
                                    <button onClick={() => { setPortraitImage(null); setGeneratedImage(null); setStep("portrait"); }} className="px-6 py-3 border border-atelier-border text-atelier-fg rounded-full hover:bg-white/5 transition-colors">
                                        Try Different Portrait
                                    </button>
                                    <button onClick={() => { setSelectedStyle(null); setGeneratedImage(null); setStep("style-source"); }} className="px-6 py-3 border border-atelier-border text-atelier-fg rounded-full hover:bg-white/5 transition-colors">
                                        Try Different Style
                                    </button>
                                </div>
                            </>
                        )}
                    </motion.div>
                )}

            </AnimatePresence>
        </div>
    );
}

function CheckCircleIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
    );
}
