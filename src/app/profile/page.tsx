"use client";

import { useState, useEffect, Suspense } from "react";
import { motion } from "framer-motion";
import { User, Sparkles, Clock, LogOut, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { openPaystack } from "@/hooks/usePaystack";

function PortraitImage({ storagePath, label }: { storagePath: string; label: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    supabase.storage.from('hairstyle-sessions')
      .createSignedUrl(storagePath, 3600)
      .then(({ data }) => { if (data?.signedUrl) setUrl(data.signedUrl); });
  }, [storagePath]);

  if (!url) return (
    <div className="aspect-square rounded-xl bg-zinc-800 border border-atelier-border/20 flex items-center justify-center">
      <span className="text-xs text-atelier-muted">Loading...</span>
    </div>
  );

  return (
    <div className="relative aspect-square rounded-xl overflow-hidden bg-zinc-800 border border-atelier-border/30">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={label} className="w-full h-full object-cover" />
      <div className="absolute bottom-0 inset-x-0 p-1.5 bg-black/60 text-center">
        <span className="text-[10px] uppercase tracking-widest text-atelier-muted">{label}</span>
      </div>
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
    let { data: prof } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    
    if (!prof) {
      // Profile doesn't exist â€“ create one from auth session data
      const { data: { user } } = await supabase.auth.getUser();
      const { data: newProf } = await supabase.from('profiles')
        .insert([{ id: userId, email: user?.email, name: user?.email?.split('@')[0] }])
        .select()
        .single();
      prof = newProf;
    }
    
    setProfile(prof);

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

  const processSubscription = async (paystackRef: string) => {
    if (!session) return;
    
    const amount = planParam === "yearly" ? 400 : 50;
    const type = planParam === "yearly" ? "yearly_sub" : "monthly_sub";
    
    // 1. Record transaction
    await supabase.from('transactions').insert([{
      profile_id: session.user.id,
      amount,
      type,
      paystack_ref: paystackRef
    }]);

    // 2. Update profile subscription
    const endDate = new Date();
    if (planParam === "yearly") endDate.setFullYear(endDate.getFullYear() + 1);
    else endDate.setMonth(endDate.getMonth() + 1);

    await supabase.from('profiles').update({
      subscription_status: planParam === "yearly" ? "yearly" : "monthly",
      subscription_period_end: endDate.toISOString()
    }).eq('id', session.user.id);

    setShowCheckout(false);
    fetchUserData(session.user.id);
    router.replace("/profile", undefined);
  };

  const handleSubscriptionClick = async () => {
    if (!session) return;
    const amount = planParam === "yearly" ? 400 : 50;
    try {
      await openPaystack({
        email: session.user.email!,
        amountGHS: amount,
        onSuccess: (ref) => processSubscription(ref),
        onCancel: () => {
          setShowCheckout(false);
          router.replace("/profile", undefined);
        },
      });
    } catch {
      setShowCheckout(false);
    }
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-zinc-900 border border-atelier-border rounded-3xl p-8 max-w-sm w-full text-center">
            <h2 className="text-xl font-serif text-atelier-fg mb-2">{planParam === 'yearly' ? 'Atelier Premium' : 'Signature Monthly'}</h2>
            <p className="text-atelier-muted text-sm mb-6">You will be charged â‚µ{planParam === 'yearly' ? 400 : 50} via Paystack.</p>
            <button
              onClick={handleSubscriptionClick}
              className="w-full py-4 bg-atelier-accent text-black rounded-full font-medium tracking-wide hover:scale-[1.02] transition-transform mb-3"
            >
              Pay â‚µ{planParam === 'yearly' ? 400 : 50} Now
            </button>
            <button onClick={() => { setShowCheckout(false); router.replace('/profile', undefined); }} className="text-sm text-atelier-muted hover:text-white transition-colors">
              Cancel
            </button>
          </motion.div>
        </div>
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
              Session History
            </h2>
            {transactions.length > 0 ? (
              <div className="space-y-4">
                {transactions.map((tx) => (
                  <div key={tx.id} className="p-4 bg-black/30 rounded-2xl border border-atelier-border/30">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-medium text-atelier-fg capitalize">{tx.type.replace(/_/g, ' ')}</p>
                        <p className="text-xs text-atelier-muted mt-0.5">{new Date(tx.created_at).toLocaleString()}</p>
                      </div>
                      <div className="text-right">
                        {tx.amount > 0 && <div className="text-lg font-serif text-atelier-accent">{'\u20b5'}{tx.amount}</div>}
                        {tx.paystack_ref && <div className="text-xs text-atelier-muted font-mono mt-0.5">{tx.paystack_ref.slice(0, 16)}...</div>}
                      </div>
                    </div>
                    {(tx.portrait_path || tx.result_url) && (
                      <div className="grid grid-cols-2 gap-3 mt-3">
                        {tx.portrait_path && (<PortraitImage storagePath={tx.portrait_path} label="Portrait" />)}
                        {tx.result_url && (
                          <div className="relative aspect-square rounded-xl overflow-hidden bg-zinc-800 border border-atelier-accent/20">
                            <img src={tx.result_url} alt="AI Result" className="w-full h-full object-cover" onError={(e) => { const el = (e.target as HTMLImageElement).parentElement!; el.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:11px;color:#555;text-align:center;padding:8px">Result expired</div>'; }} />
                            <div className="absolute bottom-0 inset-x-0 p-1.5 bg-black/60 text-center"><span className="text-[10px] uppercase tracking-widest text-atelier-accent">AI Result</span></div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 bg-black/20 rounded-2xl border border-dashed border-atelier-border">
                <p className="text-atelier-muted mb-4">No sessions yet</p>
                <Link href="/pricing"><button className="px-6 py-2 border border-atelier-border text-xs uppercase tracking-widest rounded-full hover:bg-white/5 transition-colors">View Plans</button></Link>
              </div>
            )}
          </div>

          {/* CTA" */}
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

