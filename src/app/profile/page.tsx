"use client";

import { useState, useEffect, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Sparkles, Heart, Clock, ArrowRight, LogOut, CheckCircle2, CreditCard } from "lucide-react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

// MOCK PAYSTACK INTEGRATION
function MockPaystackModal({ amount, plan, onClose, onSuccess }: { amount: number, plan: string, onClose: () => void, onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);

  const handlePay = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onSuccess();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white text-black p-8 rounded-3xl max-w-sm w-full relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-black">✕</button>
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-blue-500 rounded-full mx-auto flex items-center justify-center mb-4">
            <CreditCard className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-xl font-bold">Checkout with Paystack</h2>
          <p className="text-sm text-gray-500 mt-1">TEST ENVIRONMENT</p>
        </div>
        
        <div className="bg-gray-50 p-4 rounded-xl mb-6 text-center">
          <p className="text-sm text-gray-500 uppercase tracking-widest">{plan} PLAN</p>
          <p className="text-3xl font-bold mt-1">₵{amount}</p>
        </div>

        <button 
          onClick={handlePay} 
          disabled={loading}
          className="w-full bg-[#09a58b] text-white py-4 rounded-xl font-medium tracking-wide hover:bg-[#088c76] transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {loading ? "Processing..." : "Pay Now"}
        </button>
      </motion.div>
    </div>
  );
}

function ProfileContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const setupSubscription = searchParams.get("setupSubscription");
  const planParam = searchParams.get("plan");

  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Auth form state
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [authError, setAuthError] = useState("");
  
  // Checkout state
  const [showCheckout, setShowCheckout] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchUserData(session.user.id);
      else setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchUserData(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // If user arrived from pricing to setup a sub, and they are logged in, show checkout
    if (setupSubscription === "true" && planParam && session && profile) {
      if (profile.subscription_status !== "yearly" && profile.subscription_status !== "monthly") {
        setShowCheckout(true);
      }
    }
  }, [setupSubscription, planParam, session, profile]);

  const fetchUserData = async (userId: string) => {
    setLoading(true);
    // Fetch profile
    let { data: prof, error: profErr } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (profErr && profErr.code === 'PGRST116') {
      // Profile doesn't exist yet, we should probably create an empty one or ask user to fill details
      prof = null; 
    } else {
      setProfile(prof);
    }

    // Fetch transactions
    const { data: txs } = await supabase.from('transactions').select('*').eq('profile_id', userId).order('created_at', { ascending: false });
    if (txs) setTransactions(txs);
    
    setLoading(false);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setLoading(true);

    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthError(error.message);
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) setAuthError(error.message);
      else if (data.user) {
        // Create profile
        await supabase.from('profiles').insert([
          { id: data.user.id, name, email, phone }
        ]);
        setAuthError("Registration successful! Check your email to verify your account if required, or you may be logged in automatically.");
      }
    }
    setLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setTransactions([]);
  };

  const processSubscription = async () => {
    if (!profile) return;
    
    const amount = planParam === "yearly" ? 400 : 50;
    const type = planParam === "yearly" ? "yearly_sub" : "monthly_sub";
    
    // 1. Record transaction
    await supabase.from('transactions').insert([{
      profile_id: profile.id,
      amount,
      type
    }]);

    // 2. Update profile subscription
    const endDate = new Date();
    if (planParam === "yearly") endDate.setFullYear(endDate.getFullYear() + 1);
    else endDate.setMonth(endDate.getMonth() + 1);

    await supabase.from('profiles').update({
      subscription_status: planParam === "yearly" ? "yearly" : "monthly",
      subscription_period_end: endDate.toISOString()
    }).eq('id', profile.id);

    setShowCheckout(false);
    fetchUserData(profile.id); // Refresh
    
    // Clean URL
    router.replace("/profile", undefined);
  };

  if (loading && !session && !isLogin) {
    return <div className="min-h-screen pt-32 text-center text-atelier-muted">Loading...</div>;
  }

  // --- UNAUTHENTICATED VIEW ---
  if (!session) {
    return (
      <div className="min-h-screen pt-32 px-4 md:px-8 pb-32 flex justify-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-serif text-atelier-fg mb-2">{isLogin ? "Welcome Back" : "Create Profile"}</h1>
            <p className="text-atelier-muted">{isLogin ? "Sign in to access your styles and history" : "Join the atelier to try on your new look"}</p>
          </div>

          <div className="glass-panel p-8 rounded-3xl border border-atelier-border bg-zinc-900 border-t-atelier-accent/30">
            <form onSubmit={handleAuth} className="space-y-4">
              {!isLogin && (
                <>
                  <div>
                    <label className="text-xs text-atelier-muted uppercase tracking-widest pl-1 mb-1 block">Full Name</label>
                    <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full bg-black/50 border border-atelier-border rounded-xl px-4 py-3 text-atelier-fg outline-none focus:border-atelier-accent transition-colors" />
                  </div>
                  <div>
                    <label className="text-xs text-atelier-muted uppercase tracking-widest pl-1 mb-1 block">Phone Number</label>
                    <input type="tel" required value={phone} onChange={e => setPhone(e.target.value)} className="w-full bg-black/50 border border-atelier-border rounded-xl px-4 py-3 text-atelier-fg outline-none focus:border-atelier-accent transition-colors" />
                  </div>
                </>
              )}
              
              <div>
                <label className="text-xs text-atelier-muted uppercase tracking-widest pl-1 mb-1 block">Email</label>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-black/50 border border-atelier-border rounded-xl px-4 py-3 text-atelier-fg outline-none focus:border-atelier-accent transition-colors" />
              </div>
              
              <div>
                <label className="text-xs text-atelier-muted uppercase tracking-widest pl-1 mb-1 block">Password</label>
                <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-black/50 border border-atelier-border rounded-xl px-4 py-3 text-atelier-fg outline-none focus:border-atelier-accent transition-colors" />
              </div>

              {authError && <div className="text-red-400 text-sm mt-2">{authError}</div>}

              <button disabled={loading} type="submit" className="w-full py-4 bg-atelier-fg text-atelier-bg rounded-full font-medium tracking-wide hover:scale-[1.02] transition-transform mt-6 disabled:opacity-50">
                {loading ? "Processing..." : (isLogin ? "Sign In" : "Set Up Profile")}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button type="button" onClick={() => setIsLogin(!isLogin)} className="text-sm text-atelier-muted hover:text-white transition-colors">
                {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // --- AUTHENTICATED VIEW ---
  return (
    <div className="min-h-screen pt-24 px-4 md:px-8 pb-32">
      {showCheckout && (
        <MockPaystackModal 
          amount={planParam === "yearly" ? 400 : 50} 
          plan={planParam || "subscription"} 
          onClose={() => {
            setShowCheckout(false);
            router.replace("/profile", undefined);
          }}
          onSuccess={processSubscription}
        />
      )}

      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-8">
        
        {/* Left Col: Profile Context */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="glass-panel rounded-3xl border border-atelier-border p-8 bg-zinc-900 sticky top-24">
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6 border border-atelier-border shadow-inner">
              <User className="w-8 h-8 text-atelier-muted" />
            </div>
            
            <h1 className="text-2xl font-serif text-atelier-fg mb-1">{profile?.name || session.user.email}</h1>
            <p className="text-atelier-muted text-sm mb-6">{profile?.email || session.user.email}</p>
            
            <div className="py-4 border-t border-b border-atelier-border/50 mb-6">
              <p className="text-xs uppercase tracking-widest text-atelier-muted mb-2">Plan Status</p>
              {profile?.subscription_status === 'inactive' || !profile?.subscription_status ? (
                <div>
                  <div className="text-atelier-fg font-medium">Free Tier</div>
                  <Link href="/pricing"><button className="mt-3 text-xs text-atelier-accent underline hover:text-white transition-colors">Upgrade Plan</button></Link>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-atelier-accent" />
                  <span className="text-atelier-accent capitalize font-medium">{profile.subscription_status} Plan</span>
                </div>
              )}
            </div>

            <button onClick={handleSignOut} className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 transition-colors w-full">
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </motion.div>

        {/* Right Col: History */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }} className="space-y-8">
          
          <div className="glass-panel p-8 rounded-3xl border border-atelier-border">
            <h2 className="text-xl font-serif text-atelier-fg mb-6 flex items-center gap-2">
              <Clock className="w-5 h-5 text-atelier-muted" />
              Payment History
            </h2>

            {transactions.length > 0 ? (
              <div className="space-y-4">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-4 bg-black/30 rounded-2xl border border-atelier-border/30">
                    <div>
                      <p className="font-medium text-atelier-fg capitalize">{tx.type.replace('_', ' ')}</p>
                      <p className="text-xs text-atelier-muted mt-1">{new Date(tx.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="text-lg font-serif">₵{tx.amount}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 bg-black/20 rounded-2xl border border-dashed border-atelier-border">
                <p className="text-atelier-muted mb-4">No payments yet</p>
                <Link href="/pricing">
                  <button className="px-6 py-2 border border-atelier-border text-xs uppercase tracking-widest rounded-full hover:bg-white/5 transition-colors">
                    View Plans
                  </button>
                </Link>
              </div>
            )}
          </div>

          {/* CTA */}
          <div className="text-center pt-4">
            <Link href="/try-on">
              <button className="px-8 py-4 bg-atelier-fg text-atelier-bg rounded-full font-medium tracking-wide hover:scale-105 transition-transform flex items-center gap-2 mx-auto">
                <Sparkles className="w-4 h-4" />
                Go to Try-on Studio
              </button>
            </Link>
          </div>

        </motion.div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-32 text-center text-atelier-muted">Loading Application...</div>}>
      <ProfileContent />
    </Suspense>
  );
}
