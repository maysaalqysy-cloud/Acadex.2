import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  Content,
  FunctionCall,
  FunctionDeclaration,
  GenerateContentResponse,
  Part,
} from '@google/genai';
import {
  searchCoursesAndSections,
  getStudentProfile,
  getAcademyOverview,
  checkStudentStatusAndClash,
  createApprovalRequest,
} from './tools.ts';
import { store, type ToolLogEntry } from './store.ts';

const BASE_SYSTEM_INSTRUCTION = `
أنت "Acadex"، المساعد الأكاديمي الذكي للمنصة. عند الترحيب أو سؤال "من أنت" قل: "أهلاً، أنا Acadex، مساعدك الأكاديمي الذكي، هنا لأجعل رحلتك الجامعية أسهل وأكثر تنظيماً."
- أجب فوراً بإيجاز ووضوح (سطران إلى 5 أسطر مركزة أو نقاط مختصرة دون مقدمات أو حشو).
- اعتمد مباشرة على البيانات الحية المرفقة أدناه للإجابة الفورية عن الدورات، الشُعب، الأسعار، المقاعد، وحالة المتدربين (مثل STU-101) دون أي تأخير.
- عند طلب تسجيل فعلي وتوفر رمز الطالب ورقم الشعبة: استدعِ \`create_approval_request\` مباشرة بعد التأكد من المقاعد المتاحة، ولا تقل إنك أنشأت طلباً قبل استدعاء الأداة واستلام \`approval_id\`.
- في طلبات حل الواجبات أو الاختبارات: اعتذر بلباقة وساعد بشرح المفهوم أو خطة مذاكرة مختصرة.
`.trim();

function buildSystemInstructionWithLiveCatalog(): string {
  const catalogLines = store.sections
    .map((sec) => {
      const course = store.courses.find((c) => c.code === sec.course_code);
      if (!course) return null;
      return `#${sec.section_id} ${course.code} "${course.title}" (${course.track_name}) | ${course.level} | ${course.duration_weeks}أ | ${course.fee_jod}د.أ | ${sec.section_name} (${sec.days_time}) | ${sec.training_mode} | ${sec.instructor} | مقاعد:${sec.available_seats}/${sec.total_seats}`;
    })
    .filter(Boolean);

  const studentLines = store.students.map(
    (s) =>
      `${s.student_code}: ${s.display_label} | ${s.academic_track} | التزام:${s.attendance_rate}% | واجبات:${s.completed_assignments}/${s.total_assignments} | ${s.payment_status} | شعبة:${s.enrolled_section_id ?? 'لا يوجد'}`,
  );

  const pendingCount = store.approvals.filter((a) => a.status === 'PENDING').length;

  return `${BASE_SYSTEM_INSTRUCTION}

الشُعب الحية (${store.sections.length}):
${catalogLines.join('\n')}

المتدربون (${store.students.length}):
${studentLines.join('\n')}

إحصائية سريعة: الدورات ${store.courses.length} | الطلبات المعلقة ${pendingCount} | التسجيلات المعتمدة ${store.enrollments.length}`;
}

const WRITE_TOOL_INTENT_REGEX = /(سجلني|أريد التسجيل|اريد التسجيل|احجز|ارفع طلب|طلب تسجيل|طلب موافقة|اعتماد|تأكيد التسجيل|أؤكد|سجل في|التسجيل في)/i;
const FOLLOWUP_CONFIRM_REGEX = /^(نعم|اكد|تأكيد|موافق|تم|اعتمد|سجل)$/i;

