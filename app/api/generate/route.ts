import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY puuttuu .env.local-tiedostosta!" },
        { status: 500 }
      );
    }

        const body = await req.json();
    const { mode, inputs, language = "English" } = body;

    if (body.prompt) {
      const ai = new GoogleGenAI({ apiKey });
      const models = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
      let text = "{}";
      let lastErr: any = null;

      for (const m of models) {
        try {
          const response = await ai.models.generateContent({
            model: m,
            contents: body.prompt,
            config: { responseMimeType: "application/json" },
          });
          text = response.text || "{}";
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
        }
      }

      if (lastErr) throw lastErr;
      return NextResponse.json(JSON.parse(text));
    }



    // Jos käyttäjä antoi URL-osoitteen, haetaan sivun tekstiä taustalla
    let scrapedContext = "";
    const targetUrl = inputs.url || inputs.storeUrl;
    if (targetUrl) {
      try {
        const formattedUrl = targetUrl.startsWith("http") ? targetUrl : `https://${targetUrl}`;
        const pageRes = await fetch(formattedUrl, {
          headers: { "User-Agent": "Mozilla/5.0" },
          signal: AbortSignal.timeout(6000),
        });
        if (pageRes.ok) {
          const html = await pageRes.text();
          const textOnly = html
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          scrapedContext = textOnly.slice(0, 2500);
        }
      } catch {
        scrapedContext = "Could not fetch live URL content directly; using provided inputs.";
      }
    }

    const ai = new GoogleGenAI({ apiKey });
    let prompt = "";

    if (mode === "seo") {
      prompt = `You are a senior On-Page SEO Strategist. Generate complete SEO Meta Tags in ${language}.
Return ONLY valid JSON with no markdown formatting.
Inputs: Focus Keyword: ${inputs.keyword}, Page Type: ${inputs.pageType}, Brand: ${inputs.brand}, Manual Content: ${inputs.content}, Scraped URL Content: ${scrapedContext}.
Required JSON structure:
{
  "meta_titles": ["3 click-worthy Meta Titles, strictly 50-60 characters each"],
  "meta_descriptions": ["3 persuasive Meta Descriptions with CTA, strictly 140-155 characters each"],
  "h1": "Optimized H1 Heading",
  "slug": "/seo-friendly-url-slug",
  "secondary_keywords": ["8 high-intent supporting keywords"],
  "og_title": "Open Graph social title",
  "og_description": "Open Graph social description",
  "testing_plan": "3-step 7-day SEO tracking & CTR optimization roadmap"
}`;
    } else if (mode === "gig") {
      prompt = `You are a top Fiverr & Legiit Marketplace SEO Copywriter. Generate a complete gig optimization package in ${language}.
Return ONLY valid JSON with no markdown formatting.
Inputs: Service Niche: ${inputs.service}, Target Audience: ${inputs.audience}, USPs: ${inputs.usp}, Current Draft: ${inputs.draft}, Tone: ${inputs.tone}.
Required JSON structure:
{
  "titles": ["3 titles starting with 'I will', strictly under 80 characters each"],
  "tags": ["exactly 5 search tags, strictly max 20 characters each, no special characters"],
  "description": "Persuasive gig description (850-1150 characters, max 1200 characters)",
  "packages": [
    {"tier": "Basic", "name": "Package Name", "details": "Deliverables & delivery time"},
    {"tier": "Standard", "name": "Package Name", "details": "Deliverables & delivery time"},
    {"tier": "Premium", "name": "Package Name", "details": "Deliverables & delivery time"}
  ],
  "faqs": [
    {"q": "Question 1", "a": "Answer 1"},
    {"q": "Question 2", "a": "Answer 2"},
    {"q": "Question 3", "a": "Answer 3"}
  ],
  "testing_plan": "3-step 7-day marketplace ranking & impression tracking plan"
}`;
    } else if (mode === "ads") {
      prompt = `You are a direct-response Meta Ads (Facebook & Instagram) & Social Copywriter. Generate a high-converting ad package in ${language}.
Return ONLY valid JSON with no markdown formatting.
Inputs: Product/Campaign: ${inputs.product}, Goal: ${inputs.goal}, Audience: ${inputs.audience}, Offer & Benefits: ${inputs.offer}, Tone: ${inputs.tone}, Scraped URL Content: ${scrapedContext}.
Required JSON structure:
{
  "primary_texts": [
    {"angle": "1. Problem-Agitate-Solution Hook (under 125 chars before mobile cut-off)", "text": "Ad copy"},
    {"angle": "2. Benefit-Driven & Direct Response (medium length with bullets)", "text": "Ad copy"},
    {"angle": "3. Story-Driven / Social Proof (longer trust-building copy)", "text": "Ad copy"}
  ],
  "headlines": ["5 punchy headlines, strictly under 40 characters each"],
  "link_descriptions": ["3 link descriptions, strictly under 30 characters each"],
  "cta_button": "Recommended CTA (e.g. Shop Now / Learn More)",
  "audience_tips": "Actionable interest, age & lookalike targeting recommendations",
  "creative_tips": "Concrete UGC video or image creative concept",
  "testing_plan": "3-step 7-day Meta Ads A/B testing roadmap"
}`;
    } else if (mode === "email") {
      prompt = `You are a senior E-Commerce Lifecycle Email & SMS Copywriter (compatible with Klaviyo, Mailchimp, ActiveCampaign, Shopify Email, Brevo, etc.). Generate a high-converting sequence in ${language}.
Return ONLY valid JSON with no markdown formatting.
Inputs: Brand/Store: ${inputs.store}, Platform: ${inputs.platform}, Flow Type: ${inputs.flowType}, Products & Audience: ${inputs.products}, Offer/Discount: ${inputs.offer}, Tone: ${inputs.tone}, Scraped URL Content: ${scrapedContext}.
Required JSON structure:
{
  "flow_strategy": "Technical trigger, audience filter, and delay setup guide for ${inputs.platform}",
  "emails": [
    {
      "step": "Email 1",
      "delay": "Send timing (e.g. 1 hour after trigger)",
      "subject_a": "High-open-rate Subject Line A (under 50 chars)",
      "subject_b": "A/B Test Subject Line B (under 50 chars)",
      "preview_text": "Preview text (under 90 chars)",
      "body": "Persuasive email body using universal personalization tag {{ first_name }}",
      "cta_button": "Button text"
    },
    {
      "step": "Email 2",
      "delay": "24 hours after trigger",
      "subject_a": "Subject A",
      "subject_b": "Subject B",
      "preview_text": "Preview text",
      "body": "Persuasive email body",
      "cta_button": "Button text"
    },
    {
      "step": "Email 3",
      "delay": "48-72 hours after trigger",
      "subject_a": "Subject A",
      "subject_b": "Subject B",
      "preview_text": "Preview text",
      "body": "Persuasive urgency email body",
      "cta_button": "Button text"
    }
  ],
  "sms_messages": [
    "SMS 1: Short follow-up text under 150 characters",
    "SMS 2: Urgency offer text under 150 characters"
  ],
  "testing_plan": "3-step 7-day Open Rate, CTR & Conversion optimization plan"
}`;
    }

        const models = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
    let text = "{}";
    let lastErr: any = null;

    for (const m of models) {
      try {
        const response = await ai.models.generateContent({
          model: m,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
          },
        });
        text = response.text || "{}";
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (lastErr) throw lastErr;
    const parsed = JSON.parse(text);
    return NextResponse.json({ result: parsed });


    
   
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error occurred";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
