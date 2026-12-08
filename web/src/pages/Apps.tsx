import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useHub } from '../lib/data';
import type { AppCard, DeployStatus, TestStatus } from '../lib/apps';
import { cx, Empty, PageHeader, StatusText, type Tone } from '../components/ui';

const DEPLOY_TONE: Record<DeployStatus, Tone> = { live: 'ok', down: 'block', 'not deployed': 'none', unknown: 'wait' };
const TEST_TONE: Record<TestStatus, Tone> = { passing: 'ok', partial: 'run', failing: 'block', 'not started': 'none', unknown: 'wait' };
const ENV_ORDER = ['dev', 'stg', 'uat', 'preprod', 'prd', 'local'];

/** /apps: one card per application, with its screens to scroll, what it is, where it runs and how its testing stands. */
export function AppsPage() {
  const { apps } = useHub();
  if (!apps) return <Empty>No applications yet: add <code>content/data/apps.json</code> and the screenshots under <code>content/apps/&lt;slug&gt;/</code>.</Empty>;
  return (
    <div>
      <PageHeader title="Apps" lede={`The applications the team builds: ${apps.apps.length} so far. Scroll each one's screens, see where it is deployed and how its testing stands.`} />
      <div className="space-y-6">{apps.apps.map((a) => <AppCardView key={a.slug} app={a} />)}</div>
      {apps.generated && <p className="mt-6 text-xs text-ink-3">Status checked {apps.generated}.</p>}
    </div>
  );
}

