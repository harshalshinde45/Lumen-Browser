import type { WebContents } from 'electron';
import type { ReaderArticle } from '@shared/types';

const READER_EXTRACTION_SCRIPT = `(() => {
  const root = document.querySelector('article') || document.querySelector('main') || document.querySelector('[role="main"]') || document.body;
  if (!root) return null;
  const clone = root.cloneNode(true);
  clone.querySelectorAll('script, style, noscript, iframe, nav, footer, aside, header, form, button, svg, [aria-hidden="true"]').forEach(el => el.remove());

  const blocks = [];
  const seen = new Set();
  const nodes = clone.querySelectorAll('h1, h2, h3, p, blockquote, li');
  nodes.forEach((node) => {
    const text = (node.innerText || node.textContent || '').replace(/\\s+/g, ' ').trim();
    if (!text) return;
    const tag = node.tagName.toLowerCase();
    if ((tag === 'p' || tag === 'li') && text.length < 25) return;
    if (seen.has(text)) return;
    seen.add(text);
    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'p' || tag === 'blockquote' || tag === 'li') {
      blocks.push({ type: tag, text });
    }
  });

  const title =
    (document.querySelector('meta[property="og:title"]')?.getAttribute('content')) ||
    (document.querySelector('article h1, main h1, h1')?.textContent || '').trim() ||
    document.title ||
    location.hostname;
  const byline =
    (document.querySelector('meta[name="author"]')?.getAttribute('content')) ||
    (document.querySelector('[rel="author"], .author, .byline')?.textContent || '').trim() ||
    '';
  const siteName =
    (document.querySelector('meta[property="og:site_name"]')?.getAttribute('content')) ||
    location.hostname.replace(/^www\\./, '');
  const excerpt =
    (document.querySelector('meta[name="description"]')?.getAttribute('content')) ||
    (blocks.find(b => b.type === 'p')?.text || '').slice(0, 220);

  const fullText = blocks.map(b => b.text).join(' ');
  const wordCount = fullText ? fullText.split(/\\s+/).filter(Boolean).length : 0;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 220));

  return {
    title: title.slice(0, 240),
    byline: byline.slice(0, 120),
    siteName: siteName.slice(0, 120),
    url: location.href,
    excerpt,
    wordCount,
    readingTimeMinutes,
    blocks: blocks.slice(0, 250),
  };
})()`;

export async function extractReaderArticleFromContents(
  webContents: WebContents
): Promise<ReaderArticle | null> {
  if (webContents.isDestroyed()) return null;
  try {
    const result = (await webContents.executeJavaScript(
      READER_EXTRACTION_SCRIPT,
      true
    )) as ReaderArticle | null;
    if (!result || !Array.isArray(result.blocks)) return null;
    return result;
  } catch {
    return null;
  }
}