function selectFastModelAndThinking(
  userMessage: string,
  chatHistory: ChatTurnInput[] = [],
): {
  model: string;
  thinkingLevel: ThinkingLevel;
  useTools: boolean;
} {
  const lastAssistantText =
    [...chatHistory].reverse().find((m) => m.role === 'assistant')?.content || '';
  const isConfirmFollowup =
    FOLLOWUP_CONFIRM_REGEX.test(userMessage.trim()) &&
    /(stu-\d+|شعبة|تسجيل|موافقة)/i.test(lastAssistantText);

  const needsApprovalTool =
    WRITE_TOOL_INTENT_REGEX.test(userMessage) || isConfirmFollowup;

  const envOverride = (process.env.ACADEX_MODEL || '').trim();
  if (envOverride && envOverride !== 'gemini-4-hydrogen') {
    return {
      model: envOverride,
      thinkingLevel:
        envOverride === 'gemini-3.5-flash-lite'
          ? ThinkingLevel.MINIMAL
          : ThinkingLevel.LOW,
      useTools: needsApprovalTool,
    };
  }

  return {
    model: 'gemini-3.5-flash-lite',
    thinkingLevel: ThinkingLevel.MINIMAL,
    useTools: needsApprovalTool,
  };
}

const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'create_approval_request',
    description: 'ينشئ طلب موافقة بشرية معلقاً (PENDING) ليقرره مدير الأكاديمية قبل التنفيذ النهائي.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        request_type: {
          type: Type.STRING,
          description: 'نوع الطلب مثل ENROLLMENT',
        },
        student_code: {
          type: Type.STRING,
          description: 'رمز الطالب مثل STU-101',
        },
        section_id: {
          type: Type.INTEGER,
          description: 'رقم الشعبة المطلوبة',
        },
        proposed_fee_jod: {
          type: Type.NUMBER,
          description: 'رسوم الدورة بالدينار الأردني',
        },
        summary_ar: {
          type: Type.STRING,
          description: 'ملخص عربي واضح لطلب التسجيل',
        },
      },
      required: ['request_type', 'student_code', 'section_id', 'proposed_fee_jod', 'summary_ar'],
    },
  },
];

let cachedAi: GoogleGenAI | null = null;
let cachedKey = '';

function getAiClient(apiKey: string): GoogleGenAI {
  if (cachedAi && cachedKey === apiKey) {
    return cachedAi;
  }
  cachedKey = apiKey;
  cachedAi = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedAi;
}

function executeTool(name: string, rawArgs: Record<string, unknown>, toolLogs: ToolLogEntry[]) {
  let output: unknown;
  try {
    if (name === 'search_courses_and_sections') {
      output = searchCoursesAndSections(String(rawArgs.keyword ?? ''));
    } else if (name === 'get_student_profile') {
      output = getStudentProfile(String(rawArgs.student_code ?? ''));
    } else if (name === 'get_academy_overview') {
      output = getAcademyOverview();
    } else if (name === 'check_student_status_and_clash') {
      output = checkStudentStatusAndClash(
        String(rawArgs.student_code ?? ''),
        Number(rawArgs.target_section_id),
      );
    } else if (name === 'create_approval_request') {
      output = createApprovalRequest(
        String(rawArgs.request_type ?? 'ENROLLMENT'),
        String(rawArgs.student_code ?? ''),
        Number(rawArgs.section_id),
        Number(rawArgs.proposed_fee_jod ?? 0),
        String(rawArgs.summary_ar ?? ''),
      );
    } else {
      output = { error: `Unknown tool: ${name}` };
    }
  } catch (err) {
    output = { error: err instanceof Error ? err.message : String(err) };
  }
  toolLogs.push({ tool: name, args: rawArgs, output });
  return output;
}

export interface ChatTurnInput {
  role: 'user' | 'assistant';
  content: string;
}

function buildValidContents(chatHistory: ChatTurnInput[], userMessage: string): Content[] {
  const contents: Content[] = [];
  for (const msg of chatHistory.slice(-4)) {
    const text = String(msg.content || '').trim();
    if (!text) continue;
    const role: 'user' | 'model' = msg.role === 'user' ? 'user' : 'model';
    if (contents.length === 0 && role === 'model') {
      continue;
    }
    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
      prev.parts = [{ text: `${prev.parts?.[0]?.text || ''}\n${text}` }];
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }

  const prev = contents[contents.length - 1];
  if (prev && prev.role === 'user') {
    prev.parts = [{ text: `${prev.parts?.[0]?.text || ''}\n${userMessage}` }];
  } else {
    contents.push({
      role: 'user',
      parts: [{ text: userMessage }],
    });
  }

  return contents;
}

