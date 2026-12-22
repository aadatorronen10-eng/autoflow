"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import {
  LayoutDashboard,
  Search,
  Store,
  Megaphone,
  Mail,
  FolderOpen,
  Bot,
  Plug,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
  ArrowUpRight,
  Play,
  Menu,
  X,
  Globe,
  Camera,
  Trash2,
  Lock,
  Crown,
  ShoppingBag,
  Video,
  LogOut,
  UserCheck,
  Palette,
} from "lucide-react";

type TabType =
  | "dashboard"
  | "brand"
  | "seo"
  | "gig"
  | "ads"
  | "email"
  | "library"
  | "agent"
  | "integrations";

interface SavedAsset {
  id: string;
  type: string;
  title: string;
  created_at: string;
  data: any;
}

interface AgentLog {
  id: string;
  action: string;
  channel: string;
  time: string;
  status: "Completed" | "Scheduled";
}

// VAIHDA TÄHÄN OMA STRIPE PAYMENT LINK -OSOITTEESI:
const STRIPE_PAYMENT_LINK = "https://buy.stripe.com/9B67sLfCN8IDdT7ajs4Rq03";
const FREE_LIMIT = 3;

export default function MarketFlowApp() {
  // Auth & User Profile
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Navigation & UI
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Freemium & Paywall
  const [isPro, setIsPro] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  // Brand Voice & Store Memory (Tallentuu Supabaseen)
  const [brandProfile, setBrandProfile] = useState({
    brand_name: "",
    store_url: "",
    target_audience: "",
    brand_tone: "Direct, persuasive & professional",
    usp_summary: "",
  });
  const [brandSavedNotice, setBrandSavedNotice] = useState(false);

  // Cloud Assets & Logs
  const [assets, setAssets] = useState<SavedAsset[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [autopilot, setAutopilot] = useState({ seo: false, ads: false, email: false, gig: false });

  // Integrations
  const [integrations, setIntegrations] = useState({
    storePlatform: "Shopify",
    storeUrl: "",
    storeApiKey: "",
    emailProvider: "Resend API",
    emailKey: "",
    senderEmail: "",
    instagramId: "",
    instagramToken: "",
    tiktokHandle: "",
    tiktokShopId: "",
    tiktokToken: "",
    tiktokPixelId: "",
    makeWebhook: "",
  });
  const [savedNotice, setSavedNotice] = useState(false);

  // Lataa kirjautunut käyttäjä, profiili ja pilvityöt
  useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        await loadUserData(session.user);
      }
      setAuthLoading(false);
    };
    initAuth();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        setUser(session.user);
        await loadUserData(session.user);
      } else {
        setUser(null);
        setAssets([]);
        setIsPro(false);
      }
    });

    const savedI = localStorage.getItem("mf_integrations");
    const savedP = localStorage.getItem("mf_autopilot");
    const savedL = localStorage.getItem("mf_logs");
    if (savedI) setIntegrations(JSON.parse(savedI));
    if (savedP) setAutopilot(JSON.parse(savedP));
    if (savedL) setLogs(JSON.parse(savedL));

    return () => listener.subscription.unsubscribe();
  }, []);

  const loadUserData = async (currentUser: any) => {
    // 1. Hae tai luo profiili Supabasessa
    let { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", currentUser.id)
      .single();

    if (!profile) {
      const { data: newProfile } = await supabase
        .from("profiles")
        .insert([{ id: currentUser.id, email: currentUser.email }])
        .select()
        .single();
      profile = newProfile;
    }

    // Tarkista paluuosoite Stripestä (?pro=activated) ja päivitä pilveen
    let proStatus = profile?.is_pro || false;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("pro") === "activated") {
        proStatus = true;
        await supabase.from("profiles").update({ is_pro: true }).eq("id", currentUser.id);
        window.history.replaceState({}, "", window.location.pathname);
      }
    }

    setIsPro(proStatus);
    if (profile) {
      setBrandProfile({
        brand_name: profile.brand_name || "",
        store_url: profile.store_url || "",
        target_audience: profile.target_audience || "",
        brand_tone: profile.brand_tone || "Direct, persuasive & professional",
        usp_summary: profile.usp_summary || "",
      });
    }

    // 2. Hae pilveen tallennetut työt (assets)
    const { data: userAssets } = await supabase
      .from("assets")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (userAssets) setAssets(userAssets);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setLoading(true);
    try {
      if (authMode === "signup") {
        const { error } = await supabase.auth.signUp({ email: authEmail, password: authPassword });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
        if (error) throw error;
      }
    } catch (err: any) {
      setAuthError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBrandProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        ...brandProfile,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);
    setLoading(false);
    if (!error) {
      setBrandSavedNotice(true);
      setTimeout(() => setBrandSavedNotice(false), 2500);
    }
  };

  const saveAsset = async (type: string, title: string, data: any) => {
    if (!user) return;
    const { data: inserted, error } = await supabase
      .from("assets")
      .insert([{ user_id: user.id, type, title, data }])
      .select()
      .single();

    if (!error && inserted) {
      setAssets([inserted, ...assets]);
    }

    const autoEnabled =
      (type === "SEO Meta Tags" && autopilot.seo) ||
      (type === "Meta & TikTok Ads" && autopilot.ads) ||
      (type === "Email & SMS Flows" && autopilot.email) ||
      (type === "Gig SEO" && autopilot.gig);

    if (autoEnabled) {
      addAgentLog(`Auto-dispatched ${type}: ${title}`, integrations.storePlatform || "Connected Channels", "Completed");
    }
  };

  const addAgentLog = (action: string, channel: string, status: "Completed" | "Scheduled" = "Completed") => {
    const newLog: AgentLog = {
      id: Date.now().toString(),
      action,
      channel,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status,
    };
    const updated = [newLog, ...logs];
    setLogs(updated);
    localStorage.setItem("mf_logs", JSON.stringify(updated));
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const checkUsageLimit = () => {
    if (!isPro && assets.length >= FREE_LIMIT) {
      setShowPaywall(true);
      return false;
    }
    return true;
  };
  // Lomakkeiden tilat
  const [seoForm, setSeoForm] = useState({ url: "", keyword: "", pageType: "Product Page", content: "" });
  const [seoResult, setSeoResult] = useState<any>(null);

  const [gigForm, setGigForm] = useState({ service: "", audience: "", usp: "", draft: "" });
  const [gigResult, setGigResult] = useState<any>(null);

  const [adsForm, setAdsForm] = useState({ product: "", audience: "", offer: "" });
  const [adsResult, setAdsResult] = useState<any>(null);

  const [emailForm, setEmailForm] = useState({
    platform: "Universal (All Email Platforms)",
    flow: "Abandoned Cart Flow (3 Emails)",
    products: "",
    offer: "",
  });
  const [emailResult, setEmailResult] = useState<any>(null);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [sendingIndex, setSendingIndex] = useState<number | null>(null);
  const [auditResult, setAuditResult] = useState<any>(null);

  // Brändimuistin tiivistelmä jokaiseen tekoälykutsuun
  const brandContextPrompt = brandProfile.brand_name
    ? `BRAND MEMORY CONTEXT (Always follow this brand identity): Brand Name: ${brandProfile.brand_name}, Store URL: ${brandProfile.store_url}, Core Target Audience: ${brandProfile.target_audience}, Brand Tone: ${brandProfile.brand_tone}, Unique Selling Points: ${brandProfile.usp_summary}.`
    : "";

  const callAI = async (prompt: string) => {
    if (!checkUsageLimit()) return null;
    setLoading(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: `${brandContextPrompt}\n\n${prompt}` }),
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      return json.result || json;
    } catch (e: any) {
      alert("Virhe: " + e.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmailNow = async (subject: string, body: string, index: number) => {
    if (!recipientEmail) {
      alert("Syötä ensin vastaanottajan sähköpostiosoite!");
      return;
    }
    setSendingIndex(index);
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipientEmail,
          subject,
          body,
          provider: integrations.emailProvider,
          senderEmail: integrations.senderEmail,
          emailKey: integrations.emailKey,
        }),
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      alert(`Sähköposti lähetetty (${json.method}) osoitteeseen ${recipientEmail}!`);
      addAgentLog(`Sent email "${subject}" to ${recipientEmail}`, json.method, "Completed");
    } catch (err: any) {
      alert("Lähetysvirhe: " + err.message);
    } finally {
      setSendingIndex(null);
    }
  };

  const handleGenerateSEO = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUrl = seoForm.url || brandProfile.store_url || integrations.storeUrl;
    const prompt = `Generate On-Page SEO meta tags in English. Return ONLY pure JSON:
    Input: URL: ${targetUrl}, Focus Keyword: ${seoForm.keyword}, Page Type: ${seoForm.pageType}, Notes: ${seoForm.content}.
    JSON format:
    {
      "meta_titles": ["3 titles strictly 50-60 chars"],
      "meta_descriptions": ["3 descriptions strictly 140-155 chars"],
      "h1": "H1 heading",
      "slug": "/url-slug"
    }`;
    const res = await callAI(prompt);
    if (res) {
      setSeoResult(res);
      await saveAsset("SEO Meta Tags", seoForm.keyword, res);
    }
  };

  const handleGenerateGig = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = `Generate a high-converting Fiverr/Legiit gig SEO package in English. Return ONLY pure JSON:
    Input: Service: ${gigForm.service}, Audience: ${gigForm.audience || brandProfile.target_audience}, USPs: ${gigForm.usp || brandProfile.usp_summary}, Draft: ${gigForm.draft}.
    JSON format:
    {
      "titles": ["3 titles starting with 'I will' strictly under 80 chars"],
      "tags": ["5 search tags strictly under 20 chars each"],
      "description": "persuasive gig description 850-1150 chars"
    }`;
    const res = await callAI(prompt);
    if (res) {
      setGigResult(res);
      await saveAsset("Gig SEO", gigForm.service, res);
    }
  };

  const handleGenerateAds = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = `Generate Meta Ads & TikTok Shop viral ad copy in English. Return ONLY pure JSON:
    Input: Product: ${adsForm.product}, Audience: ${adsForm.audience || brandProfile.target_audience}, Offer: ${adsForm.offer}.
    JSON format:
    {
      "primary_texts": [
        {"angle": "1. Short Hook (<125 chars)", "text": "ad copy"},
        {"angle": "2. Benefit-Driven", "text": "ad copy"},
        {"angle": "3. Social Proof", "text": "ad copy"}
      ],
      "headlines": ["5 headlines strictly under 40 chars"],
      "link_descriptions": ["3 descriptions strictly under 30 chars"],
      "tiktok_script": {
        "hook_0_3s": "0-3s visual & spoken hook",
        "body_script": "15-25s product demo script",
        "cta_outro": "Call to action",
        "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4"]
      },
      "cta": "Shop Now"
    }`;
    const res = await callAI(prompt);
    if (res) {
      setAdsResult(res);
      await saveAsset("Meta & TikTok Ads", adsForm.product, res);
    }
  };

  const handleGenerateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const storeName = brandProfile.brand_name || "Our Store";
    const prompt = `Generate a 3-email sequence + 2 SMS messages for ${emailForm.platform} in English. Return ONLY pure JSON:
    Input: Store: ${storeName}, Flow: ${emailForm.flow}, Products: ${emailForm.products}, Offer: ${emailForm.offer}.
    JSON format:
    {
      "emails": [
        {"step": "Email 1", "delay": "1 hour", "subject": "subject <50 chars", "body": "email body with {{ first_name }}", "cta": "CTA button"},
        {"step": "Email 2", "delay": "24 hours", "subject": "subject <50 chars", "body": "email body", "cta": "CTA button"},
        {"step": "Email 3", "delay": "72 hours", "subject": "subject <50 chars", "body": "email body", "cta": "CTA button"}
      ],
      "sms": ["SMS 1 under 160 chars", "SMS 2 under 160 chars"]
    }`;
    const res = await callAI(prompt);
    if (res) {
      setEmailResult(res);
      await saveAsset("Email & SMS Flows", `${storeName} - ${emailForm.flow}`, res);
    }
  };

  // LATAUSRUUTU
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-500">
        Loading MarketFlow AI Studio...
      </div>
    );
  }

  // KIRJAUTUMIS- JA REKISTERÖITYMISRUUTU (Kun käyttäjä ei ole kirjautunut)
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 font-sans">
        <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#062822] flex items-center justify-center text-emerald-400">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="font-bold text-xl text-slate-900">MarketFlow</div>
              <div className="text-[10px] tracking-widest text-emerald-600 font-semibold">AI STUDIO</div>
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-serif text-slate-900">
              {authMode === "login" ? "Sign in to your workspace" : "Create your free account"}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {authMode === "login"
                ? "Access your saved Brand Voice, SEO assets & AI Autopilot."
                : "Start with 3 free AI generations — no credit card required."}
            </p>
          </div>

          {authError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              disabled={loading}
              className="w-full bg-[#062822] hover:bg-emerald-900 text-white font-semibold py-3 rounded-xl text-sm transition-all"
            >
              {loading ? "Please wait..." : authMode === "login" ? "Sign In" : "Create Free Account"}
            </button>
          </form>

          <div className="text-center text-xs text-slate-500">
            {authMode === "login" ? (
              <>
                Don&apos;t have an account?{" "}
                <button onClick={() => setAuthMode("signup")} className="text-emerald-700 font-semibold hover:underline">
                  Sign up free
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button onClick={() => setAuthMode("login")} className="text-emerald-700 font-semibold hover:underline">
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }
  const navItems = [
    {
      group: "OVERVIEW",
      items: [
        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { id: "brand", label: "Brand Voice Memory", icon: Palette },
      ],
    },
    {
      group: "GENERATE",
      items: [
        { id: "seo", label: "SEO Meta Tags", icon: Search },
        { id: "gig", label: "Gig SEO", icon: Store },
        { id: "ads", label: "Meta & TikTok Ads", icon: Megaphone },
        { id: "email", label: "Email & SMS Flows", icon: Mail },
      ],
    },
    {
      group: "WORKSPACE",
      items: [
        { id: "library", label: "Cloud Asset Library", icon: FolderOpen },
        { id: "agent", label: "AI Agent & Autopilot", icon: Bot, proOnly: true },
        { id: "integrations", label: "Integrations", icon: Plug, proOnly: true },
      ],
    },
  ];

  const remainingFree = Math.max(0, FREE_LIMIT - assets.length);
  const progressPct = Math.min(100, Math.round((assets.length / 5) * 100));

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row font-sans">
      {/* STRIPE PAYWALL MODAL */}
      {showPaywall && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl border border-slate-200 space-y-5 relative">
            <button onClick={() => setShowPaywall(false)} className="absolute top-5 right-5 text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-serif text-slate-900">Upgrade to MarketFlow Pro</h2>
              <p className="text-sm text-slate-500 mt-1">
                Unlock unlimited cloud generations, AI Growth Audits & Autopilot integrations.
              </p>
            </div>
            <ul className="space-y-2 text-sm text-slate-700 bg-slate-50 p-4 rounded-2xl">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Unlimited SEO, Ads & Email Flows
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Cloud Sync across all devices
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Full AI Agent & Channel Integrations
              </li>
            </ul>
            <a
              href={STRIPE_PAYMENT_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center bg-[#062822] hover:bg-emerald-900 text-white font-semibold py-3.5 rounded-xl transition-all"
            >
              Upgrade to Pro — $19/month →
            </a>
          </div>
        </div>
      )}

      {/* MOBILE HEADER */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#062822] flex items-center justify-center text-emerald-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="font-bold text-base text-slate-900">MarketFlow AI</span>
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-slate-600">
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* SIDEBAR */}
      <aside
        className={`${
          mobileMenuOpen ? "fixed inset-0 z-40 block" : "hidden"
        } md:flex md:flex-col justify-between w-full md:w-64 bg-white border-r border-slate-200/80 p-5 flex-shrink-0`}
      >
        <div>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#062822] flex items-center justify-center text-emerald-400 shadow-sm">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-lg leading-tight text-slate-900">MarketFlow</div>
                <div className="text-[10px] tracking-widest text-emerald-600 font-semibold">AI STUDIO</div>
              </div>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="md:hidden p-1.5 rounded-full border border-slate-200">
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-6">
            {navItems.map((section) => (
              <div key={section.group}>
                <div className="text-[11px] font-semibold tracking-wider text-slate-400 mb-2 px-3">{section.group}</div>
                <div className="space-y-1">
                  {section.items.map((item: any) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          if (item.proOnly && !isPro) {
                            setShowPaywall(true);
                            return;
                          }
                          setActiveTab(item.id as TabType);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                          active
                            ? "bg-emerald-50/80 text-emerald-900 border border-emerald-200/80 shadow-xs"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className={`w-4 h-4 ${active ? "text-emerald-600" : "text-slate-400"}`} />
                          {item.label}
                        </span>
                        {item.proOnly && !isPro && <Lock className="w-3.5 h-3.5 text-amber-500" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* USER ACCOUNT & PLAN FOOTER */}
        <div className="mt-8 space-y-3">
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">{isPro ? "PRO CLOUD PLAN" : "FREE TRIAL"}</span>
              {isPro && <Crown className="w-4 h-4 text-emerald-600" />}
            </div>
            {!isPro ? (
              <>
                <div className="text-xs text-slate-500">{remainingFree} of {FREE_LIMIT} free credits left</div>
                <button
                  onClick={() => setShowPaywall(true)}
                  className="w-full bg-[#062822] hover:bg-emerald-900 text-white text-xs font-semibold py-2 rounded-xl"
                >
                  Upgrade to Pro
                </button>
              </>
            ) : (
              <div className="text-xs text-emerald-700">Unlimited Pro unlocked</div>
            )}
          </div>

          <div className="flex items-center justify-between px-2 pt-1 text-xs text-slate-500">
            <span className="truncate max-w-[150px] flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              {user.email}
            </span>
            <button
              onClick={() => supabase.auth.signOut()}
              title="Sign Out"
              className="text-slate-400 hover:text-red-600 p-1"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-5 md:p-10 max-w-6xl mx-auto w-full">
        {/* DASHBOARD */}
        {activeTab === "dashboard" && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold tracking-wider text-emerald-600 uppercase mb-1">
                  CLOUD WORKSPACE
                </div>
                <h1 className="text-3xl md:text-4xl font-serif text-slate-900 mb-2">
                  {brandProfile.brand_name ? `${brandProfile.brand_name} Overview` : "Workspace overview"}
                </h1>
                <p className="text-slate-500 text-sm">
                  Your Brand Voice memory and generated assets are synced securely in the cloud.
                </p>
              </div>
              <button
                onClick={() => setActiveTab("brand")}
                className="bg-white border border-slate-200 hover:border-emerald-300 text-slate-800 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 self-start"
              >
                <Palette className="w-4 h-4 text-emerald-600" />
                {brandProfile.brand_name ? "Edit Brand Voice" : "Set Up Brand Voice"}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-gradient-to-br from-white to-emerald-50/40 border border-slate-200/80 rounded-2xl p-6 shadow-xs">
                <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase mb-2">CLOUD ASSETS</div>
                <div className="text-4xl font-serif text-slate-900 mb-1">{assets.length}</div>
                <div className="text-xs text-slate-500 mb-5">
                  {isPro ? "Unlimited cloud storage" : `${remainingFree} free generations left`}
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full border-4 border-emerald-500/20 flex items-center justify-center text-xs font-bold text-slate-800">
                    {progressPct}%
                  </div>
                  <div className="text-xs text-slate-500">{Math.min(assets.length, 5)} of 5 starter goal</div>
                </div>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">BRAND MEMORY</span>
                  <span className="text-xs text-emerald-600 font-medium">
                    {brandProfile.brand_name ? "Active" : "Not set"}
                  </span>
                </div>
                <div className="my-4">
                  <div className="font-semibold text-slate-900 text-sm">
                    {brandProfile.brand_name || "No brand profile saved yet"}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {brandProfile.target_audience || "Save your brand voice once so every AI tool writes in your exact style."}
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab("brand")}
                  className="text-xs font-semibold text-emerald-700 hover:underline text-left"
                >
                  Configure Brand Memory →
                </button>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold text-slate-900">Recent cloud assets</span>
                </div>
                {assets.length === 0 ? (
                  <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs text-slate-400">
                    No cloud assets yet. Generate your first SEO, Ad, or Email campaign!
                  </div>
                ) : (
                  <div className="space-y-2 max-h-36 overflow-y-auto">
                    {assets.slice(0, 4).map((a) => (
                      <div key={a.id} className="text-xs bg-slate-50 p-2.5 rounded-lg flex justify-between">
                        <span className="font-medium text-slate-700 truncate">{a.title}</span>
                        <span className="text-slate-400">{a.type}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { id: "seo", title: "On-page SEO", desc: "Meta titles & descriptions tailored to your Brand Voice.", icon: Search },
                { id: "gig", title: "Marketplace gig SEO", desc: "Fiverr & Legiit titles, tags and descriptions.", icon: Store },
                { id: "ads", title: "Meta & TikTok Shop ads", desc: "Facebook/Instagram copy & viral TikTok scripts.", icon: Megaphone },
                { id: "email", title: "Universal Email & SMS", desc: "Three-step email sequences with direct dispatch.", icon: Mail },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    onClick={() => setActiveTab(card.id as TabType)}
                    className="bg-white border border-slate-200/80 hover:border-emerald-300 rounded-2xl p-6 text-left transition-all group shadow-xs"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-700 group-hover:bg-emerald-50 group-hover:text-emerald-600">
                        <Icon className="w-5 h-5" />
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600" />
                    </div>
                    <div className="font-semibold text-slate-900 mb-1">{card.title}</div>
                    <div className="text-xs text-slate-500">{card.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* BRAND VOICE & STORE MEMORY */}
        {activeTab === "brand" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">Brand Voice & Store Memory</h1>
              <p className="text-sm text-slate-500">
                Save your brand identity once. Every AI generator automatically applies these details to your copy.
              </p>
            </div>

            <form onSubmit={handleSaveBrandProfile} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand / Company Name</label>
                  <input
                    value={brandProfile.brand_name}
                    onChange={(e) => setBrandProfile({ ...brandProfile, brand_name: e.target.value })}
                    placeholder="e.g., Nordic Peak Coffee Roasters"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Store / Website URL</label>
                  <input
                    value={brandProfile.store_url}
                    onChange={(e) => setBrandProfile({ ...brandProfile, store_url: e.target.value })}
                    placeholder="https://yourstore.com"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Core Target Audience</label>
                  <input
                    value={brandProfile.target_audience}
                    onChange={(e) => setBrandProfile({ ...brandProfile, target_audience: e.target.value })}
                    placeholder="e.g., Remote workers & coffee lovers aged 25-45"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand Tone of Voice</label>
                  <select
                    value={brandProfile.brand_tone}
                    onChange={(e) => setBrandProfile({ ...brandProfile, brand_tone: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option>Direct, persuasive & professional</option>
                    <option>Warm, friendly & story-driven</option>
                    <option>Luxury, minimalist & high-end</option>
                    <option>Bold, energetic & UGC-style</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Key Products & Unique Selling Points (USPs)</label>
                <textarea
                  rows={3}
                  value={brandProfile.usp_summary}
                  onChange={(e) => setBrandProfile({ ...brandProfile, usp_summary: e.target.value })}
                  placeholder="Describe your main products, shipping advantages, guarantees, and what makes you stand out..."
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="flex items-center gap-4">
                <button
                  disabled={loading}
                  className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium"
                >
                  {loading ? "Saving..." : "Save Brand Memory to Cloud"}
                </button>
                {brandSavedNotice && (
                  <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Brand Voice saved!
                  </span>
                )}
              </div>
            </form>
          </div>
        )}

        {/* SEO META TAGS */}
        {activeTab === "seo" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">On-Page SEO Meta Tags</h1>
              <p className="text-sm text-slate-500">
                {brandProfile.brand_name ? `Using Brand Memory: ${brandProfile.brand_name}` : "Generate click-worthy Meta Titles & Descriptions."}
              </p>
            </div>
            <form onSubmit={handleGenerateSEO} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Focus Keyword *</label>
                  <input
                    required
                    value={seoForm.keyword}
                    onChange={(e) => setSeoForm({ ...seoForm, keyword: e.target.value })}
                    placeholder="e.g., handmade leather crossbody bag"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Page URL</label>
                  <input
                    value={seoForm.url}
                    onChange={(e) => setSeoForm({ ...seoForm, url: e.target.value })}
                    placeholder={brandProfile.store_url || "https://yourstore.com"}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <textarea
                rows={3}
                value={seoForm.content}
                onChange={(e) => setSeoForm({ ...seoForm, content: e.target.value })}
                placeholder="Additional page notes (optional if Brand Memory is set)..."
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button disabled={loading} className="bg-[#062822] text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Generating..." : "Generate SEO Meta Tags"}
              </button>
            </form>
            {seoResult && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h3 className="font-semibold text-slate-900">Meta Titles</h3>
                {seoResult.meta_titles?.map((t: string, i: number) => (
                  <div key={i} className="flex justify-between bg-slate-50 p-3 rounded-xl text-sm">
                    <span>✅ <strong>{t}</strong> ({t.length}/60)</span>
                    <button onClick={() => copyText(t, `st-${i}`)}><Copy className="w-4 h-4 text-slate-400" /></button>
                  </div>
                ))}
                <h3 className="font-semibold text-slate-900">Meta Descriptions</h3>
                {seoResult.meta_descriptions?.map((d: string, i: number) => (
                  <div key={i} className="flex justify-between bg-slate-50 p-3 rounded-xl text-sm">
                    <span>✅ {d} ({d.length}/155)</span>
                    <button onClick={() => copyText(d, `sd-${i}`)}><Copy className="w-4 h-4 text-slate-400" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* GIG SEO */}
        {activeTab === "gig" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-serif text-slate-900">Marketplace Gig SEO</h1>
            <form onSubmit={handleGenerateGig} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <input
                required
                value={gigForm.service}
                onChange={(e) => setGigForm({ ...gigForm, service: e.target.value })}
                placeholder="Service / Niche (e.g., Minimalist logo design) *"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <textarea
                required
                rows={3}
                value={gigForm.draft}
                onChange={(e) => setGigForm({ ...gigForm, draft: e.target.value })}
                placeholder="Current gig details & deliverables *"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button disabled={loading} className="bg-[#062822] text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Generating..." : "Generate Gig SEO"}
              </button>
            </form>
            {gigResult && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                {gigResult.titles?.map((t: string, i: number) => (
                  <div key={i} className="bg-slate-50 p-3 rounded-xl text-sm font-semibold">{t} ({t.length}/80)</div>
                ))}
                <textarea readOnly value={gigResult.description} rows={6} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" />
              </div>
            )}
          </div>
        )}

        {/* META & TIKTOK ADS */}
        {activeTab === "ads" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-serif text-slate-900">Meta & TikTok Shop Ads</h1>
            <form onSubmit={handleGenerateAds} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <input
                required
                value={adsForm.product}
                onChange={(e) => setAdsForm({ ...adsForm, product: e.target.value })}
                placeholder="Product or Campaign Name *"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <textarea
                required
                rows={3}
                value={adsForm.offer}
                onChange={(e) => setAdsForm({ ...adsForm, offer: e.target.value })}
                placeholder="Offer, Discount & Key Benefits *"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button disabled={loading} className="bg-[#062822] text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Generating..." : "Generate Meta & TikTok Ads"}
              </button>
            </form>
            {adsResult && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                {adsResult.primary_texts?.map((pt: any, i: number) => (
                  <div key={i} className="bg-slate-50 p-3.5 rounded-xl text-sm">
                    <div className="font-semibold text-emerald-700 text-xs mb-1">{pt.angle}</div>
                    {pt.text}
                  </div>
                ))}
                {adsResult.tiktok_script && (
                  <div className="bg-slate-900 text-white p-4 rounded-xl text-xs space-y-1">
                    <div className="text-emerald-400 font-bold uppercase">TikTok Video Script</div>
                    <div><strong>Hook:</strong> {adsResult.tiktok_script.hook_0_3s}</div>
                    <div><strong>Body:</strong> {adsResult.tiktok_script.body_script}</div>
                    <div><strong>CTA:</strong> {adsResult.tiktok_script.cta_outro}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* EMAIL & SMS FLOWS */}
        {activeTab === "email" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-serif text-slate-900">Universal Email & SMS Flows</h1>
            <form onSubmit={handleGenerateEmail} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select
                  value={emailForm.platform}
                  onChange={(e) => setEmailForm({ ...emailForm, platform: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                >
                  <option>Universal (All Email Platforms)</option>
                  <option>Klaviyo</option>
                  <option>Mailchimp</option>
                  <option>ActiveCampaign</option>
                  <option>Shopify Email</option>
                </select>
                <select
                  value={emailForm.flow}
                  onChange={(e) => setEmailForm({ ...emailForm, flow: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                >
                  <option>Abandoned Cart Flow (3 Emails)</option>
                  <option>Welcome Series (3 Emails)</option>
                  <option>Post-Purchase Upsell (3 Emails)</option>
                </select>
              </div>
              <input
                required
                value={emailForm.products}
                onChange={(e) => setEmailForm({ ...emailForm, products: e.target.value })}
                placeholder="Products & Offer details *"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button disabled={loading} className="bg-[#062822] text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Generating..." : "Generate Sequence"}
              </button>
            </form>
            {emailResult && (
              <div className="space-y-4">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3">
                  <span className="text-xs font-semibold text-emerald-900">Recipient Email:</span>
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="customer@example.com"
                    className="flex-1 bg-white border border-emerald-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                {emailResult.emails?.map((em: any, i: number) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm">{em.step}: {em.subject}</span>
                      <button
                        disabled={sendingIndex === i}
                        onClick={() => handleSendEmailNow(em.subject, em.body, i)}
                        className="bg-[#062822] text-white text-xs px-3 py-1.5 rounded-lg"
                      >
                        {sendingIndex === i ? "Sending..." : "Send Email Now"}
                      </button>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-xl text-sm whitespace-pre-line">{em.body}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CLOUD ASSET LIBRARY */}
        {activeTab === "library" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-serif text-slate-900">Cloud Asset Library</h1>
            {assets.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-400">
                No saved cloud assets yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assets.map((asset) => (
                  <div key={asset.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-semibold uppercase px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                        {asset.type}
                      </span>
                      <button
                        onClick={async () => {
                          await supabase.from("assets").delete().eq("id", asset.id);
                          setAssets(assets.filter((a) => a.id !== asset.id));
                        }}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="font-semibold text-slate-900">{asset.title}</div>
                    <button
                      onClick={() => copyText(JSON.stringify(asset.data, null, 2), asset.id)}
                      className="text-xs text-emerald-700 font-medium flex items-center gap-1"
                    >
                      {copiedKey === asset.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy Asset
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

                {/* AI AGENT & GROWTH AUTOPILOT */}
        {activeTab === "agent" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-serif text-slate-900">AI Agent & Growth Autopilot</h1>
                <p className="text-sm text-slate-500">
                  Toggle autonomous publishing ON/OFF and run AI Store & Competitor Growth Audits.
                </p>
              </div>
              <button
                onClick={async () => {
                  const targetStore = brandProfile.store_url || integrations.storeUrl || "https://yourstore.com";
                  const auditPrompt = `You are an E-Commerce Growth & Competitor Strategist. Analyze this store (${targetStore}) and generate a Weekly Growth Audit in English. Return ONLY pure JSON:
                  {
                    "competitor_gaps": ["3 specific SEO or ad hooks competitors are missing"],
                    "weekly_campaigns": ["3 ready-to-launch campaign ideas for this week"],
                    "priority_fix": "1 highest-impact conversion improvement for the store"
                  }`;
                  const res = await callAI(auditPrompt);
                  if (res) {
                    setAuditResult(res);
                    addAgentLog(`Weekly Growth Audit completed for ${targetStore}`, "AI Growth Agent", "Completed");
                  }
                }}
                disabled={loading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 self-start"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                {loading ? "Running Store Audit..." : "Run Weekly Growth & Competitor Audit"}
              </button>
            </div>

            {/* AUDIT RESULT */}
            {auditResult && (
              <div className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Latest AI Store & Competitor Audit Report
                  </span>
                  <button
                    onClick={() => copyText(JSON.stringify(auditResult, null, 2), "audit-copy")}
                    className="text-xs text-emerald-700 font-medium flex items-center gap-1"
                  >
                    {copiedKey === "audit-copy" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy Audit
                  </button>
                </div>
                <div className="bg-white p-4 rounded-xl border border-emerald-100 text-sm">
                  <strong className="text-emerald-900">Priority Conversion Fix:</strong> {auditResult.priority_fix}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-1.5">
                    <div className="font-bold text-slate-900 uppercase">Competitor Gaps to Exploit</div>
                    {auditResult.competitor_gaps?.map((g: string, i: number) => (
                      <div key={i} className="text-slate-600">• {g}</div>
                    ))}
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-1.5">
                    <div className="font-bold text-slate-900 uppercase">3 Weekly Campaign Plans</div>
                    {auditResult.weekly_campaigns?.map((c: string, i: number) => (
                      <div key={i} className="text-slate-600">• {c}</div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* AUTOPILOT ON/OFF SWITCHES */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  key: "seo",
                  title: "E-Commerce SEO Autopilot",
                  desc: "Automatically logs and pushes generated Meta Tags to your connected store webhook.",
                },
                {
                  key: "email",
                  title: "Universal Email & SMS Autopilot",
                  desc: "Automatically queues generated email sequences for your connected email provider.",
                },
                {
                  key: "ads",
                  title: "TikTok Shop & Instagram Autopilot",
                  desc: "Automatically dispatches viral scripts & captions to your connected social webhook.",
                },
                {
                  key: "gig",
                  title: "Marketplace Gig SEO Monitor",
                  desc: "Continuously tracks search tags and updates gig optimization drafts automatically.",
                },
              ].map((item) => {
                const enabled = autopilot[item.key as keyof typeof autopilot];
                return (
                  <div key={item.key} className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between gap-4">
                    <div>
                      <div className="font-semibold text-slate-900 text-sm mb-1">{item.title}</div>
                      <div className="text-xs text-slate-500">{item.desc}</div>
                    </div>
                    <button
                      onClick={() => {
                        const next = { ...autopilot, [item.key]: !enabled };
                        setAutopilot(next);
                        localStorage.setItem("mf_autopilot", JSON.stringify(next));
                        addAgentLog(`${item.title} turned ${!enabled ? "ON" : "OFF"}`, "Autopilot System");
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex-shrink-0 ${
                        enabled ? "bg-emerald-600 text-white shadow-xs" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {enabled ? "ON" : "OFF"}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* AGENT ACTIVITY LOG */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h3 className="font-semibold text-slate-900 mb-4">Agent Activity Log</h3>
              {logs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-xl">
                  No agent actions recorded yet. Toggle an Autopilot switch ON above or run a Weekly Growth Audit.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {logs.map((log) => (
                    <div key={log.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl text-xs">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="font-medium text-slate-800">{log.action}</span>
                      </div>
                      <span className="text-slate-400">
                        {log.channel} • {log.time}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CHANNEL & STORE INTEGRATIONS */}
        {activeTab === "integrations" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">Channel & Store Integrations</h1>
              <p className="text-sm text-slate-500">
                Connect your Store URL, Email provider, TikTok Shop, Instagram, and Make.com / Zapier Webhooks.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                localStorage.setItem("mf_integrations", JSON.stringify(integrations));
                setSavedNotice(true);
                setTimeout(() => setSavedNotice(false), 2500);
              }}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                  <Globe className="w-4 h-4 text-emerald-600" /> E-Commerce Store (Any Platform)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <select
                    value={integrations.storePlatform}
                    onChange={(e) => setIntegrations({ ...integrations, storePlatform: e.target.value })}
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option>Shopify</option>
                    <option>WooCommerce (WordPress)</option>
                    <option>Magento / Adobe Commerce</option>
                    <option>BigCommerce</option>
                    <option>Wix / Squarespace</option>
                    <option>MyCashflow / Custom Store</option>
                  </select>
                  <input
                    value={integrations.storeUrl}
                    onChange={(e) => setIntegrations({ ...integrations, storeUrl: e.target.value })}
                    placeholder="Store URL (https://yourstore.com)"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="password"
                    value={integrations.storeApiKey}
                    onChange={(e) => setIntegrations({ ...integrations, storeApiKey: e.target.value })}
                    placeholder="Store Admin API Token (Optional)"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                  <Mail className="w-4 h-4 text-emerald-600" /> Email Sending Provider (Resend / Gmail / SMTP)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <select
                    value={integrations.emailProvider}
                    onChange={(e) => setIntegrations({ ...integrations, emailProvider: e.target.value })}
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option>Resend API</option>
                    <option>Gmail (App Password)</option>
                    <option>SendGrid / Mailgun API</option>
                    <option>Klaviyo / Mailchimp</option>
                  </select>
                  <input
                    value={integrations.senderEmail}
                    onChange={(e) => setIntegrations({ ...integrations, senderEmail: e.target.value })}
                    placeholder="Sender Email (hello@yourstore.com)"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="password"
                    value={integrations.emailKey}
                    onChange={(e) => setIntegrations({ ...integrations, emailKey: e.target.value })}
                    placeholder="API Key or Gmail App Password"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                  <ShoppingBag className="w-4 h-4 text-emerald-600" /> TikTok Shop, Instagram & Automation Webhook
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    value={integrations.tiktokHandle}
                    onChange={(e) => setIntegrations({ ...integrations, tiktokHandle: e.target.value })}
                    placeholder="TikTok Handle (@brand)"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    value={integrations.instagramId}
                    onChange={(e) => setIntegrations({ ...integrations, instagramId: e.target.value })}
                    placeholder="Instagram Business Handle"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    value={integrations.makeWebhook}
                    onChange={(e) => setIntegrations({ ...integrations, makeWebhook: e.target.value })}
                    placeholder="Make.com / Zapier Webhook URL"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-2">
                <button
                  type="submit"
                  className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium"
                >
                  Save All Integrations
                </button>
                {savedNotice && (
                  <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Integrations saved!
                  </span>
                )}
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

