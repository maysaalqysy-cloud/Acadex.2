import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { AiAgentRecord, AppLanguage } from '../../types';
import {
  formatNumber,
  localizeAgentDesc,
  localizeAgentName,
  localizeAgentRole,
  localizeServerMessage,
} from '../../utils/i18n';

interface AiAgentsViewProps {
  agents: AiAgentRecord[];
  openCreateSignal: number;
  selectedAgentToEdit: AiAgentRecord | null;
  onClearSelectedAgentToEdit: () => void;
  onCreateAgent: (payload: {
    name: string;
    roleTitle: string;
    description: string;
    systemPrompt: string;
    model: string;
    status: 'active' | 'paused';
    isDefault: boolean;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdateAgent: (
    id: string,
    payload: Partial<{
      name: string;
      roleTitle: string;
      description: string;
      systemPrompt: string;
      model: string;
      status: 'active' | 'paused';
      isDefault: boolean;
    }>,
  ) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onDeleteAgent: (id: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  lang?: AppLanguage;
}

export const AiAgentsView: React.FC<AiAgentsViewProps> = ({
  agents,
  openCreateSignal,
  selectedAgentToEdit,
  onClearSelectedAgentToEdit,
  onCreateAgent,
  onUpdateAgent,
  onDeleteAgent,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const modelOptions = [
    {
      id: 'gemini-3.5-flash-lite',
      label: isEn ? 'gemini-3.5-flash-lite (Fast & Lightweight)' : 'gemini-3.5-flash-lite (سريع وخفيف)',
    },
    {
      id: 'gemini-3-flash-preview',
      label: isEn ? 'gemini-3-flash-preview (Balanced Analysis)' : 'gemini-3-flash-preview (متوازن للتحليل)',
    },
    {
      id: 'gemini-2.5-flash',
      label: isEn ? 'gemini-2.5-flash (Standard)' : 'gemini-2.5-flash (قياسي)',
    },
  ];

  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingAgent, setEditingAgent] = useState<AiAgentRecord | null>(null);

  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [model, setModel] = useState('gemini-3.5-flash-lite');
  const [status, setStatus] = useState<'active' | 'paused'>('active');
  const [isDefault, setIsDefault] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingAgent(null);
    setName('');
    setRoleTitle('');
    setDescription('');
    setSystemPrompt('');
    setModel('gemini-3.5-flash-lite');
    setStatus('active');
    setIsDefault(false);
    setFormError(null);
  };

  const openEditModal = (agent: AiAgentRecord) => {
    setModalMode('edit');
    setEditingAgent(agent);
    setName(agent.name);
    setRoleTitle(agent.roleTitle);
    setDescription(agent.description);
    setSystemPrompt(agent.systemPrompt);
    setModel(agent.model || 'gemini-3.5-flash-lite');
    setStatus(agent.status);
    setIsDefault(Boolean(agent.isDefault));
    setFormError(null);
  };

  useEffect(() => {
    if (openCreateSignal > 0) {
      openCreateModal();
    }
  }, [openCreateSignal]);

  useEffect(() => {
    if (selectedAgentToEdit) {
      openEditModal(selectedAgentToEdit);
      onClearSelectedAgentToEdit();
    }
  }, [selectedAgentToEdit, onClearSelectedAgentToEdit]);

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return agents;
    return agents.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        localizeAgentName(a.name, 'en').toLowerCase().includes(q) ||
        a.roleTitle.toLowerCase().includes(q) ||
        localizeAgentRole(a.roleTitle, 'en').toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        localizeAgentDesc(a.description, 'en').toLowerCase().includes(q),
    );
  }, [agents, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    if (modalMode === 'create') {
      const res = await onCreateAgent({
        name: name.trim(),
        roleTitle: roleTitle.trim(),
        description: description.trim(),
        systemPrompt: systemPrompt.trim(),
        model,
        status,
        isDefault,
      });
      setSubmitting(false);
      if (!res.ok) {
        setFormError(
          localizeServerMessage(res.error, lang) ||
            (isEn ? 'Unable to create agent.' : 'تعذر إنشاء الوكيل.'),
        );
        return;
      }
      setBanner({
        type: 'ok',
        text:
          localizeServerMessage(res.message, lang) ||
          (isEn ? 'AI agent created successfully.' : 'تم إنشاء الوكيل الذكي بنجاح.'),
      });
      setModalMode(null);
    } else if (modalMode === 'edit' && editingAgent) {
      const res = await onUpdateAgent(editingAgent.id, {
        name: name.trim(),
        roleTitle: roleTitle.trim(),
        description: description.trim(),
        systemPrompt: systemPrompt.trim(),
        model,
        status,
        isDefault,
      });
      setSubmitting(false);
      if (!res.ok) {
        setFormError(
          localizeServerMessage(res.error, lang) ||
            (isEn ? 'Unable to update agent.' : 'تعذر تحديث الوكيل.'),
        );
        return;
      }
      setBanner({
        type: 'ok',
        text:
          localizeServerMessage(res.message, lang) ||
          (isEn ? 'Agent updated successfully.' : 'تم تحديث الوكيل بنجاح.'),
      });
      setModalMode(null);
    }
  };

