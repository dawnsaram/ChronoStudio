import React from 'react';

function renderInlineNodes(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|==[^=]+==|~~[^~]+~~|`[^`]+`|\*[^*\n]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-bold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('==') && part.endsWith('==') && part.length > 4) {
      return (
        <mark
          key={key}
          className="px-0.5 rounded bg-[#34d399]/25 dark:bg-[#34d399]/30 text-slate-900 dark:text-slate-100"
        >
          {part.slice(2, -2)}
        </mark>
      );
    }
    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return (
        <del key={key} className="opacity-70">
          {part.slice(2, -2)}
        </del>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="px-1 py-0.5 rounded text-[11px] bg-slate-100 dark:bg-slate-700 text-sky-700 dark:text-[#38bdf8] font-medium"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

interface MarkdownSummaryProps {
  content: string;
  className?: string;
}

export const MarkdownSummary: React.FC<MarkdownSummaryProps> = ({ content, className = '' }) => {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Bullet list (- , * , • )
    if (/^\s*([-*•])\s+/.test(line)) {
      const items: { text: string; indented: boolean; key: number }[] = [];
      while (i < lines.length && /^\s*([-*•])\s+/.test(lines[i])) {
        const raw = lines[i];
        const indentLen = raw.length - raw.trimStart().length;
        const text = raw.replace(/^\s*[-*•]\s+/, '');
        items.push({ text, indented: indentLen >= 2, key: i });
        i++;
      }
      blocks.push(
        <ul key={`ul-${items[0].key}`} className="space-y-0.5 my-0.5">
          {items.map((item) => (
            <li
              key={item.key}
              className={`flex items-start gap-1.5 ${item.indented ? 'pl-3' : ''}`}
            >
              <span className="mt-[5px] w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0" />
              <span className="flex-1 min-w-0 break-words">
                {renderInlineNodes(item.text, `ul-${item.key}`)}
              </span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. , 2. )
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: { num: string; text: string; key: number }[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const match = lines[i].match(/^\s*(\d+)\.\s+(.*)$/);
        if (match) {
          items.push({ num: match[1], text: match[2], key: i });
        }
        i++;
      }
      blocks.push(
        <ol key={`ol-${items[0].key}`} className="space-y-0.5 my-0.5">
          {items.map((item) => (
            <li key={item.key} className="flex items-start gap-1.5">
              <span className="font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                {item.num}.
              </span>
              <span className="flex-1 min-w-0 break-words">
                {renderInlineNodes(item.text, `ol-${item.key}`)}
              </span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Blockquote (> )
    if (/^\s*>\s+/.test(line)) {
      const quoteLines: string[] = [];
      const startKey = i;
      while (i < lines.length && /^\s*>\s+/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s+/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={`q-${startKey}`}
          className="border-l-2 border-[#38bdf8] pl-2 my-1 text-slate-500 dark:text-slate-400 italic"
        >
          {quoteLines.map((ql, idx) => (
            <div key={idx}>{renderInlineNodes(ql, `q-${startKey}-${idx}`)}</div>
          ))}
        </blockquote>
      );
      continue;
    }

    // Blank line
    if (line.trim() === '') {
      blocks.push(<div key={`br-${i}`} className="h-1.5" />);
      i++;
      continue;
    }

    // Normal paragraph line
    blocks.push(
      <div key={`p-${i}`} className="break-words">
        {renderInlineNodes(line, `p-${i}`)}
      </div>
    );
    i++;
  }

  return <div className={className}>{blocks}</div>;
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInlineHtml(raw: string, darkMode: boolean): string {
  const escaped = escapeHtml(raw);
  const strongColor = darkMode ? '#ffffff' : '#0f172a';
  const codeBg = darkMode ? '#334155' : '#f1f5f9';
  const codeColor = darkMode ? '#38bdf8' : '#0369a1';
  const markBg = darkMode ? 'rgba(52,211,153,0.3)' : 'rgba(52,211,153,0.25)';

  return escaped
    .replace(/\*\*([^*]+)\*\*/g, `<strong style="font-weight:700;color:${strongColor};">$1</strong>`)
    .replace(/==([^=]+)==/g, `<mark style="background:${markBg};padding:0 2px;border-radius:3px;color:inherit;">$1</mark>`)
    .replace(/~~([^~]+)~~/g, `<del style="opacity:0.7;">$1</del>`)
    .replace(
      /`([^`]+)`/g,
      `<code style="background:${codeBg};color:${codeColor};padding:1px 4px;border-radius:4px;font-size:11px;">$1</code>`
    )
    .replace(/\*([^*\n]+)\*/g, `<em style="font-style:italic;">$1</em>`);
}

export function renderMarkdownToHtml(content: string, darkMode: boolean): string {
  const lines = content.split(/\r?\n/);
  const bulletColor = darkMode ? '#64748b' : '#94a3b8';
  const quoteColor = darkMode ? '#94a3b8' : '#64748b';
  const htmlParts: string[] = [];

  for (const line of lines) {
    if (/^\s*([-*•])\s+/.test(line)) {
      const indentLen = line.length - line.trimStart().length;
      const text = line.replace(/^\s*[-*•]\s+/, '');
      const padLeft = indentLen >= 2 ? '12px' : '0';
      htmlParts.push(
        `<div style="display:flex;align-items:flex-start;gap:6px;padding-left:${padLeft};margin:2px 0;">
          <span style="width:5px;height:5px;border-radius:9999px;background:${bulletColor};margin-top:6px;flex-shrink:0;"></span>
          <span style="flex:1;word-break:break-word;">${renderInlineHtml(text, darkMode)}</span>
        </div>`
      );
    } else if (/^\s*\d+\.\s+/.test(line)) {
      const match = line.match(/^\s*(\d+)\.\s+(.*)$/);
      if (match) {
        htmlParts.push(
          `<div style="display:flex;align-items:flex-start;gap:6px;margin:2px 0;">
            <span style="font-weight:600;color:${quoteColor};font-variant-numeric:tabular-nums;flex-shrink:0;">${match[1]}.</span>
            <span style="flex:1;word-break:break-word;">${renderInlineHtml(match[2], darkMode)}</span>
          </div>`
        );
      }
    } else if (/^\s*>\s+/.test(line)) {
      const text = line.replace(/^\s*>\s+/, '');
      htmlParts.push(
        `<div style="border-left:2px solid #38bdf8;padding-left:8px;margin:3px 0;color:${quoteColor};font-style:italic;">${renderInlineHtml(
          text,
          darkMode
        )}</div>`
      );
    } else if (line.trim() === '') {
      htmlParts.push(`<div style="height:6px;"></div>`);
    } else {
      htmlParts.push(
        `<div style="word-break:break-word;">${renderInlineHtml(line, darkMode)}</div>`
      );
    }
  }

  return htmlParts.join('');
}
