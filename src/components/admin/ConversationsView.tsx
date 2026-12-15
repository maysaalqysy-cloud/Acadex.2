import React, { useEffect, useMemo, useState } from 'react';
import { Bot, MessageSquare, Search, Trash2, User } from 'lucide-react';
import type { AdminConversation, AppLanguage, ChatMessage, PublicAgentOption } from '../../types';
import { ChatTab } from '../ChatTab';
import {
  formatNumber,
  formatTextNumbers,
  localizeAgentName,
  localizeServerMessage,
  localizeStudentLabel,
  localizeWelcomeMessage,
} from '../../utils/i18n';

interface ConversationsViewProps {
  conversations: AdminConversation[];
  adminMessages: ChatMessage[];
  agents: PublicAgentOption[];
  selectedAgentId: string;
  onSelectAgentId: (id: string) => void;
  onSendMessage: (text: string) => Promise<void>;
  onClearOwnChat: () => Promise<void>;
  sendingChat: boolean;
  onDeleteConversation: (username: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  forceLiveSignal?: number;
  mode?: 'logs' | 'live';
  onChangeMode?: (mode: 'logs' | 'live') => void;
  lang?: AppLanguage;
}

export const ConversationsView: React.FC<ConversationsViewProps> = ({
  conversations,
  adminMessages,
  agents,
  selectedAgentId,
  onSelectAgentId,
  onSendMessage,
  onClearOwnChat,
  sendingChat,
  onDeleteConversation,
  forceLiveSignal = 0,
  mode: controlledMode,
  onChangeMode,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const [internalMode, setInternalMode] = useState<'logs' | 'live'>('logs');
  const mode = controlledMode ?? internalMode;
  const setMode = (next: 'logs' | 'live') => {
    setInternalMode(next);
    onChangeMode?.(next);
  };

  useEffect(() => {
    if (forceLiveSignal > 0) {
      setMode('live');
    }
  }, [forceLiveSignal]);

  const [search, setSearch] = useState('');
  const [selectedUsername, setSelectedUsername] = useState<string>(conversations[0]?.username || '');
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.username.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        localizeStudentLabel(c.fullName, 'en').toLowerCase().includes(q) ||
        c.agentName.toLowerCase().includes(q) ||
        localizeAgentName(c.agentName, 'en').toLowerCase().includes(q),
    );
  }, [conversations, search]);

  const activeConversation =
    filteredConversations.find((c) => c.username === selectedUsername) || filteredConversations[0] || null;

  const handleClearUserConversation = async (uname: string) => {
    const res = await onDeleteConversation(uname);
    setFeedback(
      res.ok
        ? localizeServerMessage(res.message, lang) ||
            (isEn ? 'Conversation cleared.' : 'تم مسح المحادثة.')
        : localizeServerMessage(res.error, lang) ||
            (isEn ? 'Unable to clear conversation.' : 'تعذر مسح المحادثة.'),
    );
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-2xl border border-blue-300 dark:border-blue-400/30 bg-[#EEF5FF] dark:bg-[#0A2363] px-4 py-2.5 text-xs text-slate-800 dark:text-blue-100">
          {feedback}
        </div>
      )}

      {mode === 'live' ? (
        <ChatTab
          isAdmin
          messages={adminMessages}
          onSendMessage={onSendMessage}
          onClearChat={onClearOwnChat}
          sending={sendingChat}
          agents={agents}
          selectedAgentId={selectedAgentId}
          onSelectAgentId={onSelectAgentId}
          lang={lang}
        />
      ) : conversations.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-blue-300/80 dark:border-blue-300/25 bg-[#EEF5FF]/85 dark:bg-[#0A2363]/75 p-10 text-center space-y-3">
          <MessageSquare className="w-8 h-8 text-[#2B82FF] mx-auto opacity-80" />
          <div className="text-sm font-bold text-slate-800 dark:text-white">
            {isEn ? 'No active conversations logged yet' : 'لا توجد محادثات نشطة مسجلة حالياً'}
          </div>
          <p className="text-xs text-slate-500 dark:text-blue-200/75 max-w-md mx-auto">
            {isEn
              ? 'User conversations with AI agents are stored here during their session and cleared automatically when they sign out.'
              : 'تُحفظ محادثات المستخدمين هنا أثناء تفاعلهم مع الوكلاء الذكيين، وتُحذف تلقائياً عند تسجيل خروجهم.'}
          </p>
          <button
            type="button"
            onClick={() => setMode('live')}
            className="min-h-[38px] px-5 py-1.5 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all text-xs font-bold cursor-pointer"
          >
            {isEn ? 'Start New Chat with Agent' : 'بدء محادثة جديدة مع الوكيل'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Threads List */}
          <div className="lg:col-span-4 rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-4 space-y-3 shadow-sm">
            <div className="relative">
              <Search
                className={`w-3.5 h-3.5 text-slate-400 dark:text-blue-200/70 absolute ${
                  isEn ? 'left-3' : 'right-3'
                } top-1/2 -translate-y-1/2 pointer-events-none`}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isEn ? 'Search by user or agent...' : 'بحث بالمستخدم أو الوكيل...'}
                className={`w-full min-h-[38px] ${
                  isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'
                } py-1.5 rounded-full border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-xs focus:outline-none focus:border-[#2B82FF]`}
              />
            </div>

            <div className="divide-y divide-blue-200/70 dark:divide-blue-400/15 max-h-[460px] overflow-y-auto">
              {filteredConversations.map((conv) => {
                const isSelected = activeConversation?.username === conv.username;
                return (
                  <button
                    key={conv.username}
                    type="button"
                    onClick={() => setSelectedUsername(conv.username)}
                    className={`w-full ${
                      isEn ? 'text-left' : 'text-right'
                    } p-3 rounded-2xl transition-all cursor-pointer hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white ${
                      isSelected
                        ? 'bg-[#DCEBFF] dark:bg-[#103896] text-[#0E3A9E] dark:text-white border border-[#2B82FF]/50'
                        : 'text-slate-800 dark:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">
                        {localizeStudentLabel(conv.fullName, lang)}
                      </span>
                      <span className="text-[11px] tabular-nums opacity-85">
                        {isEn
                          ? `${formatNumber(conv.userMessagesCount, lang)} ${
                              conv.userMessagesCount === 1 ? 'prompt' : 'prompts'
                            }`
                          : `${conv.userMessagesCount} سؤال`}
                      </span>
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 truncate ${
                        isSelected ? 'text-blue-700 dark:text-blue-100' : 'text-slate-500 dark:text-blue-200/75'
                      }`}
                    >
                      @{conv.username} · {localizeAgentName(conv.agentName, lang)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conversation Transcript */}
          <div className="lg:col-span-8 rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 space-y-4 shadow-sm">
            {activeConversation ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-blue-200/70 dark:border-blue-400/20">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {localizeStudentLabel(activeConversation.fullName, lang)} (@{activeConversation.username})
                    </div>
                    <div className="text-xs text-slate-500 dark:text-blue-200/75 tabular-nums">
                      {isEn
                        ? `Agent: ${localizeAgentName(activeConversation.agentName, lang)} · Total Messages: ${formatNumber(
                            activeConversation.messagesCount,
                            lang,
                          )}`
                        : `الوكيل: ${activeConversation.agentName} · إجمالي الرسائل: ${activeConversation.messagesCount}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleClearUserConversation(activeConversation.username)}
                    className="min-h-[34px] px-3.5 py-1 rounded-full border border-rose-300/80 dark:border-rose-500/35 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Clear Conversation' : 'مسح المحادثة'}</span>
                  </button>
                </div>

                <div className={`space-y-3 max-h-[440px] overflow-y-auto ${isEn ? 'pr-1' : 'pl-1'}`}>
                  {activeConversation.messages.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.role === 'assistant' && (
                        <div className="w-7 h-7 rounded-xl bg-[#2B82FF] text-white flex items-center justify-center shrink-0">
                          <Bot className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-gradient-to-l from-[#247BFF] to-[#0D52D4] text-white'
                            : 'bg-[#DCEBFF]/90 dark:bg-[#05143B] border border-blue-300/70 dark:border-blue-400/20 text-slate-800 dark:text-blue-50'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">
                          {formatTextNumbers(localizeWelcomeMessage(msg.content, lang), lang)}
                        </p>
                        {msg.logsCount > 0 && (
                          <div className="mt-1.5 text-[10px] opacity-75 tabular-nums">
                            {isEn
                              ? `Tool calls: ${formatNumber(msg.logsCount, lang)}`
                              : `أدوات مستدعاة: ${msg.logsCount}`}
                          </div>
                        )}
                      </div>
                      {msg.role === 'user' && (
                        <div className="w-7 h-7 rounded-xl bg-[#C8DFFF] dark:bg-[#061847] text-[#0E3A9E] dark:text-blue-100 flex items-center justify-center shrink-0">
                          <User className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-blue-200/75">
                {isEn ? 'Select a conversation from the list to inspect details.' : 'اختر محادثة من القائمة لعرض تفاصيلها.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
