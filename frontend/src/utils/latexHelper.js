export function normalizeLatexText(rawInput) {
  if (rawInput === null || rawInput === undefined) return '';
  const strValue = String(rawInput);
  if (!strValue.includes('$') && !strValue.includes('\\(') && !strValue.includes('\\[') && /\\[a-zA-Z]+/.test(strValue)) {
    return `$${strValue}$`;
  }
  return strValue;
}