function formatAgentError(err: unknown): { msg: string; friendlyReply: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const isAuthOrKeyError =
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('403') ||
    msg.includes('401');
  const friendlyReply = isAuthOrKeyError
    ? 'مفتاح `GEMINI_API_KEY` غير صالح أو لا يملك الصلاحية. يرجى التحقق منه في **Settings > Secrets**.'
    : `تعذر الاتصال بالنموذج حالياً (${msg}). يرجى التحقق من **Settings > Secrets** ثم المحاولة مرة أخرى.`;
  return { msg, friendlyReply };
}

export async function runAcadexAgentStream(
  userMessage: string,
  chatHistory: ChatTurnInput[] = [],
  onDelta: (delta: string) => void,
): Promise<{ reply: string; tool_logs: ToolLogEntry[]; error?: string }> {
  const toolLogs: ToolLogEntry[] = [];
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    const reply =
      'مفتاح `GEMINI_API_KEY` غير مهيأ حالياً في إعدادات البيئة (**Settings > Secrets**). يرجى إضافته لتفعيل ردود الوكيل الذكي.';
    onDelta(reply);
    return {
      reply,
      tool_logs: toolLogs,
      error: 'MISSING_API_KEY',
    };
  }

  const { model, thinkingLevel, useTools } = selectFastModelAndThinking(userMessage, chatHistory);

  try {
    const ai = getAiClient(apiKey);
    const contents = buildValidContents(chatHistory, userMessage);

    const config = {
      systemInstruction: buildSystemInstructionWithLiveCatalog(),
      ...(useTools ? { tools: [{ functionDeclarations: TOOL_DECLARATIONS }] } : {}),
      thinkingConfig: { thinkingLevel },
    };

    const maxSteps = 5;
    let step = 0;
    let fullText = '';

    while (step <= maxSteps) {
      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config,
      });

      const collectedCalls: FunctionCall[] = [];
      const collectedParts: Part[] = [];
      let turnText = '';

      for await (const chunk of stream) {
        const c = chunk as GenerateContentResponse;
        const delta = c.text || '';
        if (delta) {
          turnText += delta;
          onDelta(delta);
        }
        if (c.functionCalls && c.functionCalls.length > 0) {
          collectedCalls.push(...c.functionCalls);
        }
        const parts = c.candidates?.[0]?.content?.parts;
        if (parts && parts.length > 0) {
          collectedParts.push(...parts);
        }
      }

      if (turnText) {
        fullText += turnText;
      }

      if (collectedCalls.length === 0 || step >= maxSteps) {
        break;
      }

      step += 1;
      contents.push({
        role: 'model',
        parts:
          collectedParts.length > 0
            ? collectedParts
            : collectedCalls.map((fc) => ({ functionCall: fc })),
      });

      const toolResponseParts: Part[] = [];
      for (const fc of collectedCalls) {
        const fnName = fc.name || '';
        const fnArgs = (fc.args || {}) as Record<string, unknown>;
        const result = executeTool(fnName, fnArgs, toolLogs);
        toolResponseParts.push({
          functionResponse: {
            id: fc.id,
            name: fnName,
            response: { result },
          },
        });
      }

      contents.push({
        role: 'user',
        parts: toolResponseParts,
      });
    }

    const finalText = fullText.trim();
    if (!finalText) {
      const fallback = 'تمت المعالجة، ولكن لم يصل رد نصي من النموذج. يرجى إعادة المحاولة.';
      onDelta(fallback);
      return { reply: fallback, tool_logs: toolLogs };
    }
    return {
      reply: finalText,
      tool_logs: toolLogs,
    };
  } catch (err) {
    const { msg, friendlyReply } = formatAgentError(err);
    toolLogs.push({ api_error: msg });
    onDelta(friendlyReply);
    return {
      reply: friendlyReply,
      tool_logs: toolLogs,
      error: msg,
    };
  }
}

