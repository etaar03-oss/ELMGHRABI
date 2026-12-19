// Security helpers: HTML escaping for print templates and safe arithmetic evaluation without eval/Function

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

export function escapeHtml(value) {
  if (value == null) return '';
  return String(value).replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
}

/**
 * Safely evaluates basic arithmetic expressions (+, -, *, /, %, parentheses)
 * without using eval() or new Function().
 */
export function safeEvaluateArithmetic(rawExpr) {
  const clean = String(rawExpr || '').replace(/\s+/g, '');
  if (!clean) return 0;
  if (!/^[0-9+\-*/.%()]+$/.test(clean) || clean.length > 120) return NaN;

  let pos = 0;

  const parseExpression = () => {
    let val = parseTerm();
    while (pos < clean.length && (clean[pos] === '+' || clean[pos] === '-')) {
      const op = clean[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };

  const parseTerm = () => {
    let val = parseFactor();
    while (pos < clean.length && (clean[pos] === '*' || clean[pos] === '/' || clean[pos] === '%')) {
      const op = clean[pos++];
      const rhs = parseFactor();
      if (op === '*') val *= rhs;
      else if (op === '/') val = rhs === 0 ? NaN : val / rhs;
      else val = rhs === 0 ? NaN : val % rhs;
    }
    return val;
  };

  const parseFactor = () => {
    if (pos >= clean.length) return NaN;
    if (clean[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (clean[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (clean[pos] === '(') {
      pos++;
      const inner = parseExpression();
      if (clean[pos] !== ')') return NaN;
      pos++;
      return inner;
    }
    const start = pos;
    let dots = 0;
    while (pos < clean.length && (/[0-9]/.test(clean[pos]) || clean[pos] === '.')) {
      if (clean[pos] === '.') dots++;
      if (dots > 1) return NaN;
      pos++;
    }
    if (pos === start) return NaN;
    return Number(clean.slice(start, pos));
  };

  const result = parseExpression();
  if (pos !== clean.length || !Number.isFinite(result)) return NaN;
  return result;
}
