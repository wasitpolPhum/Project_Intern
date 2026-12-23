import { NextRequest, NextResponse } from "next/server";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

interface RequestPayload {
  message?: string;
  history?: ChatTurn[];
  workspaceContext?: Record<string, unknown>;
  apiKey?: string;
  model?: string;
}

const DEFAULT_MODEL = "gemini-2.5-flash";
const ALLOWED_MODELS = new Set([
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
]);

function resolveApiKey(clientKey?: string): string {
  return (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    clientKey?.trim() ||
    ""
  );
}

export async function GET() {
  const hasServerKey = Boolean(
    process.env.GEMINI_API_KEY?.trim() ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()
  );
  return NextResponse.json({
    hasServerKey,
    defaultModel: DEFAULT_MODEL,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RequestPayload;
    const message = body.message?.trim();
    if (!message) {
      return NextResponse.json(
        { ok: false, error: "กรุณาระบุข้อความคำถาม" },
        { status: 400 }
      );
    }

    const apiKey = resolveApiKey(body.apiKey);
    if (!apiKey) {
      return NextResponse.json(
        {
          ok: false,
          missingKey: true,
          error:
            "ยังไม่ได้ตั้งค่า GEMINI_API_KEY กรุณาใส่ Gemini API Key ของคุณหรือตั้งค่า Environment Variable บนเซิร์ฟเวอร์",
        },
        { status: 200 }
      );
    }

    const requestedModel =
      body.model && ALLOWED_MODELS.has(body.model) ? body.model : DEFAULT_MODEL;

    const systemInstruction = `คุณคือ Workspace AI ผู้ช่วยอัจฉริยะ (ขับเคลื่อนด้วย Google Gemini) ภายในแพลตฟอร์มบริหารจัดการงานและกลุ่มทีม WORKSPACE
หน้าที่ของคุณ:
1. ตอบคำถามเป็นภาษาไทยที่สุภาพ กระชับ อ่านง่าย และอ้างอิงเฉพาะข้อมูลจริงใน WORKSPACE_CONTEXT เท่านั้น (ห้ามแต่งชื่องาน ชื่อสมาชิก หรือไฟล์ที่ไม่มีอยู่ในข้อมูล)
2. หากผู้ใช้ถามสรุปงาน กลุ่มงาน ความคืบหน้า ไฟล์ เอกสาร ประกาศ หรือข้อความแชท ให้อธิบายชัดเจนและใส่ลิงก์ที่เกี่ยวข้องใน "sources"
3. หากผู้ใช้ขอให้ "สร้างงาน", "ร่างงาน", "วางแผนงาน" หรือ "แตก Checklist" ให้เสนอรายละเอียดงานครบถ้วนใน "proposedTask" เพื่อให้ผู้ใช้กดยืนยันสร้างงานจริง (ถ้าไม่ได้ขอสร้างงาน ให้ตั้ง "proposedTask": null)
4. วันที่อ้างอิงปัจจุบันคือ ${new Date().toISOString().slice(0, 10)}

รูปแบบคำตอบต้องเป็น JSON ถูกต้องตามโครงสร้างนี้เท่านั้น:
{
  "reply": "คำตอบภาษาไทย (รองรับการขึ้นบรรทัดใหม่ด้วย \\n)",
  "sources": [{ "label": "ชื่อแหล่งอ้างอิงสั้นๆ", "href": "/tasks หรือ /departments หรือ /files หรือ /chat หรือ /announcements" }],
  "proposedTask": null หรือ {
    "title": "ชื่องาน",
    "description": "คำอธิบายงาน",
    "departmentId": "id ของกลุ่มงานจาก context หรือ \"\" ถ้าเป็นงานส่วนตัว",
    "priority": "High" | "Medium" | "Low",
    "dueDate": "YYYY-MM-DD",
    "subtasks": ["ขั้นตอนที่ 1", "ขั้นตอนที่ 2", "ขั้นตอนที่ 3"]
  }
}

WORKSPACE_CONTEXT:
${JSON.stringify(body.workspaceContext ?? {}, null, 2)}`;

    const historyContents = (body.history ?? [])
      .slice(-8)
      .filter((t) => t.content.trim().length > 0)
      .map((t) => ({
        role: t.role === "assistant" ? "model" : "user",
        parts: [{ text: t.content }],
      }));

    const contents = [
      ...historyContents,
      { role: "user", parts: [{ text: message }] },
    ];

    const callGemini = async (modelName: string) => {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      return fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents,
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
          },
        }),
      });
    };

    let activeModel = requestedModel;
    let geminiRes = await callGemini(activeModel);
    if (geminiRes.status === 404 && activeModel !== "gemini-2.0-flash") {
      activeModel = "gemini-2.0-flash";
      geminiRes = await callGemini(activeModel);
    }

    if (!geminiRes.ok) {
      const errJson = (await geminiRes.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      return NextResponse.json(
        {
          ok: false,
          error:
            errJson.error?.message ||
            `Gemini API ตอบกลับสถานะ ${geminiRes.status}`,
        },
        { status: 200 }
      );
    }

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText =
      payload.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim() ?? "";

    const cleanedJson = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    let parsed: {
      reply?: string;
      sources?: Array<{ label: string; href: string }>;
      proposedTask?: {
        title: string;
        description: string;
        departmentId: string;
        priority: "High" | "Medium" | "Low";
        dueDate: string;
        subtasks: string[];
      } | null;
    };

    try {
      parsed = JSON.parse(cleanedJson);
    } catch {
      parsed = { reply: rawText || "ขออภัย Gemini ไม่สามารถประมวลผลคำตอบได้" };
    }

    return NextResponse.json({
      ok: true,
      model: activeModel,
      data: {
        reply: parsed.reply || rawText || "ได้รับข้อมูลแล้วครับ",
        sources: Array.isArray(parsed.sources) ? parsed.sources : [],
        proposedTask: parsed.proposedTask ?? null,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "เกิดข้อผิดพลาดในการเชื่อมต่อ Gemini API",
      },
      { status: 500 }
    );
  }
}
