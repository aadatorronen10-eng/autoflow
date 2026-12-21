"use client";

import React, { useState, useEffect } from "react";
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
  Rocket,
  Download,
  TrendingUp,
} from "lucide-react";

type TabType =
  | "dashboard"
  | "campaign"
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
  createdAt: string;
  data: any;
}

interface AgentLog {
  id: string;
  action: string;
  channel: string;
  time: string;
  status: "Completed" | "Scheduled";
}

const STRIPE_PAYMENT_LINK = "https://stripe.com";
const FREE_LIMIT = 3;

export default function MarketFlowApp() {
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Freemium & Maksumuuri
  const [isPro, setIsPro] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  // Tallennetut työt & lokit
  const [assets, setAssets] = useState<SavedAsset[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [autopilot, setAutopilot] = useState({
    seo: false,
    ads: false,
    email: false,
    gig: false,
  });

  // Integraatiot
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

  // Suora sähköpostilähetys
  const [recipientEmail, setRecipientEmail] = useState("");
  const [sendingIndex, setSendingIndex] = useState<number | null>(null);

  useEffect(() => {
    const savedA = localStorage.getItem("mf_assets");
    const savedL = localStorage.getItem("mf_logs");
    const savedI = localStorage.getItem("mf_integrations");
    const savedP = localStorage.getItem("mf_autopilot");
    const savedPro = localStorage.getItem("mf_is_pro");

    if (savedA) setAssets(JSON.parse(savedA));
    if (savedL) setLogs(JSON.parse(savedL));
    if (savedI) setIntegrations(JSON.parse(savedI));
    if (savedP) setAutopilot(JSON.parse(savedP));
    if (savedPro === "true") setIsPro(true);

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("pro") === "activated") {
        setIsPro(true);
        localStorage.setItem("mf_is_pro", "true");
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, []);

  useEffect(() => {
    if (!integrations.tiktokPixelId || typeof window === "undefined") return;
    const w = window as any;
    if (w.ttq) return;
    const script = document.createElement("script");
    script.innerHTML = `
      !function (w, d, t) {
        w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://tiktok.com";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};
        ttq.load('${integrations.tiktokPixelId}');
        ttq.page();
      }(window, document, 'ttq');
    `;
    document.head.appendChild(script);
  }, [integrations.tiktokPixelId]);

  const checkUsageLimit = () => {
    if (!isPro && assets.length >= FREE_LIMIT) {
      setShowPaywall(true);
      return false;
    }
    return true;
  };

  const triggerAutomationWebhook = async (eventType: string, payload: any) => {
    if (!integrations.makeWebhook) return;
    try {
      await fetch(integrations.makeWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: eventType,
          storeUrl: integrations.storeUrl,
          storePlatform: integrations.storePlatform,
          tiktokShopId: integrations.tiktokShopId,
          instagramId: integrations.instagramId,
          senderEmail: integrations.senderEmail,
          payload,
          timestamp: new Date().toISOString(),
        }),
      });
    } catch {
      // Webhook-virhe ei keskeytä sovellusta
    }
  };

  const saveAsset = (type: string, title: string, data: any) => {
    const newAsset: SavedAsset = {
      id: Date.now().toString(),
      type,
      title,
      createdAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      data,
    };
    const updated = [newAsset, ...assets];
    setAssets(updated);
    localStorage.setItem("mf_assets", JSON.stringify(updated));

    const autoEnabled =
      (type === "SEO Meta Tags" && autopilot.seo) ||
      (type === "Meta & TikTok Ads" && autopilot.ads) ||
      (type === "Email & SMS Flows" && autopilot.email) ||
      (type === "Gig SEO" && autopilot.gig) ||
      (type === "1-Click Full Campaign" && (autopilot.seo || autopilot.ads || autopilot.email));

    if (autoEnabled) {
      addAgentLog(`Auto-dispatched ${type}: ${title}`, integrations.storePlatform || "Connected Channels", "Completed");
      triggerAutomationWebhook(type, data);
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

  // CSV-vienti some-ajastimiin (Buffer, Hootsuite, Meta Business Suite)
  const downloadSocialCSV = (campaignName: string, posts: { platform: string; text: string; hashtags?: string }[]) => {
    const tomorrow = new Date();
    const rows = [["Date", "Time", "Platform", "Caption & Ad Copy", "Hashtags", "Link URL"]];
    posts.forEach((p, idx) => {
      const d = new Date(tomorrow);
      d.setDate(tomorrow.getDate() + idx + 1);
      const dateStr = d.toISOString().split("T")[0];
      const safeText = `"${(p.text || "").replace(/"/g, '""')}"`;
      const safeTags = `"${(p.hashtags || "").replace(/"/g, '""')}"`;
      rows.push([dateStr, "10:00", p.platform, safeText, safeTags, integrations.storeUrl || "https://yourstore.com"]);
    });
    const csvContent = "data:text/csv;charset=utf-8," + rows.map((r) => r.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${campaignName.replace(/\s+/g, "_")}_Social_Schedule.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addAgentLog(`Exported Social Scheduler CSV for "${campaignName}"`, "Buffer / Meta / TikTok", "Completed");
  };

  // --- LOMAKKEIDEN TILAT ---
  const [campaignForm, setCampaignForm] = useState({ url: "", product: "", offer: "", audience: "" });
  const [campaignResult, setCampaignResult] = useState<any>(null);

  const [seoForm, setSeoForm] = useState({ url: "", keyword: "", pageType: "Product Page", brand: "", content: "" });
  const [seoResult, setSeoResult] = useState<any>(null);

  const [gigForm, setGigForm] = useState({ service: "", audience: "", usp: "", draft: "" });
  const [gigResult, setGigResult] = useState<any>(null);

  const [adsForm, setAdsForm] = useState({
    product: "",
    productUrl: "",
    channel: "Meta + TikTok Shop Full Bundle",
    audience: "",
    offer: "",
  });
  const [adsResult, setAdsResult] = useState<any>(null);

  const [emailForm, setEmailForm] = useState({
    store: "",
    platform: "Universal (All Email Platforms)",
    flow: "Abandoned Cart Flow (3 Emails)",
    products: "",
    offer: "",
  });
  const [emailResult, setEmailResult] = useState<any>(null);

  // AI Agent Audit -tila
  const [auditUrl, setAuditUrl] = useState("");
  const [auditResult, setAuditResult] = useState<any>(null);
  const callAI = async (prompt: string) => {
    if (!checkUsageLimit()) return null;
    setLoading(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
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

  const handleSendEmailNow = async (subject: string, body: string, index: number, customTo?: string) => {
    const targetTo = customTo || recipientEmail;
    if (!targetTo) {
      alert("Syötä ensin vastaanottajan sähköpostiosoite!");
      return;
    }
    setSendingIndex(index);
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: targetTo,
          subject,
          body,
          provider: integrations.emailProvider,
          senderEmail: integrations.senderEmail,
          emailKey: integrations.emailKey,
        }),
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      alert(`Sähköposti lähetetty onnistuneesti (${json.method}) osoitteeseen ${targetTo}!`);
      addAgentLog(`Sent email "${subject}" to ${targetTo}`, json.method, "Completed");
    } catch (err: any) {
      alert("Lähetysvirhe: " + err.message);
    } finally {
      setSendingIndex(null);
    }
  };

  // 1-Click Full Campaign Generator
  const handleGenerateFullCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUrl = campaignForm.url || integrations.storeUrl;
    const prompt = `You are an elite full-stack e-commerce marketing director. Generate a COMPLETE multi-channel marketing campaign from this single product/store input in English. Return ONLY pure JSON:
    Inputs: Store/Product URL: ${targetUrl}, Product Name: ${campaignForm.product}, Offer: ${campaignForm.offer}, Target Audience: ${campaignForm.audience}.
    JSON format:
    {
      "seo": {
        "meta_title": "50-60 char click-worthy SEO title",
        "meta_description": "140-155 char persuasive SEO description",
        "h1": "Optimized H1 heading"
      },
      "meta_ad": {
        "primary_text": "High-converting Facebook & Instagram ad copy",
        "headline": "Punchy headline under 40 chars",
        "link_description": "Under 30 chars"
      },
      "tiktok": {
        "hook": "0-3s viral visual & spoken hook",
        "script": "15-20s TikTok video script",
        "hashtags": "#tag1 #tag2 #tag3 #tag4 #tag5"
      },
      "emails": [
        {"step": "Email 1 (Instant / 1h)", "subject": "Subject <50 chars", "body": "Persuasive email body with {{ first_name }}"},
        {"step": "Email 2 (24h Reminder)", "subject": "Subject <50 chars", "body": "Benefit & social proof email body"},
        {"step": "Email 3 (48h Last Chance)", "subject": "Subject <50 chars", "body": "Urgency offer email body"}
      ]
    }`;
    const res = await callAI(prompt);
    if (res) {
      setCampaignResult(res);
      saveAsset("1-Click Full Campaign", campaignForm.product || targetUrl, res);
    }
  };

  // AI Agent Weekly Growth Audit
  const handleRunGrowthAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = auditUrl || integrations.storeUrl;
    if (!target) {
      alert("Syötä verkkokaupan tai sivuston URL-osoite!");
      return;
    }
    const prompt = `You are an AI Growth & Competitor Strategist. Analyze this e-commerce store URL (${target}, platform: ${integrations.storePlatform}) and create a Weekly Growth Audit & 3-Campaign Action Plan in English. Return ONLY pure JSON:
    {
      "seo_gaps": ["3 specific SEO & conversion improvements for this store"],
      "competitor_angle": "How to beat competitors in this niche with better hooks & offers",
      "weekly_campaigns": [
        {"day": "Monday", "channel": "SEO & Google", "idea": "Actionable SEO update", "ready_copy": "Ready-to-use title/meta snippet"},
        {"day": "Wednesday", "channel": "TikTok & Instagram", "idea": "Viral product angle", "ready_copy": "Ready-to-post social caption & hook"},
        {"day": "Friday", "channel": "Email Marketing", "idea": "Weekend conversion blast", "ready_copy": "Ready-to-send email subject & body"}
      ]
    }`;
    const res = await callAI(prompt);
    if (res) {
      setAuditResult(res);
      saveAsset("Weekly Growth Audit", target, res);
      addAgentLog(`Completed Weekly Growth Audit for ${target}`, "AI Growth Agent", "Completed");
    }
  };

  const handleGenerateSEO = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUrl = seoForm.url || integrations.storeUrl;
    const prompt = `You are an expert On-Page SEO specialist for e-commerce stores (${integrations.storePlatform}). Generate SEO meta tags in English. Return ONLY pure JSON:
    Input: Store URL: ${targetUrl}, Focus Keyword: ${seoForm.keyword}, Page Type: ${seoForm.pageType}, Brand: ${seoForm.brand}, Notes: ${seoForm.content}.
    JSON format:
    {
      "meta_titles": ["3 titles strictly 50-60 chars"],
      "meta_descriptions": ["3 descriptions strictly 140-155 chars"],
      "h1": "H1 heading",
      "slug": "/url-slug",
      "keywords": ["6 supporting keywords"]
    }`;
    const res = await callAI(prompt);
    if (res) {
      setSeoResult(res);
      saveAsset("SEO Meta Tags", seoForm.keyword, res);
    }
  };

  const handleGenerateGig = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = `You are a Fiverr & Legiit SEO expert. Generate a high-converting gig package in English. Return ONLY pure JSON:
    Input: Service: ${gigForm.service}, Audience: ${gigForm.audience}, USPs: ${gigForm.usp}, Draft: ${gigForm.draft}.
    JSON format:
    {
      "titles": ["3 titles starting with 'I will' strictly under 80 chars"],
      "tags": ["5 search tags strictly under 20 chars each"],
      "description": "persuasive gig description 850-1150 chars"
    }`;
    const res = await callAI(prompt);
    if (res) {
      setGigResult(res);
      saveAsset("Gig SEO", gigForm.service, res);
    }
  };

  const handleGenerateAds = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = `You are a direct-response Meta Ads & TikTok Shop viral copywriter. Generate high-converting ad copy & TikTok video script in English. Return ONLY pure JSON:
    Input: Product: ${adsForm.product}, Product URL: ${adsForm.productUrl || integrations.storeUrl}, Focus: ${adsForm.channel}, Audience: ${adsForm.audience}, Offer: ${adsForm.offer}.
    JSON format:
    {
      "primary_texts": [
        {"angle": "1. Short Mobile Hook (<125 chars)", "text": "ad copy"},
        {"angle": "2. Benefit-Driven Direct Response", "text": "ad copy"},
        {"angle": "3. Social Proof / Story", "text": "ad copy"}
      ],
      "headlines": ["5 headlines strictly under 40 chars"],
      "link_descriptions": ["3 descriptions strictly under 30 chars"],
      "tiktok_script": {
        "hook_0_3s": "Scroll-stopping visual & spoken hook for first 3 seconds",
        "body_script": "15-25 second demonstration & benefit script",
        "cta_outro": "Strong TikTok Shop / Link-in-bio call to action",
        "tiktok_shop_title": "SEO-optimized TikTok Shop product listing title",
        "hashtags": ["#hashtag1", "#hashtag2", "#hashtag3", "#hashtag4", "#hashtag5"]
      },
      "cta": "Shop Now"
    }`;
    const res = await callAI(prompt);
    if (res) {
      setAdsResult(res);
      saveAsset("Meta & TikTok Ads", adsForm.product, res);
    }
  };

  const handleGenerateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = `You are an e-commerce email & SMS retention copywriter. Generate a 3-email sequence + 2 SMS messages compatible with ${emailForm.platform} in English. Return ONLY pure JSON:
    Input: Store: ${emailForm.store}, Flow: ${emailForm.flow}, Products: ${emailForm.products}, Offer: ${emailForm.offer}.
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
      saveAsset("Email & SMS Flows", `${emailForm.store} - ${emailForm.flow}`, res);
    }
  };

  const navItems = [
    {
      group: "OVERVIEW",
      items: [
        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { id: "campaign", label: "1-Click Full Campaign", icon: Rocket },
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
        { id: "library", label: "Asset Library", icon: FolderOpen },
        { id: "agent", label: "AI Agent & Growth Audit", icon: Bot, proOnly: true },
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
                Unlock unlimited 1-Click Campaigns, CSV Social Exports, Direct Email Dispatch, and AI Growth Audits.
              </p>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700 bg-slate-50 p-4 rounded-2xl">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> Unlimited 1-Click Full Campaigns (SEO + Ads + Emails)
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> Social Media Scheduler CSV Exports (Buffer / Meta / TikTok)
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> AI Agent Store Audits & Direct Email Dispatch
              </li>
            </ul>
            <a
              href={STRIPE_PAYMENT_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center bg-[#062822] hover:bg-emerald-900 text-white font-semibold py-3.5 rounded-xl transition-all"
            >
              Unlock Unlimited Pro — $19/month →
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
          <div>
            <div className="font-bold text-base leading-tight text-slate-900">MarketFlow</div>
            <div className="text-[10px] tracking-widest text-emerald-600 font-semibold">AI STUDIO</div>
          </div>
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
                <div className="text-[11px] font-semibold tracking-wider text-slate-400 mb-2 px-3">
                  {section.group}
                </div>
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

        {/* PLAN STATUS CARD */}
        <div className="mt-8 bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">{isPro ? "PRO PLAN ACTIVE" : "FREE TRIAL"}</span>
            {isPro && <Crown className="w-4 h-4 text-emerald-600" />}
          </div>
          {!isPro ? (
            <>
              <div className="text-xs text-slate-500">
                {remainingFree} of {FREE_LIMIT} free generations left
              </div>
              <button
                onClick={() => setShowPaywall(true)}
                className="w-full bg-[#062822] hover:bg-emerald-900 text-white text-xs font-semibold py-2 rounded-xl transition-all"
              >
                Upgrade to Pro
              </button>
            </>
          ) : (
            <div className="text-xs text-emerald-700">Unlimited AI & Autopilot unlocked</div>
          )}
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-5 md:p-10 max-w-6xl mx-auto w-full">
        {/* 1. DASHBOARD */}
        {activeTab === "dashboard" && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold tracking-wider text-emerald-600 uppercase mb-1">
                  WELCOME BACK
                </div>
                <h1 className="text-3xl md:text-4xl font-serif text-slate-900 mb-2">Workspace overview</h1>
                <p className="text-slate-500 text-sm md:text-base">
                  Everything you generated, scheduled and published in one place.
                </p>
              </div>
              <button
                onClick={() => setActiveTab("campaign")}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 self-start shadow-xs"
              >
                <Rocket className="w-4 h-4 text-emerald-400" /> 1-Click Full Campaign
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-gradient-to-br from-white to-emerald-50/40 border border-slate-200/80 rounded-2xl p-6 shadow-xs">
                <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase mb-2">
                  ASSETS GENERATED
                </div>
                <div className="text-4xl font-serif text-slate-900 mb-1">{assets.length}</div>
                <div className="text-xs text-slate-500 mb-5">
                  {isPro ? "Unlimited Pro generations" : `${remainingFree} free credits remaining`}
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
                  <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">AGENT ACTIONS</span>
                  <span className="text-xs text-slate-400">Autopilot</span>
                </div>
                <div className="my-6 border-b border-dashed border-slate-200"></div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-slate-400 uppercase">TOTAL</div>
                    <div className="text-3xl font-serif text-slate-900">{logs.length}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-400 uppercase">ACTIVE FLOWS</div>
                    <div className="text-3xl font-serif text-emerald-600">
                      {Object.values(autopilot).filter(Boolean).length}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold text-slate-900">Recent activity</span>
                  <span className="text-xs text-slate-400">Agent & manual</span>
                </div>
                {logs.length === 0 && assets.length === 0 ? (
                  <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs text-slate-400">
                    No activity yet. Launch a 1-Click Campaign to get started.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-36 overflow-y-auto">
                    {logs.slice(0, 3).map((l) => (
                      <div key={l.id} className="text-xs bg-emerald-50/60 border border-emerald-100 p-2.5 rounded-lg">
                        <div className="font-medium text-emerald-900">{l.action}</div>
                        <div className="text-emerald-600 text-[11px]">{l.channel} • {l.time}</div>
                      </div>
                    ))}
                    {assets.slice(0, 3).map((a) => (
                      <div key={a.id} className="text-xs bg-slate-50 p-2.5 rounded-lg flex justify-between">
                        <span className="font-medium text-slate-700 truncate">{a.title}</span>
                        <span className="text-slate-400">{a.type}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Start something new</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { id: "campaign", title: "1-Click Full Campaign", desc: "1 product URL -> SEO + Meta/TikTok Ads + 3 Emails at once.", icon: Rocket },
                  { id: "seo", title: "On-page SEO", desc: "Meta titles, descriptions & Google SERP preview.", icon: Search },
                  { id: "ads", title: "Meta & TikTok Shop ads", desc: "Ad copy, TikTok viral scripts & CSV scheduler export.", icon: Megaphone },
                  { id: "email", title: "Universal Email & SMS", desc: "3-step sequences + direct email dispatch.", icon: Mail },
                  { id: "gig", title: "Marketplace gig SEO", desc: "Fiverr & Legiit titles, tags and descriptions.", icon: Store },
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
          </div>
        )}
        {/* 1B. 1-CLICK FULL CAMPAIGN GENERATOR */}
        {activeTab === "campaign" && (
          <div className="space-y-6">
            <div>
              <div className="text-xs font-semibold tracking-wider text-emerald-600 uppercase mb-1">ALL-IN-ONE LAUNCHER</div>
              <h1 className="text-2xl font-serif text-slate-900">1-Click Full Campaign Generator</h1>
              <p className="text-sm text-slate-500">
                Enter one product URL or name—generate Google SEO, Meta Ads, TikTok Script & 3-step Email Flow simultaneously.
              </p>
            </div>
            <form onSubmit={handleGenerateFullCampaign} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product / Store URL</label>
                  <input
                    value={campaignForm.url}
                    onChange={(e) => setCampaignForm({ ...campaignForm, url: e.target.value })}
                    placeholder={integrations.storeUrl || "https://yourstore.com"}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product or Service Name *</label>
                  <input
                    required
                    value={campaignForm.product}
                    onChange={(e) => setCampaignForm({ ...campaignForm, product: e.target.value })}
                    placeholder="e.g., Nordic Peak Specialty Coffee Bundle"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Audience *</label>
                  <input
                    required
                    value={campaignForm.audience}
                    onChange={(e) => setCampaignForm({ ...campaignForm, audience: e.target.value })}
                    placeholder="e.g., Home baristas & remote workers"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Offer / Discount Code *</label>
                  <input
                    required
                    value={campaignForm.offer}
                    onChange={(e) => setCampaignForm({ ...campaignForm, offer: e.target.value })}
                    placeholder="e.g., 15% OFF with code BREW15 + Free Shipping"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <button
                disabled={loading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-3 rounded-xl text-sm font-semibold flex items-center gap-2"
              >
                <Rocket className="w-4 h-4 text-emerald-400" />
                {loading ? "Building Full Multi-Channel Campaign..." : "Launch 1-Click Full Campaign"}
              </button>
            </form>

            {campaignResult && (
              <div className="space-y-5">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      downloadSocialCSV(campaignForm.product, [
                        { platform: "Instagram & Facebook", text: campaignResult.meta_ad?.primary_text },
                        { platform: "TikTok", text: `${campaignResult.tiktok?.hook} — ${campaignResult.tiktok?.script}`, hashtags: campaignResult.tiktok?.hashtags },
                      ])
                    }
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Export Social Scheduler CSV (Buffer / Meta / TikTok)
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                    <div className="text-xs font-bold uppercase text-emerald-700">1. Google SEO Meta Tags</div>
                    <div className="text-sm font-semibold">Title: {campaignResult.seo?.meta_title}</div>
                    <div className="text-xs text-slate-600">Description: {campaignResult.seo?.meta_description}</div>
                    <div className="text-xs text-slate-500">H1: {campaignResult.seo?.h1}</div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                    <div className="text-xs font-bold uppercase text-emerald-700">2. Meta Ad (Facebook & Instagram)</div>
                    <div className="text-sm font-semibold">Headline: {campaignResult.meta_ad?.headline}</div>
                    <div className="text-xs text-slate-600 whitespace-pre-line">{campaignResult.meta_ad?.primary_text}</div>
                  </div>
                </div>

                <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-2">
                  <div className="text-xs font-bold uppercase text-emerald-400">3. TikTok Viral Script</div>
                  <div className="text-sm"><strong>Hook (0–3s):</strong> {campaignResult.tiktok?.hook}</div>
                  <div className="text-xs text-slate-300">{campaignResult.tiktok?.script}</div>
                  <div className="text-xs text-emerald-300">{campaignResult.tiktok?.hashtags}</div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                  <div className="text-xs font-bold uppercase text-emerald-700">4. 3-Step Email Sequence</div>
                  {campaignResult.emails?.map((em: any, idx: number) => (
                    <div key={idx} className="bg-slate-50 p-3.5 rounded-xl text-xs space-y-1">
                      <div className="font-bold text-slate-800">{em.step} — Subject: {em.subject}</div>
                      <div className="text-slate-600 whitespace-pre-line">{em.body}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. SEO META TAGS */}
        {activeTab === "seo" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">On-Page SEO Meta Tags</h1>
              <p className="text-sm text-slate-500">Works for Shopify, WooCommerce, Magento, Wix, MyCashflow & custom sites.</p>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Page / Store URL</label>
                  <input
                    value={seoForm.url}
                    onChange={(e) => setSeoForm({ ...seoForm, url: e.target.value })}
                    placeholder={integrations.storeUrl || "https://yourstore.com"}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand Name</label>
                  <input
                    value={seoForm.brand}
                    onChange={(e) => setSeoForm({ ...seoForm, brand: e.target.value })}
                    placeholder="e.g., Veloce Leather Co."
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Page Type</label>
                  <select
                    value={seoForm.pageType}
                    onChange={(e) => setSeoForm({ ...seoForm, pageType: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option>Product Page</option>
                    <option>Homepage</option>
                    <option>Collection / Category</option>
                    <option>Blog Article</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product / Page Description</label>
                <textarea
                  rows={3}
                  value={seoForm.content}
                  onChange={(e) => setSeoForm({ ...seoForm, content: e.target.value })}
                  placeholder="Key features, shipping perks, target audience..."
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                disabled={loading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Generating SEO..." : "Generate SEO Meta Tags"}
              </button>
            </form>

            {seoResult && (
              <div className="space-y-5">
                <div className="bg-white border border-slate-200 rounded-2xl p-6">
                  <div className="text-xs font-semibold text-slate-400 uppercase mb-3">Live Google SERP Preview</div>
                  <div className="border border-slate-200 rounded-xl p-4 max-w-xl bg-white">
                    <div className="text-xs text-slate-600 mb-1">{seoForm.url || integrations.storeUrl || `https://yourstore.com${seoResult.slug}`}</div>
                    <div className="text-lg text-[#1a0dab] font-medium leading-snug mb-1">{seoResult.meta_titles?.[0]}</div>
                    <div className="text-sm text-slate-600">{seoResult.meta_descriptions?.[0]}</div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <h3 className="font-semibold text-slate-900">Meta Titles (Target: 50–60 chars)</h3>
                  {seoResult.meta_titles?.map((t: string, i: number) => (
                    <div key={i} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl text-sm">
                      <span>
                        {t.length <= 60 ? "✅" : "⚠️"} <strong>{t}</strong>{" "}
                        <span className="text-xs text-slate-400">({t.length}/60)</span>
                      </span>
                      <button onClick={() => copyText(t, `st-${i}`)} className="text-slate-500 hover:text-emerald-600">
                        {copiedKey === `st-${i}` ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  ))}

                  <h3 className="font-semibold text-slate-900 pt-2">Meta Descriptions (Target: 140–155 chars)</h3>
                  {seoResult.meta_descriptions?.map((d: string, i: number) => (
                    <div key={i} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl text-sm gap-4">
                      <span>
                        {d.length <= 155 ? "✅" : "⚠️"} {d}{" "}
                        <span className="text-xs text-slate-400">({d.length}/155)</span>
                      </span>
                      <button onClick={() => copyText(d, `sd-${i}`)} className="text-slate-500 hover:text-emerald-600 flex-shrink-0">
                        {copiedKey === `sd-${i}` ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. GIG SEO */}
        {activeTab === "gig" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">Marketplace Gig SEO (Fiverr & Legiit)</h1>
              <p className="text-sm text-slate-500">Create high-ranking gig titles, tags under 20 chars & descriptions.</p>
            </div>
            <form onSubmit={handleGenerateGig} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Service / Niche *</label>
                  <input
                    required
                    value={gigForm.service}
                    onChange={(e) => setGigForm({ ...gigForm, service: e.target.value })}
                    placeholder="e.g., Minimalist logo design"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Audience</label>
                  <input
                    value={gigForm.audience}
                    onChange={(e) => setGigForm({ ...gigForm, audience: e.target.value })}
                    placeholder="e.g., Startups, tech brands"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unique Selling Points (USPs) *</label>
                <input
                  required
                  value={gigForm.usp}
                  onChange={(e) => setGigForm({ ...gigForm, usp: e.target.value })}
                  placeholder="e.g., 24h delivery, unlimited revisions, vector source files"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Gig Details / Draft *</label>
                <textarea
                  required
                  rows={3}
                  value={gigForm.draft}
                  onChange={(e) => setGigForm({ ...gigForm, draft: e.target.value })}
                  placeholder="Paste current gig details..."
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                disabled={loading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Optimizing Gig..." : "Generate Gig SEO Package"}
              </button>
            </form>

            {gigResult && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">Gig Titles (Max 80 chars)</h3>
                  {gigResult.titles?.map((t: string, i: number) => (
                    <div key={i} className="bg-slate-50 p-3 rounded-xl text-sm mb-2 flex justify-between">
                      <span>
                        {t.length <= 80 ? "✅" : "⚠️"} <strong>{t}</strong> ({t.length}/80)
                      </span>
                      <button onClick={() => copyText(t, `gt-${i}`)}>
                        {copiedKey === `gt-${i}` ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-400" />}
                      </button>
                    </div>
                  ))}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">Search Tags (Max 20 chars each)</h3>
                  <div className="flex flex-wrap gap-2">
                    {gigResult.tags?.map((tag: string, i: number) => (
                      <span key={i} className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-3 py-1.5 rounded-lg text-xs font-medium">
                        {tag} ({tag.length}/20)
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">Gig Description ({gigResult.description?.length}/1200 chars)</h3>
                  <textarea readOnly value={gigResult.description} rows={6} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. META & TIKTOK SHOP ADS */}
        {activeTab === "ads" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">Meta & TikTok Shop Ads Copy</h1>
              <p className="text-sm text-slate-500">Generate Facebook/Instagram ad copy + viral TikTok scripts & export CSV schedules.</p>
            </div>
            <form onSubmit={handleGenerateAds} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product or Campaign *</label>
                  <input
                    required
                    value={adsForm.product}
                    onChange={(e) => setAdsForm({ ...adsForm, product: e.target.value })}
                    placeholder="e.g., Ergonomic Standing Desk Converter"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product URL (Optional)</label>
                  <input
                    value={adsForm.productUrl}
                    onChange={(e) => setAdsForm({ ...adsForm, productUrl: e.target.value })}
                    placeholder={integrations.storeUrl || "https://yourstore.com"}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Audience *</label>
                  <input
                    required
                    value={adsForm.audience}
                    onChange={(e) => setAdsForm({ ...adsForm, audience: e.target.value })}
                    placeholder="e.g., Remote workers & developers aged 25-50"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Format</label>
                  <select
                    value={adsForm.channel}
                    onChange={(e) => setAdsForm({ ...adsForm, channel: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option>Meta + TikTok Shop Full Bundle</option>
                    <option>TikTok Viral Video & Shop Focus</option>
                    <option>Facebook & Instagram Feed Ads</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Offer, Discount & Key Benefits *</label>
                <textarea
                  required
                  rows={3}
                  value={adsForm.offer}
                  onChange={(e) => setAdsForm({ ...adsForm, offer: e.target.value })}
                  placeholder="e.g., 25% OFF with code WORK25, free shipping, 30-day risk-free trial..."
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                disabled={loading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Writing Meta & TikTok Ads..." : "Generate Meta & TikTok Ads"}
              </button>
            </form>

            {adsResult && (
              <div className="space-y-6">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      downloadSocialCSV(adsForm.product, [
                        ...(adsResult.primary_texts || []).map((pt: any) => ({ platform: "Instagram & Facebook", text: pt.text })),
                        {
                          platform: "TikTok",
                          text: `${adsResult.tiktok_script?.hook_0_3s} ${adsResult.tiktok_script?.body_script}`,
                          hashtags: adsResult.tiktok_script?.hashtags?.join(" "),
                        },
                      ])
                    }
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Export CSV for Social Schedulers (Buffer / Meta / TikTok)
                  </button>
                </div>

                {adsResult.tiktok_script && (
                  <div className="bg-gradient-to-br from-slate-900 to-[#062822] text-white rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                        <Video className="w-4 h-4" /> TikTok Viral Script & TikTok Shop Copy
                      </span>
                      <button
                        onClick={() =>
                          copyText(
                            `Hook: ${adsResult.tiktok_script.hook_0_3s}\n\nScript: ${adsResult.tiktok_script.body_script}\n\nCTA: ${adsResult.tiktok_script.cta_outro}\n\nHashtags: ${adsResult.tiktok_script.hashtags?.join(" ")}`,
                            "tt-script"
                          )
                        }
                        className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg flex items-center gap-1"
                      >
                        {copiedKey === "tt-script" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />} Copy TikTok Script
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div className="bg-white/10 p-3.5 rounded-xl">
                        <div className="text-[11px] text-emerald-300 font-semibold uppercase mb-1">0–3s Visual & Spoken Hook</div>
                        <p>{adsResult.tiktok_script.hook_0_3s}</p>
                      </div>
                      <div className="bg-white/10 p-3.5 rounded-xl">
                        <div className="text-[11px] text-emerald-300 font-semibold uppercase mb-1">Video Body Script</div>
                        <p>{adsResult.tiktok_script.body_script}</p>
                      </div>
                      <div className="bg-white/10 p-3.5 rounded-xl">
                        <div className="text-[11px] text-emerald-300 font-semibold uppercase mb-1">CTA & TikTok Shop Listing</div>
                        <p className="mb-2">{adsResult.tiktok_script.cta_outro}</p>
                        <div className="text-xs text-slate-300">Shop Title: {adsResult.tiktok_script.tiktok_shop_title}</div>
                      </div>
                    </div>
                    <div className="text-xs text-emerald-300">{adsResult.tiktok_script.hashtags?.join(" ")}</div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-slate-900">Meta Primary Texts (Facebook & Instagram)</h3>
                    {adsResult.primary_texts?.map((pt: any, i: number) => (
                      <div key={i} className="bg-slate-50 p-3.5 rounded-xl space-y-1">
                        <div className="text-xs font-semibold text-emerald-700">{pt.angle}</div>
                        <p className="text-sm text-slate-700 whitespace-pre-line">{pt.text}</p>
                      </div>
                    ))}
                    <h3 className="font-semibold text-slate-900 pt-2">Headlines (&lt;40 chars)</h3>
                    {adsResult.headlines?.map((h: string, i: number) => (
                      <div key={i} className="text-sm bg-slate-50 px-3 py-2 rounded-lg flex justify-between">
                        <span>✅ {h} ({h.length}/40)</span>
                        <button onClick={() => copyText(h, `ah-${i}`)}>
                          {copiedKey === `ah-${i}` ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-400" />}
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <div className="text-xs font-semibold text-slate-400 uppercase mb-3">Live Feed Ad Preview</div>
                    <div className="border border-slate-200 rounded-xl overflow-hidden max-w-sm mx-auto">
                      <div className="p-3 flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-xs">
                          {adsForm.product.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs font-bold">{adsForm.product}</div>
                          <div className="text-[10px] text-slate-400">Sponsored · Instagram & Facebook</div>
                        </div>
                      </div>
                      <div className="px-3 pb-3 text-xs text-slate-700 whitespace-pre-line">
                        {adsResult.primary_texts?.[0]?.text}
                      </div>
                      <div className="bg-slate-100 h-40 flex items-center justify-center text-xs text-slate-400">
                        [ Product Image / UGC Video ]
                      </div>
                      <div className="p-3 bg-slate-50 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold">{adsResult.headlines?.[0]}</div>
                          <div className="text-[11px] text-slate-500">{adsResult.link_descriptions?.[0]}</div>
                        </div>
                        <span className="bg-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold">{adsResult.cta || "Shop Now"}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        {/* 5. UNIVERSAL EMAIL & SMS FLOWS */}
        {activeTab === "email" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">Universal Email & SMS Flows</h1>
              <p className="text-sm text-slate-500">Works for Klaviyo, Mailchimp, ActiveCampaign, Shopify Email, Brevo & any SMTP.</p>
            </div>
            <form onSubmit={handleGenerateEmail} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand / Store Name *</label>
                  <input
                    required
                    value={emailForm.store}
                    onChange={(e) => setEmailForm({ ...emailForm, store: e.target.value })}
                    placeholder="e.g., Nordic Peak Coffee"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Platform</label>
                  <select
                    value={emailForm.platform}
                    onChange={(e) => setEmailForm({ ...emailForm, platform: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option>Universal (All Email Platforms)</option>
                    <option>Klaviyo</option>
                    <option>Mailchimp</option>
                    <option>ActiveCampaign</option>
                    <option>Shopify Email</option>
                    <option>Brevo / SendGrid / SMTP</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sequence / Flow Type</label>
                  <select
                    value={emailForm.flow}
                    onChange={(e) => setEmailForm({ ...emailForm, flow: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option>Abandoned Cart Flow (3 Emails)</option>
                    <option>Welcome Series (3 Emails)</option>
                    <option>Post-Purchase Upsell (3 Emails)</option>
                    <option>Customer Win-Back (3 Emails)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Products & Audience *</label>
                  <input
                    required
                    value={emailForm.products}
                    onChange={(e) => setEmailForm({ ...emailForm, products: e.target.value })}
                    placeholder="e.g., Specialty coffee beans for home baristas"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Offer / Discount Code</label>
                  <input
                    value={emailForm.offer}
                    onChange={(e) => setEmailForm({ ...emailForm, offer: e.target.value })}
                    placeholder="e.g., 15% OFF with code BREW15"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <button
                disabled={loading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Generating Sequence..." : "Generate Email & SMS Sequence"}
              </button>
            </form>

            {emailResult && (
              <div className="space-y-4">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="text-xs font-semibold text-emerald-900 flex-shrink-0">
                    Direct Dispatch (Recipient Email):
                  </div>
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="customer@example.com"
                    className="flex-1 bg-white border border-emerald-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>

                {emailResult.emails?.map((em: any, i: number) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {em.step} <span className="text-xs font-normal text-emerald-600">({em.delay})</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => copyText(`Subject: ${em.subject}\n\n${em.body}`, `em-${i}`)}
                          className="text-xs flex items-center gap-1 text-slate-500 hover:text-emerald-600"
                        >
                          {copiedKey === `em-${i}` ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} Copy
                        </button>
                        <button
                          disabled={sendingIndex === i}
                          onClick={() => handleSendEmailNow(em.subject, em.body, i)}
                          className="bg-[#062822] hover:bg-emerald-900 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg flex items-center gap-1.5"
                        >
                          <Mail className="w-3.5 h-3.5 text-emerald-400" />
                          {sendingIndex === i ? "Sending..." : "Send Email Now"}
                        </button>
                      </div>
                    </div>
                    <div className="text-sm font-medium text-slate-800">Subject: {em.subject}</div>
                    <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-700 whitespace-pre-line">{em.body}</div>
                  </div>
                ))}
                <div className="bg-white border border-slate-200 rounded-2xl p-6">
                  <h3 className="font-semibold text-slate-900 mb-2">Matching SMS Messages (&lt;160 chars)</h3>
                  {emailResult.sms?.map((s: string, i: number) => (
                    <div key={i} className="text-sm bg-emerald-50/60 p-3 rounded-xl mb-2">
                      ✅ <strong>SMS {i + 1}</strong> ({s.length}/160): {s}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 6. ASSET LIBRARY */}
        {activeTab === "library" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-serif text-slate-900">Asset Library</h1>
                <p className="text-sm text-slate-500">All generated SEO, Ads, Full Campaigns & Email flows saved locally.</p>
              </div>
              {assets.length > 0 && (
                <button
                  onClick={() => {
                    setAssets([]);
                    localStorage.removeItem("mf_assets");
                  }}
                  className="text-xs text-red-600 flex items-center gap-1 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear All
                </button>
              )}
            </div>

            {assets.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-400">
                Your asset library is empty. Generate your first Full Campaign, SEO, Ad, or Email sequence!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assets.map((asset) => (
                  <div key={asset.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                        {asset.type}
                      </span>
                      <span className="text-xs text-slate-400">{asset.createdAt}</span>
                    </div>
                    <div className="font-semibold text-slate-900">{asset.title}</div>
                    <button
                      onClick={() => copyText(JSON.stringify(asset.data, null, 2), asset.id)}
                      className="text-xs text-emerald-700 font-medium flex items-center gap-1 hover:underline"
                    >
                      {copiedKey === asset.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Full JSON / Text
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 7. AI AGENT, AUTOPILOT & WEEKLY GROWTH AUDIT */}
        {activeTab === "agent" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-serif text-slate-900">AI Agent & Growth Autopilot</h1>
                <p className="text-sm text-slate-500">
                  Run weekly store & competitor audits, automate SEO, Email sequences & social publishing.
                </p>
              </div>
              <button
                onClick={async () => {
                  const targetStore = integrations.storeUrl || seoForm.url || "https://yourstore.com";
                  const auditPrompt = `You are an E-Commerce Growth & Competitor Strategist. Analyze this store (${targetStore}) and generate a Weekly Growth Audit in English. Return ONLY pure JSON:
                  {
                    "competitor_gaps": ["3 specific SEO or ad hooks competitors are missing"],
                    "weekly_campaigns": ["3 ready-to-launch campaign ideas for this week"],
                    "priority_fix": "1 highest-impact conversion improvement for the store"
                  }`;
                  const res = await callAI(auditPrompt);
                  if (res) {
                    setAuditResult(res);
                    addAgentLog(`Weekly Growth & Competitor Audit completed for ${targetStore}`, "AI Growth Agent", "Completed");
                    triggerAutomationWebhook("WEEKLY_GROWTH_AUDIT", res);
                  }
                }}
                disabled={loading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 self-start"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                {loading ? "Running Store Audit..." : "Run Weekly Growth & Competitor Audit"}
              </button>
            </div>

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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  key: "seo",
                  title: "E-Commerce SEO Autopilot",
                  desc: "Automatically pushes generated Meta Tags to your connected store via API/Webhook.",
                },
                {
                  key: "email",
                  title: "Universal Email & SMS Autopilot",
                  desc: "Automatically dispatches generated email sequences via your connected SMTP/Email provider.",
                },
                {
                  key: "ads",
                  title: "TikTok Shop & Instagram Autopilot",
                  desc: "Automatically sends viral scripts, captions & product listings to TikTok Shop & Instagram.",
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
                        addAgentLog(`${item.title} turned ${!enabled ? "ON" : "OFF"}`, "System");
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex-shrink-0 ${
                        enabled ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {enabled ? "ON" : "OFF"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h3 className="font-semibold text-slate-900 mb-4">Agent Activity Log</h3>
              {logs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-xl">
                  No agent actions recorded yet. Run a Weekly Growth Audit or toggle an autopilot switch above.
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

        {/* 8. INTEGRATIONS */}
        {activeTab === "integrations" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">Channel & Store Integrations</h1>
              <p className="text-sm text-slate-500">
                Connect any e-commerce platform, TikTok Shop, Instagram, Email provider, and TikTok Pixel.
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
                    <option>MyCashflow / Vilkas / Custom Store</option>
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
                  <ShoppingBag className="w-4 h-4 text-emerald-600" /> TikTok Business, TikTok Shop & Tracking Pixel
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    value={integrations.tiktokHandle}
                    onChange={(e) => setIntegrations({ ...integrations, tiktokHandle: e.target.value })}
                    placeholder="TikTok Business Username (@brand)"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    value={integrations.tiktokShopId}
                    onChange={(e) => setIntegrations({ ...integrations, tiktokShopId: e.target.value })}
                    placeholder="TikTok Shop Seller ID"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="password"
                    value={integrations.tiktokToken}
                    onChange={(e) => setIntegrations({ ...integrations, tiktokToken: e.target.value })}
                    placeholder="TikTok Business API Access Token"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    value={integrations.tiktokPixelId}
                    onChange={(e) => setIntegrations({ ...integrations, tiktokPixelId: e.target.value })}
                    placeholder="TikTok Pixel ID (for Ad Conversion Tracking)"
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
                  <Camera className="w-4 h-4 text-emerald-600" /> Instagram & Make.com / Zapier Automation Webhook
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    value={integrations.instagramId}
                    onChange={(e) => setIntegrations({ ...integrations, instagramId: e.target.value })}
                    placeholder="Instagram Business Handle / ID"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="password"
                    value={integrations.instagramToken}
                    onChange={(e) => setIntegrations({ ...integrations, instagramToken: e.target.value })}
                    placeholder="Meta Graph API Token"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    value={integrations.makeWebhook}
                    onChange={(e) => setIntegrations({ ...integrations, makeWebhook: e.target.value })}
                    placeholder="Make / Zapier Webhook URL"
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
