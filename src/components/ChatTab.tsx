import React, { useState, useRef, useEffect } from 'react';
import { Bot, ChevronDown, ChevronUp, ExternalLink, Globe, Send, Sparkles, User } from 'lucide-react';
import type { AppLanguage, ChatMessage, PublicAgentOption } from '../types';
import {
  formatNumber,
  formatTextNumbers,
  localizeAgentName,
  localizeAgentRole,
  localizeWelcomeMessage,
} from '../utils/i18n';

interface ChatTabProps {
  isAdmin: boolean;
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  onClearChat: () => Promise<void>;
  sending: boolean;
  agents?: PublicAgentOption[];
  selectedAgentId?: string;
  onSelectAgentId?: (id: string) => void;
  lang?: AppLanguage;
}

const QUICK_PROMPTS_STUDENT_AR = [
  'ما هي الدورات المتاحة حالياً؟',
  'أريد الاستفسار عن وضعي STU-101',
  'كيف أسجل في دورة تطوير الويب؟',
];

const QUICK_PROMPTS_STUDENT_EN = [
  'What courses are currently available?',
  'Check my status for STU-101',
  'How do I register for Web Development?',
];

const QUICK_PROMPTS_ADMIN_AR = [
  'أعطني ملخص الأكاديمية الحالي',
  'اعرض كافة الدورات والشُعب والمقاعد',
  'افحص حالة الطالب STU-101',
];

const QUICK_PROMPTS_ADMIN_EN = [
  'Give me the current academy summary',
  'List all courses, sections, and seats',
  'Inspect student STU-101 status',
];

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-inherit underline decoration-cyan-400/40 underline-offset-4">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          dir="ltr"
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-sky-500/10 dark:bg-cyan-400/10 text-[#0066FF] dark:text-[#00E5FF] font-mono text-xs border border-sky-300/40 dark:border-cyan-400/20"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedText(content: string) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 leading-relaxed text-[13.5px] sm:text-sm">
      {lines.map((line, i) => (
        <p key={i} dir="auto" className="whitespace-pre-wrap">
          {renderInlineFormatting(line)}
        </p>
      ))}
    </div>
  );
}

