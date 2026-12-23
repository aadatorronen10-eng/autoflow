import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY puuttuu!" }, { status: 500 });
    }

    const body = await req.json();
    const ai = new GoogleGenAI({ apiKey });

            // KUVAGENEROINTI (Nano Banana / Gemini Image) 3 eri kuvasuhteella
    if (body.action === "generate_image") {
      const imageModels = ["gemini-3.5-flash-image", "gemini-2.5-flash-image"];
      let lastImgErr: any = null;

      for (const imgModel of imageModels) {
        try {
          const imgRes = await ai.models.generateContent({
            model: imgModel,
            contents: body.prompt,
            config: {
              imageConfig: {
                aspectRatio: body.aspectRatio || "1:1",
              },
            },
          });
          const parts = imgRes.candidates?.[0]?.content?.parts || [];
          for (const part of parts) {
            if (part.inlineData?.data) {
              const mime = part.inlineData.mimeType || "image/png";
              return NextResponse.json({
                imageUrl: `data:${mime};base64,${part.inlineData.data}`,
              });
            }
          }
        } catch (imgErr: any) {
          lastImgErr = imgErr;
        }
      }
      return NextResponse.json(
        { error: lastImgErr?.message || "Kuvagenerointi epäonnistui" },
        { status: 500 }
      );
    }



    // URL-SISÄLLÖN HAKU TAUSTALLA (jos käyttäjä antoi verkkokaupan sivun URL:n)
    let scrapedText = "";
    if (body.scrapeUrl) {
      try {
        const cleanUrl = body.scrapeUrl.startsWith("http") ? body.scrapeUrl : `https://${body.scrapeUrl}`;
        const pageRes = await fetch(cleanUrl, {
          headers: { "User-Agent": "Mozilla/5.0" },
          signal: AbortSignal.timeout(6000),
        });
        if (pageRes.ok) {
          const html = await pageRes.text();
          scrapedText = html
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 3000);
        }
      } catch {
        scrapedText = "Could not fetch live page text directly; rely on URL path and Brand Memory.";
      }
    }

    const strictNoPlaceholderRule =
      "CRITICAL RULE: NEVER use placeholders, brackets, or variables like [Recipient Name], [Company], [Your Name], [Link], or {{ first_name }}. Every single sentence must be 100% finished, natural, and ready to send or publish immediately without any manual editing.";

    const finalPrompt = `${strictNoPlaceholderRule}\n${
      scrapedText ? `SCRAPED WEBPAGE CONTENT:\n${scrapedText}\n\n` : ""
    }${body.prompt || ""}`;

    const models = ["gemini-3.5-flash-lite", "gemini-3.5-flash-lite", "gemini-3.5-flash"];
    let text = "{}";
    let lastErr: any = null;

    for (const m of models) {
      try {
        const response = await ai.models.generateContent({
          model: m,
          contents: finalPrompt,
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
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error occurred";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
