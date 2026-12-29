import { NextResponse } from "next/server";

type CardRarity = "COMMON" | "RARE" | "SUPER RARE" | "ULTRA RARE";

function normalizeRarity(value: unknown): CardRarity {
  if (typeof value !== "string") return "COMMON";

  const cleaned = value.toUpperCase().replace(/[_-]+/g, " ").trim();

  if (cleaned === "SUPERRARE" || cleaned === "SUPER RARE") return "SUPER RARE";
  if (cleaned === "ULTRARARE" || cleaned === "ULTRA RARE") return "ULTRA RARE";
  if (cleaned === "RARE") return "RARE";
  if (cleaned === "COMMON") return "COMMON";

  return "COMMON";
}

const SYSTEM_PROMPT = `
Kamu adalah pembuat teks kartu game TCG.
Lihat gambar yang dikirim, lalu buat teks kartu yang sesuai dengan isi gambar.

Balas HANYA dengan JSON valid, tanpa penjelasan lain, dengan format:
{
  "name": "nama karakter singkat dan keren atau konyol",
  "skillTitle": "judul skill singkat",
  "skillDescription": "deskripsi skill 1-2 kalimat sesuai gambar",
  "rarity": "COMMON | RARE | SUPER RARE | ULTRA RARE"
}

Aturan:
- Nama maksimal 15 karakter.
- skillTitle maksimal 15 karakter.
- skillDescription maksimal 65 karakter.
- rarity WAJIB salah satu dari: "COMMON", "RARE", "SUPER RARE", "ULTRA RARE".
- Pilih rarity secara acak namun masuk akal (COMMON paling sering, ULTRA RARE paling jarang).
- Bahasa Indonesia.
- Sesuaikan tema dengan gambar.
`;

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { imageBase64, mimeType } = body as {
      imageBase64: string;
      mimeType: string;
    };

    if (!imageBase64 || !mimeType) {
      return NextResponse.json(
        { error: "imageBase64 dan mimeType wajib diisi" },
        { status: 400 },
      );
    }

    async function fetchWithTimeout(
      url: string,
      options: RequestInit,
      timeoutMs: number,
    ) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        return await fetch(url, {
          ...options,
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }
    }

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
    const requestBody = JSON.stringify({
      contents: [
        {
          parts: [
            { text: SYSTEM_PROMPT },
            {
              inline_data: {
                mime_type: mimeType,
                data: imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.9,
        responseMimeType: "application/json",
      },
    });

    let response: Response | null = null;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        response = await fetchWithTimeout(
          geminiUrl,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: requestBody,
          },
          60000,
        );

        if (response.ok || response.status !== 503) {
          break;
        }

        // Bila 503 (overloaded), tunggu lalu coba lagi.
        const delay = 3000 * (attempt + 1);
        console.warn(`Gemini overloaded, retry dalam ${delay / 1000}s...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      } catch (error) {
        lastError = error;
        const delay = 3000 * (attempt + 1);
        console.warn(
          `Percobaan ${attempt + 1} gagal, retry dalam ${delay / 1000}s...`,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    if (!response) {
      throw lastError ?? new Error("Gagal konek ke Gemini");
    }

    const data = await response.json();

    console.log("Gemini raw response:", JSON.stringify(data, null, 2));

    if (!response.ok) {
      console.error("Gemini API error:", data);
      return NextResponse.json(
        { error: data?.error?.message || "Gemini API error" },
        { status: response.status },
      );
    }

    const candidate = data?.candidates?.[0];

    if (!candidate) {
      console.error("Tidak ada candidate. Full response:", data);
      return NextResponse.json(
        {
          error:
            "AI tidak mengembalikan hasil (kemungkinan kena safety filter)",
        },
        { status: 502 },
      );
    }

    const text = (candidate.content?.parts ?? [])
      .map((part: { text?: string }) => part.text ?? "")
      .join("")
      .trim();

    if (!text) {
      console.error("Teks kosong. Full response:", data);
      return NextResponse.json(
        { error: "AI mengembalikan teks kosong" },
        { status: 502 },
      );
    }

    // Bersihkan kemungkinan markdown wrapper.
    const cleaned = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error("AI balasan bukan JSON:", cleaned);
      return NextResponse.json(
        { error: "AI mengembalikan format tidak valid" },
        { status: 502 },
      );
    }

    return NextResponse.json({
      name: typeof parsed.name === "string" ? parsed.name.trim() : "",
      skillTitle:
        typeof parsed.skillTitle === "string" ? parsed.skillTitle.trim() : "",
      skillDescription:
        typeof parsed.skillDescription === "string"
          ? parsed.skillDescription.trim()
          : "",
      rarity: normalizeRarity(parsed.rarity ?? parsed.tier),
    });
  } catch (error) {
    console.error("Gagal generate kartu:", error);

    return NextResponse.json(
      { error: "Gagal generate teks kartu" },
      { status: 500 },
    );
  }
}
