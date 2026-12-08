import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { PHASES, PHASE_TITLE, type Spec } from '../lib/data';
import { fmtHours, gateSpeed, isAgentic, lastChange, loopActivity, MIN_SHARERS, NEWS_KIND, pct, topPeople, usage, usesWorkspace, type Insights, type NewsItem, type Person } from '../lib/insights';
import { HBars, Legend, Sparkline, WeeklyStacked } from './Charts';
import { cx, Panel, Pill } from './ui';

const recent = (d: string | null, n: number) => !!d && Date.parse(d) >= Date.now() - n * 86400000;

const wk = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function Tile({ label, value, sub, spark, sparkLabels, change }: { label: string; value: ReactNode; sub?: ReactNode; spark?: number[]; sparkLabels?: string[]; change?: ReturnType<typeof lastChange> }) {
  return (
    <div className="flex min-w-0 flex-col justify-between rounded-lg border border-line bg-paper px-4 py-3">
      <div className="text-xs text-ink-3">{label}</div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="text-2xl font-semibold tabular-nums leading-tight">{value}</div>
          {sub && <div className="mt-0.5 text-[11px] text-ink-3">{sub}</div>}
        </div>
        {spark && spark.some((v) => v > 0) && <Sparkline values={spark} labels={sparkLabels} label={label} />}
      </div>
      {change && <div className="mt-1 text-[11px] text-ink-3">{change.delta > 0 ? `▲ ${change.delta}` : change.delta < 0 ? `▼ ${-change.delta}` : 'no change'} week of {wk(change.week)} against {wk(change.prev)}</div>}
    </div>
  );
}

/** The headline numbers, each with its trend over the weeks the insights cover. */
export function StatTiles({ ins, specs }: { ins: Insights; specs: Spec[] }) {
  const weeks = ins.weeks;
  const flight = specs.filter((s) => !['intent', 'maintain'].includes(s.phase)).length;
  const activity = loopActivity(specs, weeks);
  const aiWeek = ins.commits.byWeek.map((w) => w.ai);
  const merged = ins.prs.byWeek.map((w) => w.merged);
  const runs = ins.agents.byWeek.map((w) => w.runs);
  const active = weeks.map((_, i) => ins.people.filter((p) => p.weeks[i] > 0).length);
  const teamRuns = ins.agents.source === 'shared' && ins.agents.sharedBy.length >= MIN_SHARERS;
  const crit = specs.reduce((a, s) => [a[0] + s.criteria_passing, a[1] + s.criteria], [0, 0]);
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <Tile label="Work in flight" value={flight} sub={`${specs.length} work items · chart: loop events per week`} spark={activity} sparkLabels={weeks} />
      <Tile label="AI-assisted commits" value={`${pct(ins.commits.ai, ins.commits.total)}%`} sub={`${ins.commits.ai} of ${ins.commits.total} in ${ins.commits.repos} repos`} spark={aiWeek} sparkLabels={weeks} change={lastChange(aiWeek, weeks)} />
      {ins.prs.available
        ? <Tile label="Pull requests merged" value={ins.prs.merged} sub={`${ins.prs.agentMerged} by agents · ${ins.prs.open} open`} spark={merged} sparkLabels={weeks} change={lastChange(merged, weeks)} />
        : <Tile label="Pull requests" value="–" sub="sign in to gh on the machine that syncs" />}
      <Tile label={teamRuns ? 'Agent runs last week' : `Agent runs, ${ins.agents.source === 'shared' ? `shared by ${ins.agents.sharedBy.length}` : 'this laptop'}`} value={runs[runs.length - 2] ?? 0} sub={`${ins.agents.total} in ${weeks.length - 1} weeks${teamRuns ? ` · shared by ${ins.agents.sharedBy.length}` : ' · not a team figure yet'}`} spark={runs} sparkLabels={weeks} change={lastChange(runs, weeks)} />
      <Tile label="Acceptance criteria passing" value={`${pct(crit[0], crit[1])}%`} sub={`${crit[0]} of ${crit[1]} across all work`} />
      <Tile label="Active contributors" value={active[active.length - 1] || active[active.length - 2] || 0} sub={`${ins.people.filter(isAgentic).length} use AI · ${ins.people.filter(usesWorkspace).length} in the workspace · ${ins.people.length} in ${weeks.length - 1} weeks`} spark={active} sparkLabels={weeks} change={lastChange(active, weeks)} />
    </div>
  );
}