  const handleToggleStatus = async (agent: AiAgentRecord) => {
    const nextStatus = agent.status === 'active' ? 'paused' : 'active';
    const res = await onUpdateAgent(agent.id, { status: nextStatus });
    if (res.ok) {
      setBanner({
        type: 'ok',
        text:
          localizeServerMessage(res.message, lang) ||
          (isEn ? 'Agent operational status updated.' : 'تم تحديث حالة التشغيل.'),
      });
    } else {
      setBanner({
        type: 'err',
        text:
          localizeServerMessage(res.error, lang) ||
          (isEn ? 'Unable to change agent status.' : 'تعذر تغيير حالة التشغيل.'),
      });
    }
  };

  const handleConfirmDelete = async (id: string) => {
    const res = await onDeleteAgent(id);
    setConfirmDeleteId(null);
    if (res.ok) {
      setBanner({
        type: 'ok',
        text:
          localizeServerMessage(res.message, lang) ||
          (isEn ? 'Agent deleted successfully.' : 'تم حذف الوكيل بنجاح.'),
      });
    } else {
      setBanner({
        type: 'err',
        text:
          localizeServerMessage(res.error, lang) ||
          (isEn ? 'Unable to delete agent.' : 'تعذر حذف الوكيل.'),
      });
    }
  };

