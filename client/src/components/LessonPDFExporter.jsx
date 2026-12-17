import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Download, LoaderCircle } from 'lucide-react';
import { renderInline, stripInline } from '../utils/inlineText';

/*
 * Milestone 11: lesson -> styled PDF.
 * We render a hidden, print-styled copy of the lesson (inline hex colours only,
 * so it looks identical whatever the app theme is), capture it with
 * html2canvas-pro, and slice it into A4 pages with jsPDF. Page breaks are placed
 * between blocks so paragraphs and code aren't cut in half.
 */

const PAGE_WIDTH_PX = 794; // A4 width at 96 dpi
const SCALE = 2; // render at 2x for crisp text
const MARGIN_PT = 36;

const PALETTES = {
  light: { bg: '#ffffff', text: '#1e293b', muted: '#64748b', accent: '#4f46e5', border: '#e2e8f0', box: '#f1f5f9', codeBg: '#1e1e2e', codeText: '#e2e8f0' },
  dark: { bg: '#0f172a', text: '#e2e8f0', muted: '#94a3b8', accent: '#a5b4fc', border: '#334155', box: '#1e293b', codeBg: '#020617', codeText: '#e2e8f0' },
};

const LETTERS = 'ABCDEF';

export default function LessonPDFExporter({ lesson, courseTitle, moduleTitle }) {
  const ref = useRef(null);
  const [rendering, setRendering] = useState(false);
  const [theme, setTheme] = useState('light');
  const [error, setError] = useState(null);

  async function download() {
    setError(null);
    flushSync(() => setRendering(true)); // mount the hidden print view now
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')]);
      await document.fonts?.ready;
      const root = ref.current;
      const p = PALETTES[theme];

      const canvas = await html2canvas(root, { scale: SCALE, backgroundColor: p.bg, useCORS: true, logging: false });

      const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const pxPerPt = canvas.width / pageW;
      const usablePx = Math.floor((pageH - MARGIN_PT * 2) * pxPerPt);

      // block boundaries in canvas pixels
      const rootTop = root.getBoundingClientRect().top;
      const blocks = [...root.querySelectorAll('[data-pdf-block]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { top: (r.top - rootTop) * SCALE, bottom: (r.bottom - rootTop) * SCALE };
      });

      let start = 0;
      let page = 0;
      while (start < canvas.height - 1) {
        let end = Math.min(start + usablePx, canvas.height);
        if (end < canvas.height) {
          // move the break up to the top of any block that would be cut
          const cut = blocks.find((b) => b.top > start + 1 && b.top < end && b.bottom > end);
          if (cut) end = Math.floor(cut.top);
        }

        const slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = end - start;
        slice.getContext('2d').drawImage(canvas, 0, start, canvas.width, slice.height, 0, 0, canvas.width, slice.height);

        if (page > 0) pdf.addPage();
        pdf.setFillColor(p.bg);
        pdf.rect(0, 0, pageW, pageH, 'F');
        pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', 0, MARGIN_PT, pageW, slice.height / pxPerPt);

        pdf.setFontSize(8);
        pdf.setTextColor(p.muted);
        pdf.text(`${courseTitle} - ${lesson.title}`, MARGIN_PT, pageH - 16, { maxWidth: pageW - 120 });
        pdf.text(`Page ${page + 1}`, pageW - MARGIN_PT, pageH - 16, { align: 'right' });

        start = end;
        page += 1;
      }

      pdf.save(`${slugify(lesson.title)}.pdf`);
    } catch (err) {
      console.error(err);
      setError('Could not create the PDF. Please try again.');
    } finally {
      setRendering(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={theme}
        onChange={(e) => setTheme(e.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        aria-label="PDF theme"
      >
        <option value="light">Light PDF</option>
        <option value="dark">Dark PDF</option>
      </select>
      <button onClick={download} disabled={rendering} className="btn btn-ghost">
        {rendering ? <LoaderCircle className="size-4 animate-spin" /> : <Download className="size-4" />}
        {rendering ? 'Preparing…' : 'Download PDF'}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}

      {rendering && (
        <div aria-hidden style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
          <PrintView ref={ref} lesson={lesson} courseTitle={courseTitle} moduleTitle={moduleTitle} p={PALETTES[theme]} />
        </div>
      )}
    </div>
  );
}

function PrintView({ ref, lesson, courseTitle, moduleTitle, p }) {
  const font = "'Helvetica Neue', Helvetica, Arial, sans-serif";
  const mono = "Menlo, Consolas, 'Courier New', monospace";
  const mcqs = lesson.content.filter((b) => b.type === 'mcq');
  const codeStyle = { fontFamily: mono, fontSize: '0.9em', background: p.box, padding: '1px 4px', borderRadius: 4 };
  const inline = (t) => renderInline(t, { codeClassName: '' }).map((n, i) =>
    n?.type === 'code' ? <code key={`c${i}`} style={codeStyle}>{n.props.children}</code> : n
  );
  let q = 0;

  return (
    <div
      ref={ref}
      style={{ width: PAGE_WIDTH_PX, padding: '8px 64px 24px', background: p.bg, color: p.text, fontFamily: font, fontSize: 14, lineHeight: 1.65, boxSizing: 'border-box' }}
    >
      <div data-pdf-block style={{ borderBottom: `2px solid ${p.accent}`, paddingBottom: 16, marginBottom: 20 }}>
        <div style={{ color: p.muted, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' }}>
          {courseTitle} · {moduleTitle}
        </div>
        <h1 style={{ fontSize: 28, lineHeight: 1.25, margin: '8px 0 0', color: p.text }}>{lesson.title}</h1>
      </div>

      {lesson.objectives?.length > 0 && (
        <div data-pdf-block style={{ background: p.box, border: `1px solid ${p.border}`, borderRadius: 10, padding: '12px 18px', marginBottom: 20 }}>
          <div style={{ fontWeight: 700, marginBottom: 6, color: p.accent }}>Learning objectives</div>
          <ul style={{ margin: 0, paddingLeft: 20, listStyleType: 'disc' }}>
            {lesson.objectives.map((o, i) => <li key={i}>{o}</li>)}
          </ul>
        </div>
      )}

      {lesson.content.map((b, i) => {
        if (b.type === 'heading')
          return <h2 key={i} data-pdf-block style={{ fontSize: 19, margin: '24px 0 8px', color: p.text }}>{b.text}</h2>;
        if (b.type === 'paragraph')
          return <p key={i} data-pdf-block style={{ margin: '0 0 12px' }}>{inline(b.text)}</p>;
        if (b.type === 'code')
          return (
            <pre key={i} data-pdf-block style={{ background: p.codeBg, color: p.codeText, fontFamily: mono, fontSize: 12, lineHeight: 1.55, padding: 14, borderRadius: 8, whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: '12px 0 16px' }}>
              {b.text}
            </pre>
          );
        if (b.type === 'video')
          return (
            <p key={i} data-pdf-block style={{ margin: '12px 0 16px', padding: '10px 14px', borderLeft: `3px solid ${p.accent}`, background: p.box, color: p.muted, fontSize: 13 }}>
              🎬 Suggested video: search YouTube for “{b.query}”
            </p>
          );
        if (b.type === 'mcq') {
          q += 1;
          return (
            <div key={i} data-pdf-block style={{ margin: q === 1 ? '28px 0 12px' : '0 0 12px' }}>
              {q === 1 && <h2 style={{ fontSize: 19, margin: '0 0 12px', color: p.text }}>Check your understanding</h2>}
              <div style={{ fontWeight: 600 }}>Q{q}. {inline(b.question)}</div>
              {b.options.map((o, oi) => (
                <div key={oi} style={{ paddingLeft: 18 }}>{LETTERS[oi]}. {inline(o)}</div>
              ))}
            </div>
          );
        }
        return null;
      })}

      {mcqs.length > 0 && (
        <div data-pdf-block style={{ marginTop: 24, borderTop: `1px solid ${p.border}`, paddingTop: 12, fontSize: 12, color: p.muted }}>
          <div style={{ fontWeight: 700, color: p.text, marginBottom: 4 }}>Answer key</div>
          {mcqs.map((m, i) => (
            <div key={i}>
              Q{i + 1}: {LETTERS[m.answer]}{m.explanation ? ` (${stripInline(m.explanation)})` : ''}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'lesson';