function AppCardView({ app }: { app: AppCard }) {
  const { loop } = useHub();
  const spec = app.workItem ? loop.specs.find((s) => s.key === app.workItem) : undefined;
  const deps = [...(app.deployments || [])].sort((a, b) => (ENV_ORDER.indexOf(a.env) + 99) % 99 - (ENV_ORDER.indexOf(b.env) + 99) % 99);
  const live = deps.filter((d) => d.status === 'live' && d.env !== 'local').length;
  return (
    <article id={app.slug} className="grid min-w-0 overflow-hidden rounded-xl border border-line bg-paper lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Shots app={app} />
      <div className="flex min-w-0 flex-col gap-4 p-5">
        <header>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">{app.name}</h2>
            {app.workItem && (spec
              ? <Link to={`/work/${spec.key}`} className="font-mono text-xs text-ink-3 hover:underline">{app.workItem}</Link>
              : <span className="font-mono text-xs text-ink-3">{app.workItem}</span>)}
          </div>
          {app.summary && <p className="mt-1 text-sm text-ink-2">{app.summary}</p>}
        </header>
        {app.description && <p className="text-sm text-ink-2">{app.description}</p>}

        <section aria-label="Deployment status">
          <h3 className="mb-1.5 flex items-center justify-between text-xs font-medium uppercase tracking-wide text-ink-3">
            <span>Deployment</span>
            <span className="normal-case tracking-normal">{live ? `live on ${live} environment${live > 1 ? 's' : ''}` : 'not live on a cluster'}</span>
          </h3>
          {deps.length ? (
            <ul className="divide-y divide-line rounded-md border border-line text-sm">
              {deps.map((d, i) => (
                <li key={i} className="px-3 py-1.5" title={d.note || undefined}>
                  <div className="flex items-center gap-3">
                    <span className="w-10 shrink-0 font-mono text-[11px] uppercase text-ink-3">{d.env}</span>
                    <span className="w-24 shrink-0"><StatusText tone={DEPLOY_TONE[d.status] || 'wait'}>{d.status}</StatusText></span>
                    <span className="min-w-0 flex-1 truncate text-xs text-ink-3">{d.cluster && d.cluster !== 'local' ? d.cluster : d.env === 'local' ? (d.url || '').replace(/^https?:\/\//, '') : ''}</span>
                    {d.url && /^https?:\/\//.test(d.url) && d.env !== 'local' && <a href={d.url} target="_blank" rel="noreferrer" aria-label={`Open ${d.env} ${d.cluster || ''}`} title={d.url} className="shrink-0 rounded px-1 text-xs text-ink-3 hover:bg-sunk hover:text-ink">Open ↗</a>}
                  </div>
                  {d.note && <p className="mt-0.5 line-clamp-1 pl-[3.25rem] text-[11px] text-ink-3">{d.note}</p>}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink-3">Not deployed yet.</p>}
        </section>

        <section aria-label="Dev testing status">
          <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wide text-ink-3">Dev testing</h3>
          {app.devTesting ? (
            <div className="rounded-md border border-line px-3 py-2 text-sm">
              <StatusText tone={TEST_TONE[app.devTesting.status] || 'wait'}>{app.devTesting.status}</StatusText>
              {app.devTesting.summary && <p className="mt-1 text-ink-2">{app.devTesting.summary}</p>}
              {app.devTesting.evidence && <p className="mt-1 break-all font-mono text-[11px] text-ink-3">{app.devTesting.evidence}</p>}
            </div>
          ) : <p className="text-sm text-ink-3">No test results recorded.</p>}
        </section>

        {(app.stack || app.repos?.length) && (
          <footer className="mt-auto space-y-0.5 border-t border-line pt-3 text-xs text-ink-3">
            {app.stack && <div>{app.stack}</div>}
            {app.repos?.length ? <div>Repos: <span className="font-mono">{app.repos.join(', ')}</span></div> : null}
          </footer>
        )}
      </div>
    </article>
  );
}

/** The screens as a horizontal strip that snaps one screen at a time: swipe, scroll, the arrows or the dots. */
function Shots({ app }: { app: AppCard }) {
  const shots = app.shots || [];
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const onScroll = () => setAt(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);
  const go = (i: number) => {
    const el = strip.current;
    if (el) el.scrollTo({ left: Math.max(0, Math.min(shots.length - 1, i)) * el.clientWidth, behavior: 'smooth' });
  };
  if (!shots.length) return <div className="grid aspect-[16/10] place-items-center bg-sunk text-sm text-ink-3">No screenshots yet</div>;
  const src = (f: string) => `content/apps/${app.slug}/${f}`;
  return (
    <div className="min-w-0 self-start border-b border-line bg-sunk lg:sticky lg:top-16 lg:border-b-0 lg:border-r">
      <div className="relative">
      <div ref={strip} tabIndex={0} aria-label={`${app.name} screens`} aria-roledescription="carousel"
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); } }}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] focus-visible:outline-2 [&::-webkit-scrollbar]:hidden">
        {shots.map((s, i) => (
          <figure key={s.file} className="w-full shrink-0 snap-center" aria-label={`Screen ${i + 1} of ${shots.length}`}>
            <a href={src(s.file)} target="_blank" rel="noreferrer" title="Open full size">
              <img src={src(s.file)} alt={s.caption || `${app.name} screen ${i + 1}`} loading={i ? 'lazy' : 'eager'} className="aspect-[16/10] w-full object-cover object-top" />
            </a>
          </figure>
        ))}
      </div>
      {shots.length > 1 && (
        <>
          <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous screen"
            className="absolute left-2 top-1/2 -translate-y-1/2 grid size-8 place-items-center rounded-full border border-line-2 bg-paper/90 text-ink shadow-sm disabled:opacity-30">‹</button>
          <button type="button" onClick={() => go(at + 1)} disabled={at === shots.length - 1} aria-label="Next screen"
            className="absolute right-2 top-1/2 -translate-y-1/2 grid size-8 place-items-center rounded-full border border-line-2 bg-paper/90 text-ink shadow-sm disabled:opacity-30">›</button>
        </>
      )}
      </div>
      {shots[at]?.caption && <p className="px-4 pt-2 text-xs text-ink-2">{shots[at].caption}</p>}
      {shots.length > 1 && (
        <>
          <div className="flex items-center justify-center gap-1.5 py-2" role="tablist" aria-label="Screens">
            {shots.map((s, i) => (
              <button key={s.file} type="button" role="tab" aria-selected={i === at} aria-label={s.caption || `Screen ${i + 1}`} onClick={() => go(i)}
                className={cx('h-1.5 rounded-full transition-all', i === at ? 'w-5 bg-ink' : 'w-1.5 bg-line-2 hover:bg-ink-3')} />
            ))}
            <span className="ml-2 text-[11px] tabular-nums text-ink-3">{at + 1} / {shots.length}</span>
          </div>
        </>
      )}
    </div>
  );
}