  const activeCount = agents.filter((a) => a.status === 'active').length;
  const totalConv = agents.reduce((sum, a) => sum + Number(a.conversationsCount || 0), 0);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                {isEn ? 'AI Agents Management' : 'إدارة الوكلاء الذكيين (AI Agents)'}
              </h2>
              <p className="text-xs text-blue-100/80 mt-0.5">
                {isEn
                  ? 'Configure agents, customize system prompts, track conversation counts, and toggle runtime state'
                  : 'تهيئة الوكلاء، تخصيص التعليمات النظامية، متابعة عدد المحادثات، والتحكم بالتشغيل الفوري'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[40px] px-5 py-2 rounded-full bg-[#EEF5FF] text-[#062266] hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white border border-blue-300/50 transition-all text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{isEn ? 'Create AI Agent' : 'إنشاء وكيل ذكي'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
          <div className="rounded-2xl bg-white/8 border border-blue-300/20 p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-blue-100/80">
                {isEn ? 'Total Agents' : 'إجمالي الوكلاء'}
              </div>
              <div className="text-2xl font-bold text-white mt-0.5">{formatNumber(agents.length, lang)}</div>
            </div>
            <Bot className="w-5 h-5 text-[#60A5FA]" />
          </div>
          <div className="rounded-2xl bg-gradient-to-b from-[#2E86FF] to-[#0D52D6] border border-blue-200/40 p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-blue-100/90">
                {isEn ? 'Active Agents' : 'وكلاء نشطون'}
              </div>
              <div className="text-2xl font-bold text-white mt-0.5">{formatNumber(activeCount, lang)}</div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-white" />
          </div>
          <div className="rounded-2xl bg-white/8 border border-blue-300/20 p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-blue-100/80">
                {isEn ? 'Logged Agent Conversations' : 'محادثات الوكلاء المسجلة'}
              </div>
              <div className="text-2xl font-bold text-white mt-0.5">{formatNumber(totalConv, lang)}</div>
            </div>
            <Star className="w-5 h-5 text-amber-300" />
          </div>
        </div>
      </section>

      {banner && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm border flex items-center justify-between gap-3 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label={isEn ? 'Dismiss notice' : 'إغلاق التنبيه'}
            className="cursor-pointer opacity-75 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative w-full sm:w-80">
        <Search
          className={`w-4 h-4 text-slate-400 dark:text-blue-200/70 absolute ${
            isEn ? 'left-3.5' : 'right-3.5'
          } top-1/2 -translate-y-1/2 pointer-events-none`}
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isEn ? 'Search by agent name or role...' : 'ابحث باسم الوكيل أو وظيفته...'}
          className={`w-full min-h-[40px] ${
            isEn ? 'pl-10 pr-4' : 'pr-10 pl-4'
          } py-1.5 rounded-full border border-blue-300/80 dark:border-blue-400/25 bg-[#EEF5FF] dark:bg-[#0A2363] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]`}
        />
      </div>

      {/* Agents Grid */}
      {filteredAgents.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-blue-300/80 dark:border-blue-300/25 bg-[#EEF5FF]/80 dark:bg-[#0A2363]/70 p-8 text-center text-sm text-slate-500 dark:text-blue-200/75">
          {isEn ? 'No agents match your search.' : 'لا توجد وكلاء مطابقون للبحث.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAgents.map((agent) => {
            const confirming = confirmDeleteId === agent.id;
            const agentTitle = localizeAgentName(agent.name, lang);
            return (
              <article
                key={agent.id}
                className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                          agent.status === 'active'
                            ? 'bg-gradient-to-b from-[#2B82FF] to-[#0E53D6] text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        <Bot className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">{agentTitle}</h3>
                          {agent.isDefault && (
                            <span className="text-[11px] font-bold text-[#1565FF] dark:text-[#60A5FA]">
                              · {isEn ? 'Default' : 'الافتراضي'}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                          {localizeAgentRole(agent.roleTitle, lang)}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-bold whitespace-nowrap ${
                        agent.status === 'active'
                          ? 'text-emerald-600 dark:text-emerald-300'
                          : 'text-amber-600 dark:text-amber-300'
                      }`}
                    >
                      {agent.status === 'active'
                        ? isEn
                          ? 'Active'
                          : 'يعمل بنشاط'
                        : isEn
                        ? 'Paused'
                        : 'متوقف'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-blue-100/85 leading-relaxed">
                    {localizeAgentDesc(agent.description, lang)}
                  </p>

                  <div className="rounded-2xl bg-[#DCEBFF]/75 dark:bg-[#05143B]/80 border border-blue-200/80 dark:border-blue-400/20 px-3.5 py-2.5 grid grid-cols-3 gap-2 text-xs tabular-nums">
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-blue-200/65">
                        {isEn ? 'Conversations' : 'المحادثات'}
                      </div>
                      <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                        {formatNumber(agent.conversationsCount, lang)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-blue-200/65">
                        {isEn ? 'Replies' : 'الردود'}
                      </div>
                      <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                        {formatNumber(agent.messagesCount, lang)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-blue-200/65">
                        {isEn ? 'Model' : 'النموذج'}
                      </div>
                      <div className="font-mono text-[11px] font-semibold text-[#1565FF] dark:text-[#60A5FA] truncate mt-0.5">
                        {agent.model}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-200/70 dark:border-blue-400/15">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(agent)}
                      className="min-h-[34px] px-3.5 py-1 rounded-full bg-[#DCEBFF] dark:bg-white/10 border border-blue-300/75 dark:border-blue-300/25 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all text-xs font-bold text-[#0E3A9E] dark:text-white flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Edit' : 'تعديل'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(agent)}
                      className="min-h-[34px] px-3.5 py-1 rounded-full border border-blue-300/80 dark:border-blue-400/25 text-xs font-semibold text-slate-700 dark:text-blue-100 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      {agent.status === 'active' ? (
                        <>
                          <PauseCircle className="w-3.5 h-3.5 text-amber-500" />
                          <span>{isEn ? 'Pause' : 'إيقاف مؤقت'}</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{isEn ? 'Activate' : 'تشغيل'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {agents.length > 1 &&
                    (confirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(agent.id)}
                          className="px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {isEn ? 'Confirm Delete' : 'تأكيد الحذف'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded-full border border-blue-300/70 text-[11px] cursor-pointer"
                        >
                          {isEn ? 'Cancel' : 'إلغاء'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(agent.id)}
                        title={isEn ? 'Delete agent' : 'حذف الوكيل'}
                        aria-label={isEn ? `Delete ${agentTitle}` : `حذف ${agent.name}`}
                        className="w-8 h-8 rounded-full border border-rose-300/70 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Agent Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className={`w-full max-w-lg rounded-3xl border border-blue-300/80 dark:border-blue-300/25 bg-[#EEF5FF] dark:bg-[#071D52] p-5 sm:p-6 shadow-2xl space-y-4 ${
              isEn ? 'text-left' : 'text-right'
            } max-h-[90vh] overflow-y-auto`}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {modalMode === 'create'
                  ? isEn
                    ? 'Create New AI Agent'
                    : 'إنشاء وكيل ذكي جديد'
                  : isEn
                  ? `Edit Agent: ${localizeAgentName(editingAgent?.name, lang)}`
                  : `تعديل الوكيل: ${editingAgent?.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label={isEn ? 'Close' : 'إغلاق'}
                className="w-8 h-8 rounded-full bg-blue-100/70 dark:bg-white/10 text-slate-700 dark:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                    {isEn ? 'Agent Name' : 'اسم الوكيل'}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isEn ? 'Admissions & Enrollment Advisor' : 'مستشار القبول والتسجيل'}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                    {isEn ? 'Role Title' : 'المسمى الوظيفي'}
                  </label>
                  <input
                    type="text"
                    required
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder={isEn ? 'Trainee Guidance' : 'إرشاد المتدربين'}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Agent Description' : 'وصف وظيفة الوكيل'}
                </label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Explains available courses and answers prerequisite questions...'
                      : 'يشرح الدورات المتاحة ويجيب عن المتطلبات المسبقة...'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'System Prompt' : 'التوجيه البرمجي (System Prompt)'}
                </label>
                <textarea
                  rows={3}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  placeholder="Focus on helping trainees select the best course..."
                  className="w-full px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                    {isEn ? 'Model' : 'النموذج'}
                  </label>
                  <select
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                  >
                    {modelOptions.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                    {isEn ? 'Runtime Status' : 'حالة التشغيل'}
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value === 'paused' ? 'paused' : 'active')}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                  >
                    <option value="active">{isEn ? 'Active' : 'يعمل بنشاط'}</option>
                    <option value="paused">{isEn ? 'Paused' : 'متوقف مؤقتاً'}</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="w-4 h-4 accent-[#2B82FF]"
                />
                <span className="text-slate-700 dark:text-blue-100 font-medium">
                  {isEn ? 'Set as default agent for new conversations' : 'تعيين كوكيل افتراضي للمحادثات الجديدة'}
                </span>
              </label>
            </div>

            {formError && (
              <div className="rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {formError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="min-h-[38px] px-4 py-1.5 rounded-full border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#061847] text-slate-700 dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white transition-all text-xs font-semibold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[38px] px-5 py-1.5 rounded-full bg-[#DCEBFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-white hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? isEn
                    ? 'Saving...'
                    : 'جاري الحفظ...'
                  : modalMode === 'create'
                  ? isEn
                    ? 'Create Agent'
                    : 'إنشاء الوكيل'
                  : isEn
                  ? 'Save Changes'
                  : 'حفظ التعديلات'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
