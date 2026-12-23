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
  LogOut,
  UserCheck,
  Palette,
  Image as ImageIcon,
  Download,
  Share2,
  Send,
} from "lucide-react";

type TabType =
  | "dashboard"
  | "brand"
  | "campaign"
  | "social"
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
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [isPro, setIsPro] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  const [brandProfile, setBrandProfile] = useState({
    brand_name: "",
    store_url: "",
    target_audience: "",
    brand_tone: "Direct, persuasive & professional",
    usp_summary: "",
  });
  const [brandSavedNotice, setBrandSavedNotice] = useState(false);

  const [assets, setAssets] = useState<SavedAsset[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [autopilot, setAutopilot] = useState({
    urlCampaign: false,
    socialPosts: false,
    seo: false,
    ads: false,
    email: false,
    gig: false,
  });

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
    twitterHandle: "",
    twitterToken: "",
    linkedinProfile: "",
    linkedinToken: "",
    makeWebhook: "",
  });
  const [savedNotice, setSavedNotice] = useState(false);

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
    if (savedI) setIntegrations((prev) => ({ ...prev, ...JSON.parse(savedI) }));
    if (savedP) setAutopilot((prev) => ({ ...prev, ...JSON.parse(savedP) }));
    if (savedL) setLogs(JSON.parse(savedL));

    return () => listener.subscription.unsubscribe();
  }, []);

  const loadUserData = async (currentUser: any) => {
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
      .update({ ...brandProfile, updated_at: new Date().toISOString() })
      .eq("id", user.id);
    setLoading(false);
    if (!error) {
      setBrandSavedNotice(true);
      setTimeout(() => setBrandSavedNotice(false), 2500);
    }
  };

  const triggerAutomationWebhook = async (eventType: string, payload: any) => {
    if (!integrations.makeWebhook) return;
    try {
      await fetch(integrations.makeWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: eventType,
          brand: brandProfile.brand_name,
          storeUrl: brandProfile.store_url || integrations.storeUrl,
          twitterHandle: integrations.twitterHandle,
          linkedinProfile: integrations.linkedinProfile,
          tiktokHandle: integrations.tiktokHandle,
          instagramId: integrations.instagramId,
          payload,
          timestamp: new Date().toISOString(),
        }),
      });
    } catch {
      // Webhook-virhe ei kaada sovellusta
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
      setAssets((prev) => [inserted, ...prev]);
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
    setLogs((prev) => {
      const updated = [newLog, ...prev];
      localStorage.setItem("mf_logs", JSON.stringify(updated));
      return updated;
    });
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
  // UUSIEN OMINAISUUKSIEN TILAT
  // 1. URL Campaign & Nano Banana Banner Studio
  const [campaignForm, setCampaignForm] = useState({ pageUrl: "", offer: "", bannerStyle: "Modern clean e-commerce product banner" });
  const [campaignResult, setCampaignResult] = useState<any>(null);
  const [bannerVariants, setBannerVariants] = useState<any[]>([]);


  // 2. X (Twitter) & LinkedIn Studio
  const [socialForm, setSocialForm] = useState({ topicOrUrl: "", goal: "Drive traffic & sales", tone: "Authoritative & engaging" });
  const [socialResult, setSocialResult] = useState<any>(null);

  // Perinteiset työkalut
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
    recipientList: "",
  });
  const [emailResult, setEmailResult] = useState<any>(null);
  const [sendingIndex, setSendingIndex] = useState<number | null>(null);
  const [auditResult, setAuditResult] = useState<any>(null);

  const brandContextPrompt = brandProfile.brand_name
    ? `BRAND IDENTITY: Brand Name: ${brandProfile.brand_name}, Store URL: ${brandProfile.store_url}, Target Audience: ${brandProfile.target_audience}, Brand Tone: ${brandProfile.brand_tone}, USPs: ${brandProfile.usp_summary}.`
    : "";

  const callAI = async (prompt: string, scrapeUrl?: string) => {
    if (!checkUsageLimit()) return null;
    setLoading(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: `${brandContextPrompt}\n\n${prompt}`, scrapeUrl }),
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

    

  // Lataa valmis banneri (yhdistää AI-taustakuvan + otsikon + CTA-napin yhdeksi PNG-kuvaksi)
  const downloadComposedBanner = async (variant: any, index: number) => {
    const canvas = document.createElement("canvas");
    const isStory = variant.ratio === "9:16";
    const isWide = variant.ratio === "16:9";
    canvas.width = isWide ? 1280 : 1080;
    canvas.height = isWide ? 720 : isStory ? 1920 : 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. Taustaväri / Liukuväri (jos AI-kuvaa ei ole vielä ladattu)
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    if (index === 0) {
      grad.addColorStop(0, "#062822");
      grad.addColorStop(1, "#0f5132");
    } else if (index === 1) {
      grad.addColorStop(0, "#1e293b");
      grad.addColorStop(1, "#334155");
    } else {
      grad.addColorStop(0, "#7c2d12");
      grad.addColorStop(1, "#b45309");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Piirrä AI-kuva taustalle jos saatavilla
    if (variant.imageUrl) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = variant.imageUrl;
      });
    }

    // 3. Tumma pehmeä liukuväri alareunaan luettavuuden varmistamiseksi
    const overlay = ctx.createLinearGradient(0, canvas.height * 0.35, 0, canvas.height);
    overlay.addColorStop(0, "rgba(0,0,0,0.05)");
    overlay.addColorStop(1, "rgba(0,0,0,0.82)");
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 4. Tarjous-badge ylälaitaan
    const pad = 70;
    if (variant.badge) {
      ctx.fillStyle = "#10b981";
      ctx.fillRect(pad, pad, 340, 54);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(variant.badge.toUpperCase().slice(0, 24), pad + 24, pad + 36);
    }

    // 5. Otsikko ja alateksti
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${isWide ? 56 : 64}px sans-serif`;
    const words = (variant.headline || "").split(" ");
    let line = "";
    let y = canvas.height - (isStory ? 440 : 320);
    for (const word of words) {
      const testLine = line + word + " ";
      if (ctx.measureText(testLine).width > canvas.width - pad * 2) {
        ctx.fillText(line, pad, y);
        line = word + " ";
        y += isWide ? 66 : 74;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, pad, y);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "32px sans-serif";
    ctx.fillText((variant.subtext || "").slice(0, 58), pad, y + 60);

    // 6. CTA-painike alareunaan
    const btnY = canvas.height - 140;
    ctx.fillStyle = "#10b981";
    ctx.fillRect(pad, btnY, 300, 72);
    ctx.fillStyle = "#062822";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(variant.cta || "SHOP NOW →", pad + 38, btnY + 46);

    // Lataa tiedosto
    const link = document.createElement("a");
    link.download = `marketflow-banner-${index + 1}-${variant.ratio.replace(":", "x")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  // 1. URL CAMPAIGN + 3 NANO BANANA BANNERIA
  const handleGenerateUrlCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUrl = campaignForm.pageUrl || brandProfile.store_url || integrations.storeUrl;
    if (!targetUrl) {
      alert("Syötä ensin verkkokaupan tai tuotesivun URL-osoite!");
      return;
    }
    setBannerVariants([]);

    const prompt = `Analyze the scraped webpage content from ${targetUrl} and create a complete multi-format ad banner suite & campaign in English. Return ONLY pure JSON with zero placeholders:
    Offer/Promo: ${campaignForm.offer || "Limited Time Special Offer"}.
    JSON format:
    {
      "campaign_title": "Short campaign name",
      "banners": [
        {
          "format_name": "Instagram & Facebook Feed (1:1)",
          "ratio": "1:1",
          "theme": "emerald",
          "badge": "NEW ARRIVAL",
          "headline": "Punchy headline max 6 words",
          "subtext": "Clear benefit subtext max 10 words",
          "cta": "SHOP NOW",
          "image_prompt": "Clean bright studio product photography for this e-commerce item, minimalist modern aesthetic, soft natural lighting, no text"
        },
        {
          "format_name": "Store Hero & Display Banner (16:9)",
          "ratio": "16:9",
          "theme": "warm",
          "badge": "BESTSELLER",
          "headline": "Benefit-driven hero headline max 7 words",
          "subtext": "Compelling reason to buy today max 11 words",
          "cta": "EXPLORE COLLECTION",
          "image_prompt": "Warm lifestyle e-commerce photography showing this product in real daily use, sunlit modern interior, high resolution, no text"
        },
        {
          "format_name": "TikTok & Reels Story Ad (9:16)",
          "ratio": "9:16",
          "theme": "bold",
          "badge": "LIMITED OFFER",
          "headline": "Scroll-stopping hook max 5 words",
          "subtext": "Urgent offer subtext max 9 words",
          "cta": "CLAIM OFFER",
          "image_prompt": "Vibrant energetic vertical commercial product showcase with dynamic shadows and colorful studio backdrop, no text"
        }
      ],
      "ad_copy": "Ready-to-publish Facebook & Instagram primary ad text including direct link ${targetUrl}",
      "seo_title": "Optimized SEO Meta Title (50-60 chars)",
      "seo_description": "Optimized SEO Meta Description (140-155 chars)"
    }`;

    const res = await callAI(prompt, targetUrl);
    if (res && res.banners) {
      setCampaignResult(res);
      setBannerVariants(res.banners);
      await saveAsset("URL Campaign & 3 Banners", res.campaign_title || targetUrl, res);

      if (autopilot.urlCampaign) {
        addAgentLog(`Auto-renewed 3-banner URL campaign for ${targetUrl}`, "URL Campaign Autopilot", "Completed");
        triggerAutomationWebhook("URL_CAMPAIGN_RENEWED", { targetUrl, campaign: res });
      }

      // Generoi kaikki 3 Nano Banana -taustakuvaa rinnakkain
      setImageLoading(true);
      try {
        const updatedBanners = await Promise.all(
          res.banners.map(async (b: any) => {
            try {
              const imgRes = await fetch("/api/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "generate_image",
                  aspectRatio: b.ratio,
                  prompt: `${campaignForm.bannerStyle}. ${b.image_prompt}`,
                }),
              });
              const imgJson = await imgRes.json();
              return { ...b, imageUrl: imgJson.imageUrl || null };
            } catch {
              return b;
            }
          })
        );
        setBannerVariants(updatedBanners);
      } finally {
        setImageLoading(false);
      }
    }
  };


  // 2. X (TWITTER) & LINKEDIN GENEROINTI
  const handleGenerateSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    const isUrl = socialForm.topicOrUrl.startsWith("http");
    const storeLink = isUrl ? socialForm.topicOrUrl : brandProfile.store_url || integrations.storeUrl || "";
    const prompt = `Create ready-to-publish X (Twitter) and LinkedIn posts in English. NEVER use placeholders or brackets. Include the real link ${storeLink} naturally where helpful. Return ONLY pure JSON:
    Topic/URL: ${socialForm.topicOrUrl}, Goal: ${socialForm.goal}, Tone: ${socialForm.tone}.
    JSON format:
    {
      "twitter_post": "Single high-engagement X/Twitter post under 270 characters",
      "twitter_thread": ["Tweet 1 hook", "Tweet 2 value/insight", "Tweet 3 clear call to action with link"],
      "linkedin_post": "Complete, formatted LinkedIn post (120-220 words) with strong hook, bullet points, and call to action"
    }`;

    const res = await callAI(prompt, isUrl ? socialForm.topicOrUrl : undefined);
    if (res) {
      setSocialResult(res);
      await saveAsset("X & LinkedIn Posts", socialForm.topicOrUrl.slice(0, 45), res);

      if (autopilot.socialPosts) {
        addAgentLog(`Auto-dispatched X & LinkedIn posts for "${socialForm.topicOrUrl.slice(0, 30)}"`, "X & LinkedIn Autopilot", "Completed");
        triggerAutomationWebhook("SOCIAL_POSTS_PUBLISHED", res);
      }
    }
  };

  // 3. MASSASÄHKÖPOSTILÄHETYS YHDESTÄ NAPISTA
  const handleBulkSendEmail = async (subject: string, body: string, index: number) => {
    const rawList = emailForm.recipientList
      .split(/[\n,;]+/)
      .map((e) => e.trim())
      .filter((e) => e.includes("@"));

    if (rawList.length === 0) {
      alert("Syötä ensin vähintään yksi sähköpostiosoite yläpuolella olevaan vastaanottajalistaan!");
      return;
    }

    setSendingIndex(index);
    let sentCount = 0;
    let lastError = "";

    for (const emailAddr of rawList) {
      try {
        const res = await fetch("/api/send-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: emailAddr,
            subject,
            body,
            provider: integrations.emailProvider,
            senderEmail: integrations.senderEmail,
            emailKey: integrations.emailKey,
          }),
        });
        const json = await res.json();
        if (json.error) throw new Error(json.error);
        sentCount++;
      } catch (err: any) {
        lastError = err.message;
      }
    }

    setSendingIndex(null);
    if (sentCount > 0) {
      alert(`Valmis! Lähetetty onnistuneesti ${sentCount} / ${rawList.length} vastaanottajalle.`);
      addAgentLog(`Bulk dispatched email "${subject}" to ${sentCount} recipients`, integrations.emailProvider, "Completed");
    } else {
      alert("Lähetys epäonnistui: " + lastError);
    }
  };

  const handleGenerateSEO = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUrl = seoForm.url || brandProfile.store_url || integrations.storeUrl;
    const prompt = `Generate On-Page SEO meta tags in English. Zero placeholders. Return ONLY pure JSON:
    Input: URL: ${targetUrl}, Focus Keyword: ${seoForm.keyword}, Page Type: ${seoForm.pageType}, Notes: ${seoForm.content}.
    JSON format:
    {
      "meta_titles": ["3 titles strictly 50-60 chars"],
      "meta_descriptions": ["3 descriptions strictly 140-155 chars"],
      "h1": "H1 heading",
      "slug": "/url-slug"
    }`;
    const res = await callAI(prompt, targetUrl || undefined);
    if (res) {
      setSeoResult(res);
      await saveAsset("SEO Meta Tags", seoForm.keyword, res);
    }
  };

  const handleGenerateGig = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = `Generate a Fiverr/Legiit gig SEO package in English. Zero placeholders. Return ONLY pure JSON:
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
    const prompt = `Generate Meta Ads & TikTok Shop viral ad copy in English. Zero placeholders. Return ONLY pure JSON:
    Input: Product: ${adsForm.product}, Audience: ${adsForm.audience || brandProfile.target_audience}, Offer: ${adsForm.offer}.
    JSON format:
    {
      "primary_texts": [
        {"angle": "1. Short Hook (<125 chars)", "text": "ad copy"},
        {"angle": "2. Benefit-Driven", "text": "ad copy"},
        {"angle": "3. Social Proof", "text": "ad copy"}
      ],
      "headlines": ["5 headlines strictly under 40 chars"],
      "tiktok_script": {
        "hook_0_3s": "0-3s visual & spoken hook",
        "body_script": "15-25s product demo script",
        "cta_outro": "Call to action",
        "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4"]
      }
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
    const storeUrl = brandProfile.store_url || integrations.storeUrl || "";
    const prompt = `Generate a 3-email sequence + 2 SMS messages for ${emailForm.platform} in English.
    CRITICAL: NEVER include any placeholders, brackets, or variables like [Name], [Recipient], {{ first_name }}, or [Link]. Write natural greetings like "Hi there," and use the real store name "${storeName}" and real URL "${storeUrl}" so every email is 100% ready to send immediately without editing! Return ONLY pure JSON:
    Input: Store: ${storeName}, Flow: ${emailForm.flow}, Products: ${emailForm.products}, Offer: ${emailForm.offer}.
    JSON format:
    {
      "emails": [
        {"step": "Email 1", "delay": "1 hour", "subject": "subject <50 chars", "body": "100% finished email body ready to send", "cta": "CTA text"},
        {"step": "Email 2", "delay": "24 hours", "subject": "subject <50 chars", "body": "100% finished email body ready to send", "cta": "CTA text"},
        {"step": "Email 3", "delay": "72 hours", "subject": "subject <50 chars", "body": "100% finished email body ready to send", "cta": "CTA text"}
      ],
      "sms": ["SMS 1 under 160 chars, zero placeholders", "SMS 2 under 160 chars, zero placeholders"]
    }`;
    const res = await callAI(prompt);
    if (res) {
      setEmailResult(res);
      await saveAsset("Email & SMS Flows", `${storeName} - ${emailForm.flow}`, res);
    }
  };

  if (authLoading) {
    return <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-500">Loading MarketFlow AI Studio...</div>;
  }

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
                ? "Access your saved Brand Voice, URL Campaigns & AI Autopilot."
                : "Start with 3 free AI generations — no credit card required."}
            </p>
          </div>
          {authError && <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">{authError}</div>}
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <input
              type="email"
              required
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
            <button disabled={loading} className="w-full bg-[#062822] hover:bg-emerald-900 text-white font-semibold py-3 rounded-xl text-sm">
              {loading ? "Please wait..." : authMode === "login" ? "Sign In" : "Create Free Account"}
            </button>
          </form>
          <div className="text-center text-xs text-slate-500">
            {authMode === "login" ? (
              <>Don&apos;t have an account? <button onClick={() => setAuthMode("signup")} className="text-emerald-700 font-semibold hover:underline">Sign up free</button></>
            ) : (
              <>Already have an account? <button onClick={() => setAuthMode("login")} className="text-emerald-700 font-semibold hover:underline">Sign in</button></>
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
      group: "AI STUDIOS",
      items: [
        { id: "campaign", label: "URL Banner & Campaign", icon: ImageIcon },
        { id: "social", label: "X & LinkedIn Posts", icon: Share2 },
        { id: "ads", label: "Meta & TikTok Ads", icon: Megaphone },
        { id: "email", label: "Email & SMS Bulk", icon: Mail },
        { id: "seo", label: "SEO Meta Tags", icon: Search },
        { id: "gig", label: "Gig SEO", icon: Store },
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row font-sans">
      {/* STRIPE PAYWALL */}
      {showPaywall && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl border border-slate-200 space-y-5 relative">
            <button onClick={() => setShowPaywall(false)} className="absolute top-5 right-5 text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Crown className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-serif text-slate-900">Upgrade to MarketFlow Pro</h2>
            <p className="text-sm text-slate-500">
              Unlock unlimited AI Banner generation, URL Campaign Autopilot, X/LinkedIn automation & Bulk Email dispatch.
            </p>
            <a
              href={STRIPE_PAYMENT_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center bg-[#062822] hover:bg-emerald-900 text-white font-semibold py-3.5 rounded-xl"
            >
              Upgrade to Pro — \$19/month →
            </a>
          </div>
        </div>
      )}

      {/* MOBILE HEADER */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <span className="font-bold text-base text-slate-900">MarketFlow AI</span>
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
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#062822] flex items-center justify-center text-emerald-400">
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

          <nav className="space-y-5">
            {navItems.map((section) => (
              <div key={section.group}>
                <div className="text-[11px] font-semibold tracking-wider text-slate-400 mb-1.5 px-3">{section.group}</div>
                <div className="space-y-0.5">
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
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                          active
                            ? "bg-emerald-50/80 text-emerald-900 border border-emerald-200/80"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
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

        <div className="mt-6 space-y-3">
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">{isPro ? "PRO CLOUD PLAN" : "FREE TRIAL"}</span>
              {isPro && <Crown className="w-4 h-4 text-emerald-600" />}
            </div>
            {!isPro ? (
              <>
                <div className="text-xs text-slate-500">{remainingFree} of {FREE_LIMIT} free credits left</div>
                <button onClick={() => setShowPaywall(true)} className="w-full bg-[#062822] text-white text-xs font-semibold py-2 rounded-xl">
                  Upgrade to Pro
                </button>
              </>
            ) : (
              <div className="text-xs text-emerald-700">Unlimited Pro unlocked</div>
            )}
          </div>
          <div className="flex items-center justify-between px-2 text-xs text-slate-500">
            <span className="truncate max-w-[150px] flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              {user.email}
            </span>
            <button onClick={() => supabase.auth.signOut()} title="Sign Out" className="text-slate-400 hover:text-red-600 p-1">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-5 md:p-10 max-w-6xl mx-auto w-full">
        {/* 1. DASHBOARD */}
        {activeTab === "dashboard" && (
          <div className="space-y-8">
            <div>
              <div className="text-xs font-semibold tracking-wider text-emerald-600 uppercase mb-1">CLOUD WORKSPACE</div>
              <h1 className="text-3xl font-serif text-slate-900 mb-2">
                {brandProfile.brand_name ? `${brandProfile.brand_name} Overview` : "Workspace overview"}
              </h1>
              <p className="text-slate-500 text-sm">
                Generate AI banner ads from any store URL, automate X & LinkedIn posts, and send ready-to-use email campaigns.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { id: "campaign", title: "URL Banner & Campaign", desc: "Enter any product URL to generate AI banner art + ad copy.", icon: ImageIcon },
                { id: "social", title: "X & LinkedIn Studio", desc: "Ready-to-post threads & LinkedIn updates with Autopilot.", icon: Share2 },
                { id: "email", title: "Bulk Email & SMS", desc: "Pre-load your email list and send 100% finished emails in 1 click.", icon: Mail },
                { id: "ads", title: "Meta & TikTok Ads", desc: "Facebook/Instagram copy & viral TikTok video scripts.", icon: Megaphone },
                { id: "seo", title: "On-Page SEO", desc: "Click-worthy Meta Titles & Descriptions with Google preview.", icon: Search },
                { id: "brand", title: "Brand Voice Memory", desc: "Save your brand identity once for all AI tools.", icon: Palette },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    onClick={() => setActiveTab(card.id as TabType)}
                    className="bg-white border border-slate-200/80 hover:border-emerald-300 rounded-2xl p-5 text-left transition-all group shadow-xs"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-700 group-hover:bg-emerald-50 group-hover:text-emerald-600">
                        <Icon className="w-5 h-5" />
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600" />
                    </div>
                    <div className="font-semibold text-slate-900 text-sm mb-1">{card.title}</div>
                    <div className="text-xs text-slate-500">{card.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. URL CAMPAIGN & NANO BANANA BANNER STUDIO */}
        {activeTab === "campaign" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-serif text-slate-900">URL Banner & Campaign Studio</h1>
                <p className="text-sm text-slate-500">
                  Enter any store or product URL. AI reads the page, creates a custom ad banner image, and writes ready-to-launch copy.
                </p>
              </div>
              <button
                onClick={() => {
                  if (!isPro) {
                    setShowPaywall(true);
                    return;
                  }
                  const next = { ...autopilot, urlCampaign: !autopilot.urlCampaign };
                  setAutopilot(next);
                  localStorage.setItem("mf_autopilot", JSON.stringify(next));
                  addAgentLog(`URL Campaign Auto-Renewal turned ${next.urlCampaign ? "ON" : "OFF"}`, "URL Campaign Agent");
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 self-start ${
                  autopilot.urlCampaign ? "bg-emerald-600 text-white" : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                <Bot className="w-4 h-4" />
                URL Campaign Autopilot: {autopilot.urlCampaign ? "ON" : "OFF"}
              </button>
            </div>

            <form onSubmit={handleGenerateUrlCampaign} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Store / Product Page URL *</label>
                  <input
                    required
                    value={campaignForm.pageUrl}
                    onChange={(e) => setCampaignForm({ ...campaignForm, pageUrl: e.target.value })}
                    placeholder={brandProfile.store_url || "https://yourstore.com"}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Promo Offer / Angle (Optional)</label>
                  <input
                    value={campaignForm.offer}
                    onChange={(e) => setCampaignForm({ ...campaignForm, offer: e.target.value })}
                    placeholder="e.g., 20% OFF this weekend + Free Shipping"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <button
                disabled={loading || imageLoading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Analyzing URL & Writing Copy..." : imageLoading ? "Generating AI Banner..." : "Generate Banner & Full Page Campaign"}
              </button>
            </form>

                        {campaignResult && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Generated Ad Banner Suite (3 Formats)
                  </h2>
                  {imageLoading && (
                    <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full animate-pulse">
                      Rendering Nano Banana AI visuals...
                    </span>
                  )}
                </div>

                {/* 3 VISUAALISTA BANNERIKORTTIA */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {bannerVariants.map((b, idx) => {
                    const fallbackBg =
                      idx === 0
                        ? "from-[#062822] via-emerald-900 to-teal-800"
                        : idx === 1
                        ? "from-slate-800 via-indigo-950 to-slate-900"
                        : "from-amber-900 via-orange-900 to-stone-900";

                    return (
                      <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between space-y-4 shadow-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-600">{b.format_name}</span>
                          <span className="text-[10px] font-semibold bg-slate-100 px-2 py-0.5 rounded text-slate-500">
                            {b.ratio}
                          </span>
                        </div>

                        {/* Bannerin visuaalinen esikatselu */}
                        <div
                          className={`relative rounded-xl overflow-hidden bg-gradient-to-br ${fallbackBg} min-h-[260px] flex flex-col justify-between p-5 text-white shadow-inner`}
                        >
                          {b.imageUrl && (
                            <img
                              src={b.imageUrl}
                              alt={b.headline}
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/15" />

                          {/* Yläkulman tarjousmerkki */}
                          <div className="relative z-10">
                            <span className="inline-block bg-emerald-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md">
                              {b.badge}
                            </span>
                          </div>

                          {/* Alareunan otsikko & CTA-nappi */}
                          <div className="relative z-10 space-y-2 pt-12">
                            <div className="text-lg font-extrabold leading-tight drop-shadow-xs">
                              {b.headline}
                            </div>
                            <div className="text-xs text-slate-200 leading-snug">
                              {b.subtext}
                            </div>
                            <div className="pt-1">
                              <span className="inline-block bg-emerald-400 text-slate-950 text-[11px] font-bold px-3.5 py-1.5 rounded-lg shadow-xs">
                                {b.cta} →
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => downloadComposedBanner(b, idx)}
                          className="w-full bg-[#062822] hover:bg-emerald-900 text-white text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-400" />
                          Download Ready PNG ({b.ratio})
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* VALMIIT MAINOSTEKSTIT & SEO */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold uppercase text-slate-400">Ready-to-Launch Ad Copy</span>
                    <button onClick={() => copyText(campaignResult.ad_copy, "camp-ad")} className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                      {copiedKey === "camp-ad" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy Text
                    </button>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-700 whitespace-pre-line">{campaignResult.ad_copy}</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="bg-emerald-50/70 p-3 rounded-xl text-emerald-950">
                      <strong>SEO Title:</strong> {campaignResult.seo_title}
                    </div>
                    <div className="bg-emerald-50/70 p-3 rounded-xl text-emerald-950">
                      <strong>SEO Description:</strong> {campaignResult.seo_description}
                    </div>
                  </div>
                </div>
              </div>
              )}
          </div>
            )}


        {/* 3. X (TWITTER) & LINKEDIN STUDIO */}
        {activeTab === "social" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-serif text-slate-900">X (Twitter) & LinkedIn Studio</h1>
                <p className="text-sm text-slate-500">
                  Generate 100% finished X/Twitter threads and LinkedIn posts with optional AI Autopilot publishing.
                </p>
              </div>
              <button
                onClick={() => {
                  if (!isPro) {
                    setShowPaywall(true);
                    return;
                  }
                  const next = { ...autopilot, socialPosts: !autopilot.socialPosts };
                  setAutopilot(next);
                  localStorage.setItem("mf_autopilot", JSON.stringify(next));
                  addAgentLog(`X & LinkedIn Auto-Posting turned ${next.socialPosts ? "ON" : "OFF"}`, "Social Autopilot");
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 self-start ${
                  autopilot.socialPosts ? "bg-emerald-600 text-white" : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                <Bot className="w-4 h-4" />
                X & LinkedIn Autopilot: {autopilot.socialPosts ? "ON" : "OFF"}
              </button>
            </div>

            <form onSubmit={handleGenerateSocial} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Topic, Product Announcement, or Webpage URL *</label>
                <input
                  required
                  value={socialForm.topicOrUrl}
                  onChange={(e) => setSocialForm({ ...socialForm, topicOrUrl: e.target.value })}
                  placeholder="e.g., https://yourstore.com or '3 tips for better morning focus'"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <button disabled={loading} className="bg-[#062822] text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Writing X & LinkedIn Posts..." : "Generate X & LinkedIn Posts"}
              </button>
            </form>

            {socialResult && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 text-sm">X (Twitter) Post & Thread</span>
                    <button onClick={() => copyText(socialResult.twitter_post, "tw-1")} className="text-xs text-emerald-700 flex items-center gap-1">
                      {copiedKey === "tw-1" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy Tweet
                    </button>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-800">{socialResult.twitter_post}</div>
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-400 uppercase">3-Part Thread</div>
                    {socialResult.twitter_thread?.map((tw: string, i: number) => (
                      <div key={i} className="bg-slate-50 p-3 rounded-xl text-xs text-slate-700">
                        <strong>{i + 1}/3:</strong> {tw}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 text-sm">LinkedIn Post (Ready to Publish)</span>
                    <button onClick={() => copyText(socialResult.linkedin_post, "li-1")} className="text-xs text-emerald-700 flex items-center gap-1">
                      {copiedKey === "li-1" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy LinkedIn
                    </button>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-800 whitespace-pre-line">{socialResult.linkedin_post}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. BULK EMAIL & SMS FLOWS (NO PLACEHOLDERS + 1-CLICK BULK SEND) */}
        {activeTab === "email" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">Universal Email & SMS Bulk Studio</h1>
              <p className="text-sm text-slate-500">
                Pre-load your recipient list below. AI writes 100% finished emails with zero placeholders—ready to send to everyone in 1 click.
              </p>
            </div>
            <form onSubmit={handleGenerateEmail} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sequence Type</label>
                  <select
                    value={emailForm.flow}
                    onChange={(e) => setEmailForm({ ...emailForm, flow: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option>Abandoned Cart Flow (3 Emails)</option>
                    <option>Welcome Series (3 Emails)</option>
                    <option>Promotional Product Launch (3 Emails)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Products & Offer Details *</label>
                <input
                  required
                  value={emailForm.products}
                  onChange={(e) => setEmailForm({ ...emailForm, products: e.target.value })}
                  placeholder="e.g., Organic Matcha Starter Kit — 15% OFF with code MATCHA15"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Recipient Email List (Optional — separate multiple emails with commas or new lines for 1-click bulk send)
                </label>
                <textarea
                  rows={3}
                  value={emailForm.recipientList}
                  onChange={(e) => setEmailForm({ ...emailForm, recipientList: e.target.value })}
                  placeholder={"client1@store.com, client2@brand.com\nfounder@shop.com"}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono"
                />
              </div>
              <button disabled={loading} className="bg-[#062822] text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Writing Ready-to-Send Emails..." : "Generate Ready-to-Send Email Sequence"}
              </button>
            </form>

            {emailResult && (
              <div className="space-y-4">
                {emailResult.emails?.map((em: any, i: number) => {
                  const listCount = emailForm.recipientList
                    .split(/[\n,;]+/)
                    .map((x) => x.trim())
                    .filter((x) => x.includes("@")).length;
                  return (
                    <div key={i} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {em.step}: {em.subject}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => copyText(`Subject: ${em.subject}\n\n${em.body}`, `em-${i}`)}
                            className="text-xs border border-slate-200 px-3 py-1.5 rounded-lg text-slate-600 hover:text-emerald-700"
                          >
                            {copiedKey === `em-${i}` ? "Copied!" : "Copy"}
                          </button>
                          <button
                            disabled={sendingIndex === i}
                            onClick={() => handleBulkSendEmail(em.subject, em.body, i)}
                            className="bg-[#062822] hover:bg-emerald-900 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg flex items-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5 text-emerald-400" />
                            {sendingIndex === i
                              ? "Sending..."
                              : listCount > 0
                              ? `Send to All (${listCount})`
                              : "Send Email Now"}
                          </button>
                        </div>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-800 whitespace-pre-line">{em.body}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* BRAND VOICE MEMORY */}
        {activeTab === "brand" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-serif text-slate-900">Brand Voice & Store Memory</h1>
            <form onSubmit={handleSaveBrandProfile} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  value={brandProfile.brand_name}
                  onChange={(e) => setBrandProfile({ ...brandProfile, brand_name: e.target.value })}
                  placeholder="Brand Name"
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
                <input
                  value={brandProfile.store_url}
                  onChange={(e) => setBrandProfile({ ...brandProfile, store_url: e.target.value })}
                  placeholder="Primary Store URL (https://yourstore.com)"
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
                <input
                  value={brandProfile.target_audience}
                  onChange={(e) => setBrandProfile({ ...brandProfile, target_audience: e.target.value })}
                  placeholder="Core Target Audience"
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
                <input
                  value={brandProfile.brand_tone}
                  onChange={(e) => setBrandProfile({ ...brandProfile, brand_tone: e.target.value })}
                  placeholder="Brand Tone"
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <textarea
                rows={3}
                value={brandProfile.usp_summary}
                onChange={(e) => setBrandProfile({ ...brandProfile, usp_summary: e.target.value })}
                placeholder="Products & Unique Selling Points..."
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button disabled={loading} className="bg-[#062822] text-white px-6 py-2.5 rounded-xl text-sm font-medium">
                {brandSavedNotice ? "Saved to Cloud!" : "Save Brand Memory"}
              </button>
            </form>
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
                placeholder="Offer & Benefits *"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button disabled={loading} className="bg-[#062822] text-white px-6 py-2.5 rounded-xl text-sm font-medium">
                {loading ? "Generating..." : "Generate Ads & TikTok Script"}
              </button>
            </form>
            {adsResult && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                {adsResult.primary_texts?.map((pt: any, i: number) => (
                  <div key={i} className="bg-slate-50 p-3.5 rounded-xl text-sm">
                    <div className="font-semibold text-emerald-700 text-xs">{pt.angle}</div>
                    {pt.text}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

               {/* SEO META TAGS */}
        {activeTab === "seo" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">On-Page SEO Meta Tags</h1>
              <p className="text-sm text-slate-500">Generate click-worthy Meta Titles & Descriptions.</p>
            </div>
            <form onSubmit={handleGenerateSEO} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <input
                required
                value={seoForm.keyword}
                onChange={(e) => setSeoForm({ ...seoForm, keyword: e.target.value })}
                placeholder="Focus Keyword *"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                value={seoForm.url}
                onChange={(e) => setSeoForm({ ...seoForm, url: e.target.value })}
                placeholder="Page URL (Optional)"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button
                disabled={loading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Generating..." : "Generate SEO Meta Tags"}
              </button>
            </form>
            {seoResult && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="font-semibold text-slate-900 text-sm">Meta Titles</h3>
                {seoResult.meta_titles?.map((t: string, i: number) => (
                  <div key={i} className="flex justify-between items-center bg-slate-50 p-3 rounded-xl text-sm">
                    <span>
                      ✅ <strong>{t}</strong> ({t.length}/60)
                    </span>
                    <button onClick={() => copyText(t, `st-${i}`)} className="text-slate-400 hover:text-emerald-600">
                      {copiedKey === `st-${i}` ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                ))}
                <h3 className="font-semibold text-slate-900 text-sm pt-2">Meta Descriptions</h3>
                {seoResult.meta_descriptions?.map((d: string, i: number) => (
                  <div key={i} className="flex justify-between items-center bg-slate-50 p-3 rounded-xl text-sm gap-3">
                    <span>
                      ✅ {d} ({d.length}/155)
                    </span>
                    <button onClick={() => copyText(d, `sd-${i}`)} className="text-slate-400 hover:text-emerald-600 flex-shrink-0">
                      {copiedKey === `sd-${i}` ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* GIG SEO */}
        {activeTab === "gig" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">Marketplace Gig SEO</h1>
              <p className="text-sm text-slate-500">Optimize your Fiverr & Legiit gig titles, tags and descriptions.</p>
            </div>
            <form onSubmit={handleGenerateGig} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <input
                required
                value={gigForm.service}
                onChange={(e) => setGigForm({ ...gigForm, service: e.target.value })}
                placeholder="Service / Niche *"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <textarea
                required
                rows={3}
                value={gigForm.draft}
                onChange={(e) => setGigForm({ ...gigForm, draft: e.target.value })}
                placeholder="Service details & deliverables *"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button
                disabled={loading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {loading ? "Generating..." : "Generate Gig SEO"}
              </button>
            </form>
            {gigResult && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                {gigResult.titles?.map((t: string, i: number) => (
                  <div key={i} className="bg-slate-50 p-3 rounded-xl text-sm font-semibold">
                    {t} ({t.length}/80)
                  </div>
                ))}
                <textarea
                  readOnly
                  value={gigResult.description}
                  rows={6}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                />
              </div>
            )}
          </div>
        )}

        {/* CLOUD ASSET LIBRARY */}
        {activeTab === "library" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-serif text-slate-900">Cloud Asset Library</h1>
              <p className="text-sm text-slate-500">All your generated campaigns saved in the cloud.</p>
            </div>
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
                      {copiedKey === asset.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy Asset JSON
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
                  Control automated URL campaign renewals, X/LinkedIn auto-posting, and weekly store audits.
                </p>
              </div>
              <button
                onClick={async () => {
                  const targetStore = brandProfile.store_url || integrations.storeUrl || "https://yourstore.com";
                  const res = await callAI(
                    `Analyze store ${targetStore} and return ONLY pure JSON with zero placeholders: {"competitor_gaps":["3 gaps"],"weekly_campaigns":["3 campaign ideas"],"priority_fix":"1 conversion improvement"}`,
                    targetStore
                  );
                  if (res) {
                    setAuditResult(res);
                    addAgentLog(`Weekly Growth Audit completed for ${targetStore}`, "AI Growth Agent");
                  }
                }}
                disabled={loading}
                className="bg-[#062822] hover:bg-emerald-900 text-white px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 self-start"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                {loading ? "Running Audit..." : "Run Weekly Growth Audit"}
              </button>
            </div>

            {auditResult && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-6 space-y-3 text-sm">
                <div>
                  <strong className="text-emerald-950">Priority Fix:</strong> {auditResult.priority_fix}
                </div>
                <div className="space-y-1 text-xs text-slate-700">
                  <div className="font-bold uppercase text-slate-900">Weekly Campaign Ideas:</div>
                  {auditResult.weekly_campaigns?.map((c: string, i: number) => (
                    <div key={i}>• {c}</div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  key: "urlCampaign",
                  title: "URL Campaign & Banner Auto-Renewal",
                  desc: "Automatically refreshes page ad campaigns & banners for connected store URLs.",
                },
                {
                  key: "socialPosts",
                  title: "X (Twitter) & LinkedIn Auto-Posting",
                  desc: "Automatically dispatches generated threads & LinkedIn updates to connected accounts.",
                },
                {
                  key: "email",
                  title: "Email & SMS Sequence Autopilot",
                  desc: "Automatically queues generated sequences via connected email provider.",
                },
                {
                  key: "seo",
                  title: "On-Page SEO Monitor",
                  desc: "Continuously tracks store URLs and prepares updated meta tags.",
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
                        addAgentLog(`${item.title} turned ${!enabled ? "ON" : "OFF"}`, "Autopilot");
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 ${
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
              <h3 className="font-semibold text-slate-900 mb-3">Agent Activity Log</h3>
              {logs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-4 border border-dashed border-slate-200 rounded-xl">
                  No agent actions recorded yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {logs.map((l) => (
                    <div key={l.id} className="flex justify-between bg-slate-50 p-3 rounded-xl text-xs">
                      <span className="font-medium text-slate-800">✅ {l.action}</span>
                      <span className="text-slate-400">
                        {l.channel} • {l.time}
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
              <p className="text-sm text-slate-500">Connect your Store, X (Twitter), LinkedIn, Email & Webhooks.</p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                localStorage.setItem("mf_integrations", JSON.stringify(integrations));
                setSavedNotice(true);
                setTimeout(() => setSavedNotice(false), 2000);
              }}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
            >
              <div className="space-y-2">
                <div className="font-semibold text-sm flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-600" /> Store & Automation Webhook
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    value={integrations.storeUrl}
                    onChange={(e) => setIntegrations({ ...integrations, storeUrl: e.target.value })}
                    placeholder="Store URL (https://yourstore.com)"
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

              <div className="space-y-2 pt-3 border-t border-slate-100">
                <div className="font-semibold text-sm flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-emerald-600" /> X (Twitter) & LinkedIn Accounts
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    value={integrations.twitterHandle}
                    onChange={(e) => setIntegrations({ ...integrations, twitterHandle: e.target.value })}
                    placeholder="X (Twitter) Handle (@brand)"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="password"
                    value={integrations.twitterToken}
                    onChange={(e) => setIntegrations({ ...integrations, twitterToken: e.target.value })}
                    placeholder="X API Bearer Token"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    value={integrations.linkedinProfile}
                    onChange={(e) => setIntegrations({ ...integrations, linkedinProfile: e.target.value })}
                    placeholder="LinkedIn Company Page URL or ID"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="password"
                    value={integrations.linkedinToken}
                    onChange={(e) => setIntegrations({ ...integrations, linkedinToken: e.target.value })}
                    placeholder="LinkedIn Access Token"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-100">
                <div className="font-semibold text-sm flex items-center gap-2">
                  <Mail className="w-4 h-4 text-emerald-600" /> Email Sending Provider
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <select
                    value={integrations.emailProvider}
                    onChange={(e) => setIntegrations({ ...integrations, emailProvider: e.target.value })}
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <option>Resend API</option>
                    <option>Gmail (App Password)</option>
                  </select>
                  <input
                    value={integrations.senderEmail}
                    onChange={(e) => setIntegrations({ ...integrations, senderEmail: e.target.value })}
                    placeholder="Sender Email"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="password"
                    value={integrations.emailKey}
                    onChange={(e) => setIntegrations({ ...integrations, emailKey: e.target.value })}
                    placeholder="API Key / App Password"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-100">
                <div className="font-semibold text-sm flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-emerald-600" /> Instagram & TikTok
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    value={integrations.instagramId}
                    onChange={(e) => setIntegrations({ ...integrations, instagramId: e.target.value })}
                    placeholder="Instagram Business Handle"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    value={integrations.tiktokHandle}
                    onChange={(e) => setIntegrations({ ...integrations, tiktokHandle: e.target.value })}
                    placeholder="TikTok Business Handle"
                    className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <button type="submit" className="bg-[#062822] hover:bg-emerald-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium">
                {savedNotice ? "Saved!" : "Save All Integrations"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

