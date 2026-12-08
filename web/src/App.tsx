import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { HubContext, loadHub, useHub, type Hub } from './lib/data';
import { legacyRoute } from './lib/routes';
import { Gate, GATE_KEY, gateOff, isUnlocked } from './components/Gate';
import { Shell } from './components/Shell';
import { Empty, ErrorNote } from './components/ui';
import { Home } from './pages/Home';
import { Work } from './pages/Work';
import { WorkItem } from './pages/WorkItem';
import { Quality } from './pages/Quality';
import { Environments } from './pages/Environments';
import { Knowledge } from './pages/Knowledge';
import { Doc, SectionPage } from './pages/Doc';
import { Questions } from './pages/Questions';
import { Learning } from './pages/Learning';
import { SystemPage } from './pages/System';
import { Releases } from './pages/Releases';
import { Architecture } from './pages/Architecture';
import { Agents } from './pages/Agents';
import { ChatPage } from './components/Chat';
import { Insights } from './pages/Insights';
import { People } from './pages/People';
import { News } from './pages/News';
import { OperationsPage } from './pages/Operations';
import { AgentWidget } from './pages/AgentStudio';
import { AppsPage } from './pages/Apps';

function Legacy() {
  const hub = useHub();
  const loc = useLocation();
  const to = legacyRoute(loc.pathname + loc.search, hub);
  if (to && to !== loc.pathname) return <Navigate to={to} replace />;
  return <Empty>There is no page at {loc.pathname}.</Empty>;
}

export function App() {
  const [hub, setHub] = useState<Hub | null>(null);
  const [error, setError] = useState('');
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    loadHub().then((h) => {
      setHub(h);
      setUnlocked(isUnlocked(h.brand));
      document.title = `${h.brand.name} Engineering Hub`;
    }, (e) => setError(String(e.message || e)));
  }, []);

  if (error) return <div className="mx-auto max-w-xl p-8"><ErrorNote>The hub content did not load ({error}). Run the hub's sync and build, then reload.</ErrorNote></div>;
  if (!hub) return <div className="grid min-h-dvh place-items-center text-sm text-ink-3" aria-busy>Loading the hub</div>;
  if (!unlocked) return <Gate brand={hub.brand} onUnlock={() => setUnlocked(true)} />;

  const signOut = () => { try { sessionStorage.removeItem(GATE_KEY); } catch { /* storage may be blocked */ } setUnlocked(false); };

  return (
    <HubContext.Provider value={hub}>
      <HashRouter>
        <Routes>
          <Route path="/embed/:name" element={<AgentWidget />} />
          <Route path="*" element={<Shell onSignOut={gateOff(hub.brand) ? undefined : signOut}><Routes>
            <Route path="/" element={<Home />} />
            <Route path="/work" element={<Work />} />
            <Route path="/work/:key/:tab?" element={<WorkItem />} />
            <Route path="/apps" element={<AppsPage />} />
            <Route path="/quality/:view?" element={<Quality />} />
            <Route path="/environments/:page?" element={<Environments />} />
            <Route path="/system/:lens?" element={<SystemPage />} />
            <Route path="/agents/:view?/:sub?" element={<Agents />} />
            <Route path="/chat/:id?" element={<ChatPage />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/people" element={<People />} />
            <Route path="/news" element={<News />} />
            <Route path="/operations/:view?/:id?/:tab?" element={<OperationsPage />} />
            <Route path="/knowledge/:page?/:id?/:sub?" element={<Knowledge />} />
            <Route path="/questions/:view?" element={<Questions />} />
            <Route path="/learn/:course?/:lesson?" element={<Learning />} />
            <Route path="/releases/:id?" element={<Releases />} />
            <Route path="/architecture/:view?/:id?" element={<Architecture />} />
            <Route path="/doc/*" element={<Doc />} />
            <Route path="/section/:id" element={<SectionPage />} />
            <Route path="*" element={<Legacy />} />
          </Routes></Shell>} />
        </Routes>
      </HashRouter>
    </HubContext.Provider>
  );
}
