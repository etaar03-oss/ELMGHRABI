import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { FileSpreadsheet, Upload, Download } from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * Exports a REAL multi-column Microsoft Excel (.xlsx) workbook with RTL Arabic sheet view
 * and auto-fitted column widths so columns NEVER collapse into a single column!
 */
export function downloadExcelCsv({ headers, rows, filename, sheetName = 'ELMGHRABI' }) {
  const aoa = [headers, ...(rows || [])];
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Auto-size every column based on max text length in header & rows
  const colWidths = headers.map((h, colIdx) => {
    let maxLen = String(h ?? '').length;
    (rows || []).forEach((r) => {
      const cellLen = String(r?.[colIdx] ?? '').length;
      if (cellLen > maxLen) maxLen = cellLen;
    });
    return { wch: Math.min(48, Math.max(12, maxLen + 5)) };
  });
  ws['!cols'] = colWidths;

  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));

  const outName = String(filename || 'ELMGHRABI-export.xlsx')
    .replace(/\.csv$/i, '.xlsx')
    .replace(/(?<!\.xlsx)$/i, '.xlsx');
  XLSX.writeFile(wb, outName);
}

/**
 * Parses real .xlsx, .xls, OR .csv files into an array of row objects with `{ _cols, ...byHeader }`.
 */
export async function parseExcelFile(file) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) return [];
  const ws = wb.Sheets[firstSheet];
  const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  if (!aoa || aoa.length < 2) return [];

  const headers = aoa[0].map((h) => String(h ?? '').trim());
  return aoa
    .slice(1)
    .filter((r) => Array.isArray(r) && r.some((cell) => String(cell ?? '').trim() !== ''))
    .map((vals) => {
      const obj = { _cols: vals.map((v) => String(v ?? '').trim()) };
      headers.forEach((h, idx) => {
        if (h) obj[h] = vals[idx] ?? '';
      });
      return obj;
    });
}

/**
 * Reusable Excel Export & Import Toolbar (.xlsx native!).
 * Strictly visible ONLY to Company Admin / Super Admin or staff whose Role grants
 * `excel.export` / `excel.import` permission.
 */
export function ExcelToolbar({
  headers = [],
  rows = [],
  filename = 'ELMGHRABI-export.xlsx',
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
    showToast(t('تم التصدير إلى ملف Excel (.xlsx) بأعمدة منسقة بنجاح', 'Exported to Excel (.xlsx) successfully'));
  };

  const handleDownloadTemplate = () => {
    const h = templateHeaders || headers;
    const sample = templateSampleRow ? [templateSampleRow] : [];
    downloadExcelCsv({ headers: h, rows: sample, filename: `template-${filename}` });
    showToast(t('تم تحميل نموذج Excel (.xlsx) الجاهز للتعبئة والاستيراد', 'Excel (.xlsx) template downloaded'));
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !onImportRows) return;
    setImporting(true);
    try {
      const parsed = await parseExcelFile(file);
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
            accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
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
            title={t('تحميل نموذج Excel (.xlsx) فارغ للتعبئة والاستيراد', 'Download Excel Template')}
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