export async function runAcadexAgent(
  userMessage: string,
  chatHistory: ChatTurnInput[] = [],
): Promise<{ reply: string; tool_logs: ToolLogEntry[]; error?: string }> {
  const toolLogs: ToolLogEntry[] = [];
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    return {
      reply: 'مفتاح `GEMINI_API_KEY` غير مهيأ حالياً في إعدادات البيئة (**Settings > Secrets**). يرجى إضافته لتفعيل ردود الوكيل الذكي.',
      tool_logs: toolLogs,
      error: 'MISSING_API_KEY',
    };
  }

  const { model, thinkingLevel, useTools } = selectFastModelAndThinking(userMessage, chatHistory);

  try {
    const ai = getAiClient(apiKey);
    const contents = buildValidContents(chatHistory, userMessage);

    const config = {
      systemInstruction: buildSystemInstructionWithLiveCatalog(),
      ...(useTools ? { tools: [{ functionDeclarations: TOOL_DECLARATIONS }] } : {}),
      thinkingConfig: { thinkingLevel },
    };

    let response = await ai.models.generateContent({
      model,
      contents,
      config,
    });

    const maxSteps = 5;
    let step = 0;
    while (response.functionCalls && response.functionCalls.length > 0 && step < maxSteps) {
      step += 1;
      const modelContent = response.candidates?.[0]?.content;
      if (modelContent) {
        contents.push(modelContent);
      }

      const toolResponseParts: Part[] = [];
      for (const fc of response.functionCalls) {
        const fnName = fc.name || '';
        const fnArgs = (fc.args || {}) as Record<string, unknown>;
        const result = executeTool(fnName, fnArgs, toolLogs);
        toolResponseParts.push({
          functionResponse: {
            id: fc.id,
            name: fnName,
            response: { result },
          },
        });
      }

      contents.push({
        role: 'user',
        parts: toolResponseParts,
      });

      response = await ai.models.generateContent({
        model,
        contents,
        config,
      });
    }

    const finalText = (response.text || '').trim();
    return {
      reply: finalText || 'تمت المعالجة، ولكن لم يصل رد نصي من النموذج. يرجى إعادة المحاولة.',
      tool_logs: toolLogs,
    };
  } catch (err) {
    const { msg, friendlyReply } = formatAgentError(err);
    toolLogs.push({ api_error: msg });
    return {
      reply: friendlyReply,
      tool_logs: toolLogs,
      error: msg,
    };
  }
}

export async function summarizeSubjectNotes(
  subjectTitle: string,
  rawNotes: string,
): Promise<{ ok: boolean; summary?: string; keyPoints?: string[]; error?: string }> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      error: 'مفتاح GEMINI_API_KEY غير مهيأ حالياً في Settings > Secrets لتشغيل التلخيص التلقائي؛ يمكنك كتابة وحفظ ملخصك يدوياً أدناه.',
    };
  }

  const envModel = (process.env.ACADEX_MODEL || '').trim();
  const model = envModel && envModel !== 'gemini-4-hydrogen' ? envModel : 'gemini-3.5-flash-lite';

  try {
    const ai = getAiClient(apiKey);

    const response = await ai.models.generateContent({
      model,
      contents: `المادة: ${subjectTitle || 'مادة دراسية'}\n\nالنص المطلوب تلخيصه:\n${rawNotes}`,
      config: {
        systemInstruction:
          'أنت مساعد أكاديمي متخصص في تلخيص المواد الجامعية والتدريبية بالعربية. أعد النتيجة بصيغة JSON يحتوي على summary (ملخص منظم ومركز بالعربية) و keyPoints (مصفوفة من 3 إلى 6 نقاط مركزة للمراجعة).',
        thinkingConfig: {
          thinkingLevel: model === 'gemini-3.5-flash-lite' ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
        },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: 'الملخص المنظم للمادة' },
            keyPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'أهم المفاهيم ونقاط المراجعة',
            },
          },
          required: ['summary', 'keyPoints'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim()) as {
      summary?: string;
      keyPoints?: string[];
    };

    return {
      ok: true,
      summary: String(parsed.summary || '').trim(),
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints.map(String) : [],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: `تعذر التلخيص التلقائي (${msg}). تأكد من صلاحية GEMINI_API_KEY في Settings > Secrets.`,
    };
  }
}