export const ChatTab: React.FC<ChatTabProps> = ({
  isAdmin,
  messages,
  onSendMessage,
  onClearChat,
  sending,
  agents = [],
  selectedAgentId,
  onSelectAgentId,
  lang = 'ar',
}) => {
  const [input, setInput] = useState('');
  const [openLogs, setOpenLogs] = useState<Record<number, boolean>>({});
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: sending ? 'auto' : 'smooth' });
  }, [messages, sending]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  const quickPrompts = isAdmin
    ? lang === 'en'
      ? QUICK_PROMPTS_ADMIN_EN
      : QUICK_PROMPTS_ADMIN_AR
    : lang === 'en'
    ? QUICK_PROMPTS_STUDENT_EN
    : QUICK_PROMPTS_STUDENT_AR;
  const showQuickPrompts = messages.length <= 1 && !sending;
  const activeAgent = agents.find((a) => a.id === selectedAgentId) || agents[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-blue-200/70 dark:border-blue-400/20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-b from-[#2B82FF] to-[#0E53D6] text-white flex items-center justify-center shadow-md shadow-blue-600/30">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
              {activeAgent?.name
                ? localizeAgentName(activeAgent.name, lang)
                : isAdmin
                ? lang === 'en'
                  ? 'Academy Admin Assistant'
                  : 'مساعد الأكاديمية الإداري'
                : lang === 'en'
                ? 'Acadex Smart Assistant'
                : 'مساعد Acadex الذكي'}
            </h2>
            {activeAgent?.roleTitle && (
              <p className="text-[11px] text-slate-500 dark:text-blue-200/75">
                {localizeAgentRole(activeAgent.roleTitle, lang)}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Professional Chat Box Container */}
      <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl flex flex-col shadow-[0_20px_50px_-15px_rgba(14,83,214,0.2)] dark:shadow-[0_24px_60px_-15px_rgba(2,8,28,0.65)] overflow-hidden">
        {/* Scrollable Messages Viewport (div:nth-of-type(2) > div:nth-of-type(1)) */}
        <div className="relative p-4 sm:p-6 space-y-5 min-h-[380px] max-h-[540px] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden bg-[radial-gradient(ellipse_at_top_right,rgba(43,130,255,0.08),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(59,130,246,0.18),transparent_60%)]">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const logsOpen = !!openLogs[idx];
            const isStreamingPlaceholder =
              sending && !isUser && idx === messages.length - 1 && !msg.content;
            const isCurrentlyStreaming =
              sending && !isUser && idx === messages.length - 1 && Boolean(msg.content);

            return (
              <div
                key={idx}
                className={`flex items-end gap-2.5 sm:gap-3 ${
                  isUser ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 bg-gradient-to-b from-[#2B82FF] to-[#0E53D6] text-white shadow-sm shadow-blue-600/35 ring-2 ring-[#EEF5FF] dark:ring-blue-950">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 transition-all ${
                    isUser
                      ? 'rounded-bl-sm bg-gradient-to-l from-[#247BFF] to-[#0D52D4] text-white shadow-md shadow-blue-600/30'
                      : 'rounded-br-sm bg-[#DCEBFF]/90 dark:bg-[#0D255B]/90 border border-blue-300/75 dark:border-blue-400/20 text-slate-800 dark:text-slate-100 shadow-xs'
                  }`}
                >
                  {!isUser && (
                    <div className="flex items-center gap-1.5 mb-1 text-[11px] font-bold text-[#1565FF] dark:text-[#60A5FA]">
                      <span>Acadex</span>
                      {isCurrentlyStreaming && (
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#60A5FA] animate-pulse" />
                      )}
                    </div>
                  )}

                  {isStreamingPlaceholder ? (
                    <div className="flex items-center gap-1.5 py-1.5 px-1">
                      <span className="w-2 h-2 rounded-full bg-[#2B82FF] dark:bg-[#60A5FA] animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-2 h-2 rounded-full bg-[#2B82FF] dark:bg-[#60A5FA] animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-2 h-2 rounded-full bg-[#2B82FF] dark:bg-[#60A5FA] animate-bounce" />
                    </div>
                  ) : (
                    renderFormattedText(
                      isUser
                        ? msg.content
                        : formatTextNumbers(localizeWelcomeMessage(msg.content, lang), lang),
                    )
                  )}

                  {!isUser && msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-blue-300/60 dark:border-blue-400/20 space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0E3A9E] dark:text-[#60A5FA]">
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {lang === 'en'
                            ? `Google Sources (${formatNumber(msg.sources.length, lang)})`
                            : `مصادر Google (${msg.sources.length})`}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.sources.slice(0, 6).map((src, sIdx) => (
                          <a
                            key={`${src.uri}-${sIdx}`}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 max-w-full px-2.5 py-1 rounded-full bg-[#C8DFFF] hover:bg-[#B4D3FF] dark:bg-[#061847] dark:hover:bg-[#0B2A75] border border-blue-300/80 dark:border-blue-400/25 text-[11px] font-medium text-[#0E3A9E] dark:text-blue-100 transition-colors"
                          >
                            <span className="truncate max-w-[180px]">{src.title || src.uri}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {isAdmin && msg.logs && msg.logs.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-blue-200/60 dark:border-blue-400/20">
                      <button
                        type="button"
                        onClick={() => setOpenLogs((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                        className="flex items-center gap-1.5 text-xs font-medium text-[#1565FF] dark:text-[#60A5FA] hover:underline cursor-pointer tabular-nums"
                      >
                        <span>
                          {lang === 'en'
                            ? `Tool Call Logs (${formatNumber(msg.logs.length, lang)})`
                            : `سجل استدعاء الأدوات (${msg.logs.length})`}
                        </span>
                        {logsOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {logsOpen && (
                        <div className="mt-2 space-y-2">
                          {msg.logs.map((log, lIdx) => (
                            <pre
                              key={lIdx}
                              dir="ltr"
                              className="text-left text-xs bg-[#030D24] border border-blue-400/20 rounded-xl p-3 overflow-x-auto text-sky-300 font-mono"
                            >
                              {JSON.stringify(log, null, 2)}
                            </pre>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 bg-[#C8DFFF] dark:bg-[#061847] text-[#0E3A9E] dark:text-blue-100 border border-blue-300/80 dark:border-blue-300/25">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {showQuickPrompts && (
            <div className="pt-2 flex flex-wrap items-center gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSendMessage(prompt)}
                  className="px-3.5 py-2 rounded-full border border-blue-300/80 dark:border-blue-300/25 bg-[#D6E7FF] dark:bg-[#061847]/90 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 text-xs font-medium text-[#0E3A9E] dark:text-blue-100 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Sleek Composer Bar */}
        <form
          onSubmit={handleSubmit}
          className="p-3 sm:p-4 border-t border-blue-300/70 dark:border-blue-300/20 bg-[#DCEBFF]/95 dark:bg-[#071C4F]/92"
        >
          <div className="flex items-center gap-2 rounded-full border border-blue-300/80 dark:border-blue-300/25 bg-[#F5F9FF] dark:bg-[#0B2568] px-2.5 py-1.5 shadow-xs focus-within:border-[#2B82FF] dark:focus-within:border-[#60A5FA] focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
            <input
              type="text"
              dir="auto"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Ask Acadex about courses, sections, or registration...'
                  : 'اسأل Acadex عن الدورات، الشُعب، أو التسجيل...'
              }
              disabled={sending}
              className="flex-1 min-h-[40px] px-3 py-1.5 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-blue-200/50 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="min-h-[38px] px-4 py-2 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white disabled:opacity-40 text-xs sm:text-sm font-bold transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Send' : 'إرسال'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
