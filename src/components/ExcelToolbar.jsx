import React, { useRef, useState } from 'react';
import { FileSpreadsheet, Upload, Download } from 'lucide-react';
import { useApp } from '../context/AppContext';

// Clean CSV/Excel parser supporting quoted values and Arabic UTF-8
export function parseCsvText(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const lines = clean
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if ((ch === ',' || ch === ';') && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(lines[0]);
  return lines.slice(1).map((line) => {
    const vals = splitRow(line);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? '';
    });
    return { _cols: vals, ...obj };
  });
}

export function downloadExcelCsv({ headers, rows, filename }) {
  const esc = (v) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  const csv =
    '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Reusable Excel Export & Import Toolbar.
 * Strictly visible ONLY to Company Admin / Super Admin or staff whose Role grants
 * `excel.export` / `excel.import` permission!
 */
export function ExcelToolbar({
  headers = [],
  rows = [],
  filename = 'ELMGHRABI-export.csv',
  templateHeaders = null,
  templateSampleRow = null,
  onImportRows = null,
  compact = false,
}) {
  const { canExportExcel, canImportExcel, showToast, t } = useApp();
  const fileRef = useRef(null);
  const [importing, setImporting] = useState(false);

  if (!canExportExcel && !canImportExcel) return null;

  const handleExport = () => {
    downloadExcelCsv({ headers, rows, filename });
    showToast(t('تم التصدير إلى ملف Excel (CSV) بنجاح', 'Exported to Excel (CSV) successfully'));
  };

  const handleDownloadTemplate = () => {
    const h = templateHeaders || headers;
    const sample = templateSampleRow ? [templateSampleRow] : [];
    downloadExcelCsv({ headers: h, rows: sample, filename: `template-${filename}` });
    showToast(t('تم تحميل نموذج Excel الجاهز للاستيراد', 'Excel import template downloaded'));
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !onImportRows) return;
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseCsvText(text);
      if (parsed.length === 0) {
        showToast(t('الملف فارغ أو لا يحتوي على صفوف صالحة', 'File is empty or invalid'), 'error');
      } else {
        const count = await onImportRows(parsed);
        showToast(
          t(
            `تم استيراد ${count ?? parsed.length} سجل من ملف Excel بنجاح!`,
            `Imported ${count ?? parsed.length} records from Excel!`
          )
        );
      }
    } catch (err) {
      showToast(t(`تعذر قراءة الملف: ${err?.message || ''}`, 'Import failed'), 'error');
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const pad = compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs';

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 no-print">
      {canExportExcel && (
        <button
          type="button"
          onClick={handleExport}
          className={`inline-flex items-center gap-1.5 ${pad} rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold cursor-pointer transition`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t('تصدير Excel', 'Export Excel')}</span>
        </button>
      )}

      {canImportExcel && onImportRows && (
        <>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.txt,text/csv"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            className={`inline-flex items-center gap-1.5 ${pad} rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-extrabold cursor-pointer transition disabled:opacity-50`}
          >
            <Upload className="w-3.5 h-3.5 text-blue-600" />
            <span>{importing ? t('جاري الاستيراد...', 'Importing...') : t('استيراد Excel', 'Import Excel')}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            title={t('تحميل نموذج Excel فارغ للتعبئة والاستيراد', 'Download Excel Import Template')}
            className={`inline-flex items-center gap-1 ${pad} rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer transition`}
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('نموذج', 'Template')}</span>
          </button>
        </>
      )}
    </div>
  );
}
