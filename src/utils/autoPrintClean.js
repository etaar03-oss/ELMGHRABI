const ACTION_HEADER_RE =
  /^(خيار|خيارات|إجراء|إجراءات|الإجراءات|حذف|تعديل|تحديث|التحكم السريع|Action|Actions|Quick Actions|Delete|Edit|Manage)$/i;

export function initAutoPrintClean() {
  if (typeof window === 'undefined' || window.__elmghrabiPrintHooked) return;
  window.__elmghrabiPrintHooked = true;

  const markedNodes = [];

  const markHide = (el) => {
    if (!el || el.classList?.contains('print-keep') || el.closest?.('.print-keep')) return;
    if (el.getAttribute('data-auto-print-hide') === '1') return;
    el.setAttribute('data-auto-print-hide', '1');
    markedNodes.push(el);
  };

  const onBeforePrint = () => {
    try {
      // 1. Hide Action / Option / Delete / Edit columns in every table automatically
      document.querySelectorAll('table').forEach((table) => {
        if (table.closest('.print-keep')) return;
        const headerRow = table.querySelector('thead tr');
        if (!headerRow) return;
        const ths = Array.from(headerRow.children);
        const hiddenIndices = [];
        ths.forEach((th, idx) => {
          const txt = String(th.textContent || '').trim();
          if (ACTION_HEADER_RE.test(txt) || th.classList.contains('no-print')) {
            hiddenIndices.push(idx);
            markHide(th);
          }
        });
        if (hiddenIndices.length > 0) {
          table.querySelectorAll('tbody tr, tfoot tr').forEach((tr) => {
            const cells = Array.from(tr.children);
            hiddenIndices.forEach((idx) => {
              if (cells[idx]) markHide(cells[idx]);
            });
          });
        }
      });

      // 2. Hide standalone search / filter toolbars containing controls without headings or KPIs
      document.querySelectorAll('main input, main select').forEach((ctrl) => {
        if (ctrl.closest('td, th, .print-keep')) return;
        const row = ctrl.closest('div');
        if (row && !row.querySelector('table, h1, h2, h3')) {
          const siblingsHaveMetric = /\d+\s*(ج\.م|ريال|%|EGP|SAR|USD)/.test(row.textContent || '');
          if (!siblingsHaveMetric) {
            markHide(ctrl);
          }
        }
      });
    } catch {
      // ignore print cleanup errors
    }
  };

  const onAfterPrint = () => {
    while (markedNodes.length > 0) {
      const node = markedNodes.pop();
      try {
        node.removeAttribute('data-auto-print-hide');
      } catch {
        // ignore
      }
    }
  };

  window.addEventListener('beforeprint', onBeforePrint);
  window.addEventListener('afterprint', onAfterPrint);
}
