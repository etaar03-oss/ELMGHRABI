import React, { useState } from 'react';
import {
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  Copy,
  Search,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Save,
  CheckSquare,
} from 'lucide-react';
import { PERMISSION_GROUPS, ALL_PERMISSION_IDS } from '../data/permissionsSchema';
import { useApp } from '../context/AppContext';

export function RolesPermissionsPage() {
  const { roles, saveRole, removeRole, isCompanyAdmin, hasPermission, showToast, t } = useApp();
  const canCreateRole = isCompanyAdmin || hasPermission('roles.create');
  const canEditRole = isCompanyAdmin || hasPermission('roles.update');
  const canDeleteRole = isCompanyAdmin || hasPermission('roles.delete');
  const [view, setView] = useState('list'); // 'list' | 'editor'
  const [editingId, setEditingId] = useState(null);
  const [roleName, setRoleName] = useState('');
  const [selectedPerms, setSelectedPerms] = useState([]);
  const [blockSearch, setBlockSearch] = useState('');
  const [openGroups, setOpenGroups] = useState(() =>
    Object.fromEntries(PERMISSION_GROUPS.map((g, i) => [g.id, i < 5]))
  );
  const [listSearch, setListSearch] = useState('');

  const openCreate = () => {
    setEditingId(null);
    setRoleName('');
    setSelectedPerms([]);
    setBlockSearch('');
    setView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEdit = (role) => {
    setEditingId(role.id);
    setRoleName(role.name);
    setSelectedPerms([...(role.permissions || [])]);
    setBlockSearch('');
    setView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const duplicateRole = async (role) => {
    await saveRole({
      name: `${role.name} (نسخة)`,
      isSystem: false,
      permissions: [...(role.permissions || [])],
    });
  };

  const toggleItem = (group, item) => {
    setSelectedPerms((prev) => {
      const has = prev.includes(item.id);
      if (item.radioGroup) {
        // Exclusive radio within same radioGroup
        const sameRadioIds = group.items
          .filter((x) => x.radioGroup === item.radioGroup)
          .map((x) => x.id);
        const withoutGroup = prev.filter((id) => !sameRadioIds.includes(id));
        return has ? withoutGroup : [...withoutGroup, item.id];
      }
      return has ? prev.filter((id) => id !== item.id) : [...prev, item.id];
    });
  };

  const toggleSelectAllGroup = (group) => {
    const groupIds = group.items.map((i) => i.id);
    const allSelected = groupIds.every((id) => selectedPerms.includes(id));

    setSelectedPerms((prev) => {
      if (allSelected) {
        return prev.filter((id) => !groupIds.includes(id));
      }
      // For radio groups inside Select All, pick the first option of each radio group + all regular checkboxes
      const seenRadios = new Set();
      const toAdd = [];
      group.items.forEach((item) => {
        if (item.radioGroup) {
          if (!seenRadios.has(item.radioGroup)) {
            seenRadios.add(item.radioGroup);
            toAdd.push(item.id);
          }
        } else {
          toAdd.push(item.id);
        }
      });
      const withoutGroup = prev.filter((id) => !groupIds.includes(id));
      return [...withoutGroup, ...toAdd];
    });
  };

  const expandAll = () =>
    setOpenGroups(Object.fromEntries(PERMISSION_GROUPS.map((g) => [g.id, true])));
  const collapseAll = () =>
    setOpenGroups(Object.fromEntries(PERMISSION_GROUPS.map((g) => [g.id, false])));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!roleName.trim()) {
      showToast(t('يرجى إدخال اسم الصلاحية', 'Please enter role name'), 'info');
      return;
    }
    await saveRole({
      id: editingId || undefined,
      name: roleName.trim(),
      isSystem: false,
      permissions: selectedPerms,
    });
    setView('list');
  };

  // =========================================================================
  // EDITOR VIEW (Exact Cash Cloud https://cashcl.com/roles/create)
  // =========================================================================
  if (view === 'editor') {
    const q = blockSearch.trim().toLowerCase();
    const visibleGroups = PERMISSION_GROUPS.filter(
      (g) =>
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.items.some((i) => i.label.toLowerCase().includes(q))
    );

    return (
      <form onSubmit={handleSave} className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => setView('list')}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-600 hover:underline mb-1 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              {t('العودة لقائمة الأدوار والصلاحيات', 'Back to Roles List')}
            </button>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-emerald-600" />
              {editingId ? t('تعديل الصلاحية', 'Edit Role Permissions') : t('إضافة صلاحيات', 'Add Role Permissions')}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-black border border-blue-200">
              {selectedPerms.length} / {ALL_PERMISSION_IDS.length} {t('صلاحية محددة', 'selected')}
            </span>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs sm:text-sm font-extrabold shadow-md cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {t('حفظ', 'Save')}
            </button>
          </div>
        </div>

        {/* Role Name + Search + Expand/Collapse All Bar */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                {t('اسم الصلاحية:*', 'Role Name:*')}
              </label>
              <input
                required
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder={t('اسم الصلاحية (مثال: كاشير فرع، مدير مبيعات، محاسب...)', 'Role Name...')}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 text-sm font-bold outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                {t('أذونات (بحث في البلوكات)', 'Filter Permission Blocks')}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  value={blockSearch}
                  onChange={(e) => setBlockSearch(e.target.value)}
                  placeholder={t('بحث في البلوكات والصلاحيات…', 'Search blocks or permissions...')}
                  className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 text-sm outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={expandAll}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                {t('توسيع الكل', 'Expand All')}
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                {t('طي الكل', 'Collapse All')}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedPerms(ALL_PERMISSION_IDS)}
                className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-extrabold cursor-pointer"
              >
                {t('تحديد كل الصلاحيات', 'Select All')}
              </button>
              <button
                type="button"
                onClick={() => setSelectedPerms([])}
                className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-bold cursor-pointer"
              >
                {t('إلغاء تحديد الكل', 'Clear All')}
              </button>
            </div>
          </div>
        </div>

        {/* All 27 Permission Group Accordion Cards */}
        <div className="space-y-3">
          {visibleGroups.map((group) => {
            const countSelected = group.items.filter((i) => selectedPerms.includes(i.id)).length;
            const totalInGroup = group.items.length;
            const isOpen = openGroups[group.id] || Boolean(q);
            const allChecked = countSelected > 0 && countSelected >= group.items.filter((i) => !i.radioGroup).length && countSelected > 0;

            return (
              <div
                key={group.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
              >
                {/* Accordion Card Header */}
                <div className="px-4 py-3.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                    }
                    className="flex items-center gap-2.5 text-start flex-1 min-w-[200px] cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center shrink-0">
                      <CheckSquare className="w-4 h-4" />
                    </span>
                    <span className="font-black text-sm text-slate-900">{group.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-black font-mono ${
                        countSelected > 0
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200/80 text-slate-500'
                      }`}
                    >
                      {countSelected}/{totalInGroup}
                    </span>
                  </button>

                  <div className="flex items-center gap-3">
                    {group.hasSelectAll && (
                      <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-700 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={allChecked}
                          onChange={() => toggleSelectAllGroup(group)}
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>{t('اختر الكل', 'Select All')}</span>
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setOpenGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                      }
                      className="p-1 rounded-lg hover:bg-slate-200/70 text-slate-500 cursor-pointer"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </div>
                </div>

                {/* Group Checkboxes / Radios */}
                {isOpen && (
                  <div className="p-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 border-t border-slate-100">
                    {group.items.map((item) => {
                      const checked = selectedPerms.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs font-bold transition cursor-pointer select-none ${
                            checked
                              ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                              : 'bg-slate-50/40 border-slate-200/80 text-slate-600 hover:bg-white'
                          }`}
                        >
                          <input
                            type={item.radioGroup ? 'radio' : 'checkbox'}
                            name={item.radioGroup ? `${group.id}_${item.radioGroup}` : undefined}
                            checked={checked}
                            onChange={() => toggleItem(group, item)}
                            className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="leading-snug">{item.label}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Submit Bar */}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setView('list')}
            className="px-5 py-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 cursor-pointer"
          >
            {t('إلغاء', 'Cancel')}
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl gradient-brand-rtl text-white text-sm font-extrabold shadow-lg cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {t('حفظ الصلاحية', 'Save Role')}
          </button>
        </div>
      </form>
    );
  }

  // =========================================================================
  // LIST VIEW (Exact Cash Cloud https://cashcl.com/roles)
  // =========================================================================
  const filteredRoles = roles.filter((r) =>
    (r.name || '').toLowerCase().includes(listSearch.trim().toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            {t('الأدوار والصلاحيات (إدارة الأدوار والصلاحيات)', 'Roles & Permissions Management')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('تحكم دقيق في 27 مجموعة صلاحيات (أكثر من 155 إذن تفصيلي) محفوظة على Firebase.', 'Granular control across 27 permission groups synced with Firebase.')}
          </p>
        </div>

        {canCreateRole && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('إضافة صلاحيات', 'Add Role')}
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
              placeholder={t('بحث عن دور وظيفي...', 'Search roles...')}
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-blue-500"
            />
          </div>
          <span className="text-xs font-bold text-slate-400">
            {filteredRoles.length} {t('دور وظيفي', 'roles')}
          </span>
        </div>

        <table className="w-full text-xs sm:text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs">
            <tr>
              <th className="px-4 py-3 text-start">{t('الأدوار والصلاحيات', 'Role Name')}</th>
              <th className="px-4 py-3 text-center">{t('الصلاحيات المفعّلة', 'Permissions')}</th>
              <th className="px-4 py-3 text-center">{t('خيار', 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRoles.map((role) => (
              <tr key={role.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3.5 font-extrabold text-slate-900">
                  {role.name}
                  {role.isSystem && (
                    <span className="ms-2 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                      {t('افتراضي', 'Default')}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-center">
                  <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-mono text-xs font-black">
                    {(role.permissions || []).length} / {ALL_PERMISSION_IDS.length}
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center justify-center gap-1.5">
                    {canEditRole && (
                      <button
                        onClick={() => openEdit(role)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        {t('تعديل', 'Edit')}
                      </button>
                    )}
                    {canCreateRole && (
                      <button
                        onClick={() => duplicateRole(role)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                        title={t('نسخ الدور', 'Duplicate')}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!role.isSystem && canDeleteRole && (
                      <button
                        onClick={() => removeRole(role.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {t('حذف', 'Delete')}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
