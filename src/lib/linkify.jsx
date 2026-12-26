import React from 'react';

const URL_REGEX = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi;
const TRAILING_PUNCT_REGEX = /[.,;:!?)\]}]+$/;

/**
 * Splits message text into plain text segments and clickable http/https links.
 */
export function renderTextWithLinks(text, isOwn = false) {
  if (!text || typeof text !== 'string') return text;

  const nodes = [];
  let lastIndex = 0;

  for (const match of text.matchAll(URL_REGEX)) {
    const raw = match[0];
    const index = match.index ?? 0;

    if (index > lastIndex) {
      nodes.push(text.slice(lastIndex, index));
    }

    const trailingMatch = raw.match(TRAILING_PUNCT_REGEX);
    const trailing = trailingMatch ? trailingMatch[0] : '';
    const cleanUrl = trailing ? raw.slice(0, -trailing.length) : raw;
    const href = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;

    let isSafeHttp = false;
    try {
      const parsed = new URL(href);
      isSafeHttp = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      isSafeHttp = false;
    }

    if (isSafeHttp) {
      nodes.push(
        <a
          key={`${index}-${cleanUrl}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`underline underline-offset-2 font-medium break-all transition-opacity hover:opacity-80 ${
            isOwn
              ? 'text-white decoration-white/75'
              : 'text-primary decoration-primary/50'
          }`}
        >
          {cleanUrl}
        </a>
      );
      if (trailing) nodes.push(trailing);
    } else {
      nodes.push(raw);
    }

    lastIndex = index + raw.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : text;
}
