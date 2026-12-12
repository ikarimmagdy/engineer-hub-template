import { useEffect, useRef, type ReactNode } from 'react';
import { getJson, useAsync } from '../lib/data';

/**
 * content/data/examples.json ({"terms": {"<neutral example>": "<your example>"}}) lets a hub show its own systems in
 * the worked examples (How agents work, placeholders) while the engine ships neutral ones. Exact phrases, longest first.
 */
export function ExampleTerms({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const map = useAsync(() => getJson<{ terms?: Record<string, string> }>('content/data/examples.json').then((d) => d.terms || {}, (): Record<string, string> => ({})), []);
  useEffect(() => {
    const root = ref.current;
    const terms = Object.entries<string>(map.data || {}).filter(([a, b]) => a && b && a !== b).sort((x, y) => y[0].length - x[0].length);
    if (!root || !terms.length) return;
    const swap = (s: string) => terms.reduce((t, [a, b]) => (t.includes(a) ? t.split(a).join(b) : t), s);
    const apply = () => {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const v = n.nodeValue || '';
        const w = swap(v);
        if (w !== v) n.nodeValue = w;
      }
      root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[placeholder]').forEach((el) => {
        const w = swap(el.placeholder);
        if (w !== el.placeholder) el.placeholder = w;
      });
    };
    apply();
    const obs = new MutationObserver(() => { obs.disconnect(); apply(); obs.observe(root, { subtree: true, childList: true, characterData: true }); });
    obs.observe(root, { subtree: true, childList: true, characterData: true });
    return () => obs.disconnect();
  }, [map.data]);
  return <div ref={ref}>{children}</div>;
}
