'use strict';
/* Prices the visitor types in, with the page where each one was seen. No page code here. */
(function (root) {
  const CURRENCIES = ['PHP', 'USD', 'EUR', 'JPY', 'KRW', 'CNY'];
  const LIMIT = 1e9;

  /** A usable amount, or null. */
  function amount(value) {
    if (value === '' || value == null) return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 && n <= LIMIT ? Math.round(n * 100) / 100 : null;
  }

  /**
   * Only ordinary web addresses are kept, so a stored or typed value can never
   * run code when clicked. "shop.com/item" gets https:// added.
   */
  function link(value) {
    let text = String(value || '').trim();
    if (!text || text.length > 600 || /\s/.test(text)) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = `https://${text}`;
    try {
      const url = new URL(text);
      return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') && !url.username ? url.href : '';
    } catch {
      return '';
    }
  }

  /** Tidies one saved entry: { min, max, link }. A range given backwards is swapped. */
  function entry(raw) {
    let min = amount(raw?.min);
    let max = amount(raw?.max);
    if (min == null) [min, max] = [max, null];
    if (max != null && max < min) [min, max] = [max, min];
    if (max === min) max = null;
    return { min, max, link: link(raw?.link) };
  }

  /** Totals for the chosen parts (one item for each, so two equal drives count twice). */
  function estimate(ids, prices) {
    const known = ids.map((id) => entry(prices?.[id])).filter((p) => p.min != null);
    const sum = (read) => Math.round(known.reduce((total, p) => total + read(p), 0) * 100) / 100;
    return { low: sum((p) => p.min), high: sum((p) => p.max ?? p.min), priced: known.length, total: ids.length };
  }

  function money(value, currency, locale) {
    const code = CURRENCIES.includes(currency) ? currency : CURRENCIES[0];
    return new Intl.NumberFormat(locale, { style: 'currency', currency: code, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
  }

  const PRICES = { CURRENCIES, amount, link, entry, estimate, money };
  if (typeof module === 'object') module.exports = PRICES;
  else root.PRICES = PRICES;
})(this);
