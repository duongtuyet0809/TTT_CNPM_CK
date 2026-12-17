import React from 'react';
import Latex from 'react-latex-next';
import { normalizeLatexText } from '../utils/latexHelper';

export default function FormulaText({ text, style, className }) {
  if (text === null || text === undefined || text === '') return null;
  const normalizedContent = normalizeLatexText(text);
  return (
    <span className={className} style={style}>
      <Latex strict={false}>{normalizedContent}</Latex>
    </span>
  );
}
