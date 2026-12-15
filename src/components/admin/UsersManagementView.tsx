import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import type { AdminUserRecord, AppLanguage } from '../../types';
import {
  formatDateTime,
  formatNumber,
  localizeServerMessage,
  localizeStudentLabel,
} from '../../utils/i18n';

interface UsersManagementViewProps {
  users: AdminUserRecord[];
  currentUsername: string;
  roleFilter?: 'ALL' | 'admin' | 'student';
  openCreateSignal: number;
  onCreateUser: (payload: {
    username: string;
    fullName: string;
    email: string;
    password: string;
    role: 'admin' | 'student';
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onUpdateUser: (
    username: string,
    payload: {
      fullName?: string;
      email?: string;
      role?: 'admin' | 'student';
      isActive?: boolean;
      password?: string;
    },
  ) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onDeleteUser: (username: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  lang?: AppLanguage;
}

export const UsersManagementView: React.FC<UsersManagementViewProps> = ({
  users,
  currentUsername,
  roleFilter = 'ALL',
  openCreateSignal,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  lang = 'ar',
}) => {
  const isEn = lang === 'en';
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'student'>('student');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteUsername, setConfirmDeleteUsername] = useState<string | null>(null);

  useEffect(() => {
    if (openCreateSignal > 0) {
      openCreateModal();
    }
  }, [openCreateSignal]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingUser(null);
    setUsername('');
    setFullName('');
    setEmail('');
    setPassword('');
    setRole('student');
    setFormError(null);
  };

  const openEditModal = (u: AdminUserRecord) => {
    setModalMode('edit');
    setEditingUser(u);
    setUsername(u.username);
    setFullName(u.fullName);
    setEmail(u.email);
    setPassword('');
    setRole(u.role);
    setFormError(null);
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        localizeStudentLabel(u.fullName, 'en').toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    if (modalMode === 'create') {
      const res = await onCreateUser({
        username: username.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
        password: password.trim(),
        role,
      });
      setSubmitting(false);
      if (!res.ok) {
        setFormError(
          localizeServerMessage(res.error, lang) ||
            (isEn ? 'Unable to create user.' : 'تعذر إنشاء المستخدم.'),
        );
        return;
      }
      setBanner({
        type: 'ok',
        text:
          localizeServerMessage(res.message, lang) ||
          (isEn ? 'User added successfully.' : 'تمت إضافة المستخدم بنجاح.'),
      });
      setModalMode(null);
    } else if (modalMode === 'edit' && editingUser) {
      const res = await onUpdateUser(editingUser.username, {
        fullName: fullName.trim(),
        email: email.trim(),
        role,
        ...(password.trim() ? { password: password.trim() } : {}),
      });
      setSubmitting(false);
      if (!res.ok) {
        setFormError(
          localizeServerMessage(res.error, lang) ||
            (isEn ? 'Unable to update user.' : 'تعذر تحديث بيانات المستخدم.'),
        );
        return;
      }
      setBanner({
        type: 'ok',
        text:
          localizeServerMessage(res.message, lang) ||
          (isEn ? 'User details updated.' : 'تم تحديث بيانات المستخدم.'),
      });
      setModalMode(null);
    }
  };

  const handleToggleActive = async (u: AdminUserRecord) => {
    const res = await onUpdateUser(u.username, { isActive: !u.isActive });
    if (res.ok) {
      setBanner({
        type: 'ok',
        text:
          localizeServerMessage(res.message, lang) ||
          (isEn ? 'Account status updated.' : 'تم تحديث حالة الحساب.'),
      });
    } else {
      setBanner({
        type: 'err',
        text:
          localizeServerMessage(res.error, lang) ||
          (isEn ? 'Unable to change account status.' : 'تعذر تغيير حالة الحساب.'),
      });
    }
  };

  const handleConfirmDelete = async (target: string) => {
    const res = await onDeleteUser(target);
    setConfirmDeleteUsername(null);
    if (res.ok) {
      setBanner({
        type: 'ok',
        text:
          localizeServerMessage(res.message, lang) ||
          (isEn ? 'Account deleted successfully.' : 'تم حذف الحساب بنجاح.'),
      });
    } else {
      setBanner({
        type: 'err',
        text:
          localizeServerMessage(res.error, lang) ||
          (isEn ? 'Unable to delete account.' : 'تعذر حذف الحساب.'),
      });
    }
  };

  const adminCount = users.filter((u) => u.role === 'admin').length;
  const activeCount = users.filter((u) => u.isActive).length;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                {isEn ? 'Users & Permissions Management' : 'إدارة المستخدمين والصلاحيات'}
              </h2>
              <p className="text-xs text-blue-100/80 mt-0.5">
                {isEn
                  ? 'Create new accounts, adjust roles, and enable or disable platform access'
                  : 'إنشاء حسابات جديدة، تعديل الصلاحيات، تفعيل أو تعطيل الحسابات المرتبطة بالمنصة'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[40px] px-5 py-2 rounded-full bg-[#EEF5FF] text-[#062266] hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:text-white border border-blue-300/50 transition-all text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isEn ? 'Add New User' : 'إضافة مستخدم جديد'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
          <div className="rounded-2xl bg-white/8 border border-blue-300/20 p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-blue-100/80">
                {isEn ? 'Total Accounts' : 'إجمالي الحسابات'}
              </div>
              <div className="text-2xl font-bold text-white mt-0.5">{formatNumber(users.length, lang)}</div>
            </div>
            <Users className="w-5 h-5 text-[#60A5FA]" />
          </div>
          <div className="rounded-2xl bg-gradient-to-b from-[#2E86FF] to-[#0D52D6] border border-blue-200/40 p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-blue-100/90">
                {isEn ? 'Active Accounts' : 'الحسابات النشطة'}
              </div>
              <div className="text-2xl font-bold text-white mt-0.5">{formatNumber(activeCount, lang)}</div>
            </div>
            <UserCheck className="w-5 h-5 text-white" />
          </div>
          <div className="rounded-2xl bg-white/8 border border-blue-300/20 p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-blue-100/80">
                {isEn ? 'Admin Accounts' : 'حسابات المسؤولين'}
              </div>
              <div className="text-2xl font-bold text-white mt-0.5">{formatNumber(adminCount, lang)}</div>
            </div>
            <Shield className="w-5 h-5 text-emerald-300" />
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
          placeholder={isEn ? 'Search by name, email, or username...' : 'بحث بالاسم أو البريد أو اسم المستخدم...'}
          className={`w-full min-h-[40px] ${
            isEn ? 'pl-10 pr-4' : 'pr-10 pl-4'
          } py-1.5 rounded-full border border-blue-300/80 dark:border-blue-400/25 bg-[#EEF5FF] dark:bg-[#0A2363] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]`}
        />
      </div>

      {/* Users Table */}
      <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className={`w-full ${isEn ? 'text-left' : 'text-right'} text-xs whitespace-nowrap`}>
            <thead className="bg-[#DCEBFF] dark:bg-[#05143B]/90 text-slate-700 dark:text-blue-200 border-b border-blue-300/70 dark:border-blue-400/20">
              <tr>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'User' : 'المستخدم'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Email' : 'البريد الإلكتروني'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Role' : 'الصلاحية'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Status' : 'الحالة'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Last Sign-In' : 'آخر دخول'}</th>
                <th className="px-4 py-3.5 font-semibold">{isEn ? 'Actions' : 'الإجراءات'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-200/70 dark:divide-blue-400/15 tabular-nums">
              {filteredUsers.map((u) => {
                const isSelf = u.username === currentUsername;
                const confirmingDelete = confirmDeleteUsername === u.username;
                return (
                  <tr key={u.username} className="hover:bg-[#DCEBFF]/60 dark:hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {localizeStudentLabel(u.fullName, lang)}
                      </div>
                      <div className="font-mono text-[11px] text-[#1565FF] dark:text-[#60A5FA]">@{u.username}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700 dark:text-blue-100">{u.email}</td>
                    <td className="px-4 py-3 font-semibold">
                      <span
                        className={
                          u.role === 'admin'
                            ? 'text-[#1565FF] dark:text-[#60A5FA]'
                            : 'text-slate-700 dark:text-blue-100'
                        }
                      >
                        {u.role === 'admin'
                          ? isEn
                            ? 'System Admin'
                            : 'مسؤول النظام'
                          : isEn
                          ? 'Trainee'
                          : 'متدرب'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-bold ${
                          u.isActive ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'
                        }`}
                      >
                        {u.isActive ? (isEn ? 'Active' : 'نشط') : isEn ? 'Disabled' : 'معطل'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-blue-200/75">
                      {u.lastLoginAt
                        ? formatDateTime(u.lastLoginAt, lang, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : isEn
                        ? 'Never'
                        : 'لم يسجل بعد'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          title={isEn ? 'Edit' : 'تعديل'}
                          aria-label={isEn ? `Edit ${u.username}` : `تعديل ${u.username}`}
                          className="w-8 h-8 rounded-full border border-blue-300/80 dark:border-blue-400/30 text-[#1565FF] dark:text-[#60A5FA] hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleActive(u)}
                          title={
                            u.isActive
                              ? isEn
                                ? 'Disable account'
                                : 'تعطيل الحساب'
                              : isEn
                              ? 'Enable account'
                              : 'تفعيل الحساب'
                          }
                          aria-label={
                            u.isActive
                              ? isEn
                                ? `Disable ${u.username}`
                                : `تعطيل ${u.username}`
                              : isEn
                              ? `Enable ${u.username}`
                              : `تفعيل ${u.username}`
                          }
                          className="w-8 h-8 rounded-full border border-blue-300/80 dark:border-blue-400/30 text-slate-700 dark:text-blue-100 hover:bg-[#072364] dark:hover:bg-[#072364] hover:bg-gradient-to-b hover:from-[#0A3594] hover:via-[#072364] hover:to-[#04143B] hover:border-blue-400/35 hover:text-white transition-all disabled:opacity-40 flex items-center justify-center cursor-pointer"
                        >
                          {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        </button>
                        {!isSelf &&
                          (confirmingDelete ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(u.username)}
                                className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                {isEn ? 'Confirm Delete' : 'تأكيد الحذف'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUsername(null)}
                                className="px-2 py-1 rounded-full border border-blue-300/70 text-[11px] cursor-pointer"
                              >
                                {isEn ? 'Cancel' : 'إلغاء'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUsername(u.username)}
                              title={isEn ? 'Delete user' : 'حذف المستخدم'}
                              aria-label={isEn ? `Delete ${u.username}` : `حذف ${u.username}`}
                              className="w-8 h-8 rounded-full border border-rose-300/70 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500 dark:text-blue-200/75">
                    {isEn ? 'No accounts match your search.' : 'لا توجد حسابات مطابقة لمعايير البحث.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit User Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className={`w-full max-w-md rounded-3xl border border-blue-300/80 dark:border-blue-300/25 bg-[#EEF5FF] dark:bg-[#071D52] p-5 sm:p-6 shadow-2xl space-y-4 ${
              isEn ? 'text-left' : 'text-right'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {modalMode === 'create'
                  ? isEn
                    ? 'Add New User'
                    : 'إضافة مستخدم جديد'
                  : isEn
                  ? `Edit Account: ${editingUser?.username}`
                  : `تعديل الحساب: ${editingUser?.username}`}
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
              {modalMode === 'create' && (
                <div className="space-y-1">
                  <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                    {isEn ? 'Username (English)' : 'اسم المستخدم (إنجليزي)'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="student_ali"
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white font-mono text-left focus:outline-none focus:border-[#2B82FF]"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Full Name' : 'الاسم الكامل'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isEn ? 'Ahmad Mohammad' : 'أحمد محمد'}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                  {isEn ? 'Email Address' : 'البريد الإلكتروني'}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@acadex.local"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white font-mono text-left focus:outline-none focus:border-[#2B82FF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                    {isEn ? 'Role' : 'الدور الوظيفي'}
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value === 'admin' ? 'admin' : 'student')}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                  >
                    <option value="student">{isEn ? 'Trainee' : 'متدرب'}</option>
                    <option value="admin">{isEn ? 'Admin' : 'مسؤول'}</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                    {modalMode === 'create'
                      ? isEn
                        ? 'Password'
                        : 'كلمة المرور'
                      : isEn
                      ? 'New Password (optional)'
                      : 'كلمة مرور جديدة (اختياري)'}
                  </label>
                  <input
                    type="password"
                    required={modalMode === 'create'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-white dark:bg-[#05143B] text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                  />
                </div>
              </div>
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
                    ? 'Create User'
                    : 'إنشاء المستخدم'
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