/** The latest news: highlights first (speed, quality, pictures, first steps with AI), then routine loop events. */
export function NewsList({ ins, n = 6 }: { ins: Insights; n?: number }) {
  const high = ins.events.filter((e) => !NEWS_KIND[e.kind]?.routine);
  const items = [...high, ...ins.events.filter((e) => NEWS_KIND[e.kind]?.routine)].slice(0, n);
  return (
    <Panel title="Recent news" action={<Link to="/news" className="text-xs underline">All news · {ins.events.length}</Link>}>
      {items.length ? (
        <ul className="-my-1 divide-y divide-line">
          {items.map((e, i) => <li key={i}><NewsRow e={e} /></li>)}
        </ul>
      ) : <p className="text-sm text-ink-3">Nothing new yet.</p>}
    </Panel>
  );
}

export function NewsRow({ e, full }: { e: NewsItem; full?: boolean }) {
  const k = NEWS_KIND[e.kind] || { label: e.kind, icon: '•' };
  return (
    <div className="flex items-start gap-3 py-2.5">
      <span aria-hidden className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-sunk text-sm text-ink-2">{k.icon}</span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium leading-snug">{e.key ? <Link to={`/work/${e.key}/overview`} className="hover:underline">{e.text}</Link> : e.text}</div>
        {e.detail && <div className={cx('mt-0.5 text-xs text-ink-2', !full && 'line-clamp-1')}>{e.detail}</div>}
        <div className="mt-0.5 flex flex-wrap gap-x-2 text-[11px] text-ink-3">
          <span>{k.label}</span>
          {e.date && <span>{new Date(e.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>}
          {e.person && <Link to={`/people?q=${encodeURIComponent(e.person)}`} className="underline decoration-line-2 underline-offset-2 hover:decoration-ink">{e.person}</Link>}
        </div>
      </div>
    </div>
  );
}

export function AiChart({ ins }: { ins: Insights }) {
  const [kind, setKind] = useState<'commits' | 'prs'>('commits');
  const rows = kind === 'commits' ? ins.commits.byWeek.map((w) => ({ week: w.week, a: w.ai, b: w.total - w.ai })) : ins.prs.byWeek.map((w) => ({ week: w.week, a: w.agent, b: w.total - w.agent }));
  return (
    <Panel title="AI-assisted work, week by week" action={ins.prs.available && (
      <span className="inline-flex rounded-md border border-line-2 p-0.5 text-xs">
        {(['commits', 'prs'] as const).map((k) => <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k} className={cx('rounded px-2 py-0.5', kind === k ? 'bg-ink text-paper' : 'text-ink-2')}>{k === 'commits' ? 'Commits' : 'Pull requests'}</button>)}
      </span>
    )}>
      <WeeklyStacked rows={rows} a={kind === 'commits' ? 'AI-assisted' : 'By agents'} b={kind === 'commits' ? 'Other commits' : 'Other pull requests'} unit={kind === 'commits' ? 'commits' : 'pull requests'} />
      <p className="mt-2 text-[11px] text-ink-3">AI-assisted: the commit says <code>Co-Authored-By: Claude</code> or "Generated with Claude Code"; an agent pull request says so in its description or comes from an <code>agent/</code> or task branch. also a commit with an <code>AI-Assisted: yes</code> trailer, or one an agent pull request brought in{ins.commits.aiSignals ? ` (${ins.commits.aiSignals.marker} by a line in the message, ${ins.commits.aiSignals.agentPr} through agent pull requests)` : ''}. A lower bound: weeks before a team adds the trailer count only the commits that kept a line.</p>
    </Panel>
  );
}

export function AgentsChart({ ins }: { ins: Insights }) {
  const hours = Math.round((ins.agents.total * ins.agents.minutesPerRun) / 60);
  return (
    <Panel title="Agents at work" action={<Link to="/agents" className="text-xs underline">Agents</Link>}>
      {ins.agents.byAgent.length ? (
        <HBars rows={ins.agents.byAgent.slice(0, 8).map((a) => ({ key: a.agent, label: <span className="font-mono">{a.agent}</span>, a: a.runs }))} a="Runs" unit="runs" />
      ) : <p className="text-sm text-ink-3">No agent runs recorded yet.</p>}
      <p className="mt-3 text-[11px] text-ink-3">
        {ins.agents.total} runs in {ins.weeks.length - 1} weeks{ins.agents.source === 'shared' && ins.agents.sharedBy.length >= MIN_SHARERS ? `, about ${hours} hours of engineering time (assumption: ${ins.agents.minutesPerRun} minutes saved per run)` : ''}.{' '}
        {ins.agents.source === 'shared' ? `Counts shared by ${ins.agents.sharedBy.join(', ')}.` : 'This laptop only: run tools/share_usage.py --push to add yours to the team numbers.'}
      </p>
    </Panel>
  );
}

/** Where the work is and how long each gate takes. */
export function LoopChart({ specs }: { specs: Spec[] }) {
  const speed = gateSpeed(specs);
  return (
    <Panel title="The loop: where work is, how long gates take">
      <HBars rows={PHASES.map((p) => ({ key: PHASE_TITLE[p], label: <Link to={`/work?phase=${p}`} className="hover:underline">{PHASE_TITLE[p]}</Link>, a: specs.filter((s) => s.phase === p).length }))} a="Work items" unit="work items" />
      <p className="mt-4 border-t border-line pt-3 text-[11px] text-ink-3">Median days at each gate, from the work items that went through it live (items recorded after the fact are left out).</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4">
        {speed.map((g) => (
          <div key={g.label}><dt className="text-ink-3">{g.label}</dt><dd className="text-lg font-semibold tabular-nums">{g.median == null ? '–' : `${g.median} d`}</dd><dd className="text-[11px] text-ink-3">median of {g.n}</dd></div>
        ))}
      </dl>
    </Panel>
  );
}

export function ReposChart({ ins }: { ins: Insights }) {
  return (
    <Panel title="Most active repos">
      <HBars rows={ins.commits.byRepo.slice(0, 10).map((r) => ({ key: r.repo, label: <span className="font-mono">{r.repo}</span>, a: r.ai, b: r.total - r.ai }))} a="AI-assisted" b="Other" unit="commits" />
    </Panel>
  );
}

/** Which repo groups the loop has reached: a work item touched at least one of their repos. */
export function AdoptionChart({ ins }: { ins: Insights }) {
  return (
    <Panel title="Adoption by repo group" action={<span className="text-xs text-ink-3">repos a work item touched</span>}>
      <HBars rows={ins.adoption.map((g) => ({ key: g.group, label: g.group, a: g.touched, b: g.repos - g.touched, note: `of ${g.repos}` }))} a="In the loop" b="Not yet" unit="repos" />
    </Panel>
  );
}

/** A person's GitHub profile picture, or their initials when there is none or it does not load. */
export function Avatar({ p, size = 28 }: { p: Person; size?: number }) {
  const [bad, setBad] = useState(false);
  const box = { width: size, height: size };
  return p.avatar && !bad
    ? <img src={`${p.avatar}${p.avatar.includes('?') ? '&' : '?'}s=${size * 2}`} alt="" loading="lazy" onError={() => setBad(true)} className="shrink-0 rounded-full bg-sunk object-cover" style={box} />
    : <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-sunk font-semibold text-ink-2" style={{ ...box, fontSize: Math.round(size * 0.38) }}>{initials(p.name)}</span>;
}

/** What happens to pull requests: merged or closed, reviewed or not, how fast; for everyone and per team (repo group). */
export function AcceptancePanel({ ins }: { ins: Insights }) {
  const a = ins.acceptance;
  if (!a) return null;
  const kpi: [string, string, string][] = [
    [a.mergeRate == null ? '–' : `${a.mergeRate}%`, 'merged', `${a.merged} merged, ${a.closedUnmerged} closed without merging`],
    [a.reviewedShare == null ? '–' : `${a.reviewedShare}%`, 'reviewed', 'merged pull requests a colleague reviewed'],
    [fmtHours(a.hoursToFirstReview), 'to first review', 'median, from opening'],
    [fmtHours(a.hoursToMerge), 'to merge', 'median, from opening'],
    [String(a.reviews), 'reviews', `${a.approvals} approvals`],
  ];
  return (
    <Panel title="Code acceptance" action={<Link to="/people?sort=reviews" className="text-xs underline">Reviewers</Link>}>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {kpi.map(([v, l, n]) => <div key={l}><dd className="text-xl font-semibold tabular-nums">{v}</dd><dt className="text-xs text-ink-2">{l}</dt><dd className="text-[11px] text-ink-3">{n}</dd></div>)}
      </dl>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="text-left text-xs text-ink-2"><tr>{['Team (repo group)', 'Merged', 'Closed', 'Open', 'Merge rate', 'Reviewed', 'First review', 'To merge'].map((h, i) => <th key={h} scope="col" className={cx('px-2 py-1.5 font-semibold', i > 0 && 'text-right')}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {a.byGroup.map((g) => (
              <tr key={g.group}>
                <td className="px-2 py-1.5">{g.group}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{g.merged}</td>
                <td className="px-2 py-1.5 text-right tabular-nums text-ink-2">{g.closedUnmerged}</td>
                <td className="px-2 py-1.5 text-right tabular-nums text-ink-2">{g.open}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{g.mergeRate == null ? '–' : `${g.mergeRate}%`}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{g.reviewedShare == null ? '–' : `${g.reviewedShare}%`}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmtHours(g.hoursToFirstReview)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmtHours(g.hoursToMerge)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] text-ink-3">Pull requests opened in the last {ins.weeks.length - 1} weeks in every repo of the workspace, from GitHub. Reviews by bots and by the author are left out.</p>
    </Panel>
  );
}

export const initials = (n: string) => n.split(/[\s_-]+/).filter(Boolean).slice(0, 2).map((x) => x[0]!.toUpperCase()).join('');
const shortDate = (d: string | null) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '–');

/** One person in detail: what they did, how much of it with AI, the work they started, their weekly rhythm. */
export function PersonCard({ p, rank, weeks }: { p: Person; rank?: number; weeks: string[] }) {
  return (
    <div className="flex min-w-0 flex-col rounded-lg border border-line bg-paper p-3">
      <div className="flex items-center gap-2.5">
        <Avatar p={p} size={36} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium" title={p.name}>{rank ? <span className="mr-1 tabular-nums text-ink-3">{rank}.</span> : null}{p.name}</div>
          <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-ink-3">active {shortDate(p.last)}{recent(p.firstAi, 30) && <span className="whitespace-nowrap rounded-full border border-ok px-1.5 text-ok">new to AI</span>}</div>
        </div>
      </div>
      <dl className="mt-2.5 grid grid-cols-4 gap-2 text-center text-[11px] text-ink-3">
        <div><dd className="text-base font-semibold tabular-nums text-ink">{p.commits}</dd><dt>commits</dt></div>
        <div><dd className="text-base font-semibold tabular-nums text-ink">{p.ai}</dd><dt>AI-assisted</dt></div>
        <div><dd className="text-base font-semibold tabular-nums text-ink">{p.agentPrs}<span className="text-xs font-normal text-ink-3">/{p.prs}</span></dd><dt>agent PRs</dt></div>
        <div><dd className="text-base font-semibold tabular-nums text-ink">{p.agentRuns || '–'}</dd><dt>agent runs</dt></div>
      </dl>
      <dl className="mt-2 grid grid-cols-4 gap-2 text-center text-[11px] text-ink-3">
        <div><dd className="text-sm font-semibold tabular-nums text-ink">{p.acceptance?.mergeRate == null ? '–' : `${p.acceptance.mergeRate}%`}</dd><dt>merged</dt></div>
        <div><dd className="text-sm font-semibold tabular-nums text-ink">{fmtHours(p.acceptance?.hoursToMerge)}</dd><dt>to merge</dt></div>
        <div><dd className="text-sm font-semibold tabular-nums text-ink">{p.reviews || 0}</dd><dt>reviews</dt></div>
        <div><dd className="text-sm font-semibold tabular-nums text-ink">{p.workspace || '–'}</dd><dt>workspace</dt></div>
      </dl>
      {p.weeks.some((w) => w > 0) && (
        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-ink-3"><span>per week</span><Sparkline values={p.weeks} labels={weeks} label={`${p.name}: activity per week`} /></div>
      )}
      {p.commits > 0 && (
        <div className="mt-2 flex items-center gap-2 text-[11px] text-ink-3">
          <span className="h-1.5 flex-1 rounded-full bg-sunk"><span className="block h-full rounded-full" style={{ width: `${pct(p.ai, p.commits)}%`, background: 'var(--series-1)' }} /></span>
          <span className="tabular-nums">{pct(p.ai, p.commits)}% AI-assisted</span>
        </div>
      )}
      {p.firstAi && <div className="mt-1.5 text-[11px] text-ink-3">first AI-assisted commit {shortDate(p.firstAi)}</div>}
      {p.started.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{p.started.map((k) => <Link key={k} to={`/work/${k}/overview`} className="rounded border border-line px-1.5 font-mono text-[10.5px] text-ink-2 hover:border-ink">{k}</Link>)}</div>}
      {p.repos.length > 0 && <div className="mt-1.5 truncate font-mono text-[10.5px] text-ink-3" title={p.repos.join(', ')}>{p.repos.join(', ')}</div>}
      {p.achievements.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{p.achievements.map((a) => <Pill key={a} className="text-[10.5px]">{a}</Pill>)}</div>}
    </div>
  );
}

/** The people who use AI most in their work (AI-assisted commits, agent pull requests, shared agent runs). */
export function TopPeople({ ins, n = 10 }: { ins: Insights; n?: number }) {
  const top = topPeople(ins, n);
  const max = Math.max(1, ...top.map(usage));
  return (
    <Panel title="Top people using AI" action={<Link to="/people" className="text-xs underline">All people · {ins.people.filter(isAgentic).length}</Link>}>
      <div className="mb-2"><Legend items={[['AI-assisted commits', '--series-1'], ['Agent pull requests', '--series-2']]} /></div>
      <ol className="space-y-2">
        {top.map((p, i) => (
          <li key={p.name}>
            <Link to={`/people?q=${encodeURIComponent(p.name)}`} className="grid grid-cols-[18px_28px_minmax(0,8.5rem)_minmax(0,1fr)_auto] items-center gap-2 text-xs hover:underline">
              <span className="text-right tabular-nums text-ink-3">{i + 1}</span>
              <Avatar p={p} size={28} />
              <span className="truncate font-medium text-ink" title={p.name}>{p.name}{recent(p.firstAi, 30) && <span className="ml-1 text-ok">★</span>}</span>
              <span className="flex h-2.5 items-center gap-[2px]" style={{ width: `${Math.max(3, (usage(p) / max) * 100)}%` }} title={`${p.ai} AI-assisted commits, ${p.agentPrs} agent pull requests`}>
                {p.ai > 0 && <span className="h-full rounded-l-[4px] last:rounded-r-[4px]" style={{ width: `${(p.ai / usage(p)) * 100}%`, background: 'var(--series-1)' }} />}
                {p.agentPrs > 0 && <span className="h-full rounded-r-[4px] first:rounded-l-[4px]" style={{ width: `${(p.agentPrs / usage(p)) * 100}%`, background: 'var(--series-2)' }} />}
              </span>
              <span className="tabular-nums text-ink-2">{p.ai} · {p.agentPrs}</span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[11px] text-ink-3">Ranked by AI-assisted commits plus agent pull requests in {ins.weeks.length - 1} weeks. ★ new to AI this month.</p>
    </Panel>
  );
}

/** The digest as plain text, to paste into Slack or an email. */
export function digestText(ins: Insights, specs: Spec[], brand: string) {
  const flight = specs.filter((s) => !['intent', 'maintain'].includes(s.phase));
  const lines = [
    `*${brand} engineering: the week to ${ins.generated}*`,
    `• ${flight.length} work items in flight, ${specs.length} in total`,
    `• ${pct(ins.commits.ai, ins.commits.total)}% of ${ins.commits.total} commits AI-assisted (last ${ins.weeks.length - 1} weeks, ${ins.commits.repos} repos)`,
    ...(ins.prs.available ? [`• ${ins.prs.merged} pull requests merged, ${ins.prs.agentMerged} of them by agents; ${ins.prs.open} open`] : []),
    `• ${ins.agents.thisWeek} agent runs this week, ${ins.agents.total} in ${ins.weeks.length - 1} weeks`,
    `• ${ins.people.filter(isAgentic).length} people using AI, ${ins.people.filter(usesWorkspace).length} in the agentic workspace`,
    ...(ins.acceptance ? [`• Code acceptance: ${ins.acceptance.mergeRate ?? '–'}% of closed pull requests merged, ${ins.acceptance.reviewedShare ?? '–'}% reviewed, first review in ${fmtHours(ins.acceptance.hoursToFirstReview)}, merged in ${fmtHours(ins.acceptance.hoursToMerge)} (medians)`] : []),
    '', '*Highlights*', ...ins.events.filter((e) => !NEWS_KIND[e.kind]?.routine).slice(0, 6).map((e) => `• ${e.text}`),
  ];
  return lines.join('\n');
}
