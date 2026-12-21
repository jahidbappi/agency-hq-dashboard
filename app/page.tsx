'use client';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Target,
  BriefcaseBusiness,
  FileText,
  Layers,
  Wallet,
  Plug,
  Zap,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Search,
  ChevronRight,
  ShieldCheck,
  Download,
  Code2,
  Workflow,
  Palette,
  PenTool,
  BarChart3,
  Globe,
  Clock,
  Check,
  RefreshCw,
  Copy,
  ExternalLink,
  Settings2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Toaster, toast } from 'sonner';
import {
  initial,
  money,
  totals,
  stages,
  type State,
  type Entry,
} from '@/lib/model';
const nav = [
  ['Overview', LayoutDashboard],
  ['Opportunities', Target],
  ['Expansion jobs', Zap],
  ['Proposals', FileText],
  ['Projects', BriefcaseBusiness],
  ['Services & portfolio', Layers],
  ['Finances', Wallet],
  ['Connections', Plug],
  ['Activity & backups', ShieldCheck],
] as const;
const services = [
  [
    'Website development',
    'Responsive websites, landing pages, and business dashboards.',
    Code2,
  ],
  [
    'Business automation',
    'Practical workflows that connect tools and reduce repetitive work.',
    Workflow,
  ],
  [
    'Design & creative',
    'Brand assets, presentation design, and digital content.',
    Palette,
  ],
  [
    'Content & research',
    'Clear writing, structured research, and useful business documents.',
    PenTool,
  ],
  [
    'Data & reporting',
    'Spreadsheet systems, data cleanup, and decision-ready reports.',
    BarChart3,
  ],
  [
    'E-commerce support',
    'Product content, storefront improvements, and catalog organization.',
    Globe,
  ],
] as const;
const emptyEntry = (kind: string): Entry => ({
  id: '',
  kind,
  title: '',
  client: '',
  platform: 'Direct',
  value: 0,
  stage: stages[kind][0],
  notes: '',
  url: '',
  date: new Date().toISOString().slice(0, 10),
  created: '',
});
function Picker({
  value,
  onChange,
  items,
  label,
  id,
}: {
  value: string;
  onChange: (s: string) => void;
  items: string[];
  label: string;
  id?: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v)}>
      <SelectTrigger id={id} aria-label={label} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((x) => (
          <SelectItem key={x} value={x}>
            {x}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
function Empty({
  icon: Icon,
  title,
  text,
  action,
  onClick,
}: {
  icon: typeof Target;
  title: string;
  text: string;
  action?: string;
  onClick?: () => void;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={24} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && (
        <Button variant="outline" onClick={onClick}>
          <Plus size={15} />
          {action}
        </Button>
      )}
    </div>
  );
}
export default function Home() {
  const [page, setPage] = useState('Overview');
  const [data, setData] = useState<State>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Entry | null>(null);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All stages');
  const [goalOpen, setGoalOpen] = useState(false);
  const [target, setTarget] = useState(50000);
  const [start, setStart] = useState(initial.start);
  const [connection, setConnection] = useState('Checking');
  async function load() {
    setLoading(true);
    try {
      const r = await fetch('/api/workspace');
      const j = (await r.json()) as {
        error?: string;
        state: State;
        storage: string;
      };
      if (!r.ok) throw Error(j.error || 'Workspace unavailable');
      setData(j.state);
      setConnection(j.storage);
      setError('');
    } catch (e) {
      setError((e as Error).message);
      setConnection('Not connected');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);
  async function mutate(body: object) {
    setSaving(true);
    try {
      const r = await fetch('/api/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, revision: data.revision }),
      });
      const j = (await r.json()) as {
        error?: string;
        state: State;
        storage: string;
      };
      if (!r.ok) throw Error(j.error || 'Could not save');
      setData(j.state);
      toast.success('Saved. A recovery snapshot was created first.');
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setSaving(false);
    }
  }
  function go(p: string) {
    setPage(p);
    setQuery('');
    setFilter('All stages');
  }
  function add(k: string) {
    setEditing(emptyEntry(k));
  }
  async function save(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (editing && (await mutate({ action: 'save', entry: editing })))
      setEditing(null);
  }
  async function download() {
    try {
      const r = await fetch('/api/workspace?export=1');
      if (!r.ok) throw Error('Backup export unavailable');
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `magic-mirror-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Workspace backup downloaded');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  const t = totals(data);
  const pct = Math.min(
    100,
    data.target > 0 ? (t.revenue / data.target) * 100 : 0,
  );
  const kinds: Record<string, string> = {
    Opportunities: 'opportunity',
    'Expansion jobs': 'expansion',
    Proposals: 'proposal',
    Projects: 'project',
    Finances: 'finance',
  };
  const kind = kinds[page];
  const list = data.entries.filter(
    (x) =>
      x.kind === kind &&
      `${x.title} ${x.client} ${x.platform}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === 'All stages' || x.stage === filter),
  );
  const cards = [
    ['Received this week', money(t.revenue), 'Recorded payments · USD', Wallet],
    [
      'Open pipeline',
      money(t.pipeline),
      'Potential value, not revenue',
      Target,
    ],
    [
      'Active projects',
      String(t.projects),
      'Across planning, production & review',
      BriefcaseBusiness,
    ],
    [
      'Proposals sent',
      String(t.proposals),
      'Manually confirmed submissions',
      ArrowUpRight,
    ],
  ] as const;
  return (
    <SidebarProvider
      style={{ '--sidebar-width': '238px' } as React.CSSProperties}
    >
      <Sidebar>
        <SidebarContent>
          <div className="brand">
            <span className="brand-mark">
              <Layers size={21} />
            </span>
            magic mirror
            <span style={{ color: '#819b88', fontSize: 11, alignSelf: 'end' }}>
              HQ
            </span>
          </div>
          <div
            style={{
              margin: '0 16px',
              padding: '13px 11px',
              border: '1px solid #3a5043',
              borderRadius: 8,
              fontSize: 13,
            }}
            className="row spread"
          >
            <span>Agency workspace</span>
            <span
              className="pill"
              style={{ background: '#344e3e', color: '#d2e5bd' }}
            >
              Private
            </span>
          </div>
          <div className="nav-label">Workspace</div>
          <nav style={{ padding: '0 12px' }}>
            {nav.slice(0, 7).map(([name, Icon]) => (
              <button
                key={name}
                className={`nav-item ${page === name ? 'active' : ''}`}
                onClick={() => go(name)}
              >
                <Icon size={18} />
                {name}
                {name === 'Opportunities' &&
                  data.entries.filter((x) => x.kind === 'opportunity').length >
                    0 && (
                    <span className="badge-count">
                      {
                        data.entries.filter((x) => x.kind === 'opportunity')
                          .length
                      }
                    </span>
                  )}
                {name === 'Expansion jobs' &&
                  data.entries.filter((x) => x.kind === 'expansion').length >
                    0 && (
                    <span className="badge-count">
                      {
                        data.entries.filter((x) => x.kind === 'expansion')
                          .length
                      }
                    </span>
                  )}
              </button>
            ))}
          </nav>
          <div className="nav-label">Operations</div>
          <nav style={{ padding: '0 12px' }}>
            {nav.slice(7).map(([name, Icon]) => (
              <button
                key={name}
                className={`nav-item ${page === name ? 'active' : ''}`}
                onClick={() => go(name)}
              >
                <Icon size={18} />
                {name}
              </button>
            ))}
          </nav>
        </SidebarContent>
        <SidebarFooter>
          <div className="sidebar-foot">
            <div
              className="row"
              style={{ color: '#d1e3c6', fontSize: 14, marginBottom: 8 }}
            >
              <ShieldCheck size={17} />
              Built for your business
            </div>
            <p>
              One workspace. Every opportunity.
              <br />
              From first contact to final delivery.
            </p>
            <div
              style={{
                borderTop: '1px solid #354b3d',
                marginTop: 22,
                paddingTop: 17,
              }}
              className="row"
            >
              <div className="avatar">ME</div>
              <div style={{ fontSize: 13, color: '#e2eadf' }}>
                Agency owner
                <br />
                <span style={{ fontSize: 12, color: '#94aa98' }}>
                  Workspace owner
                </span>
              </div>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>
      <div className="shell">
        <header className="topbar">
          <div className="crumb">
            <SidebarTrigger aria-label="Toggle navigation" />
            <span>Workspace</span>
            <ChevronRight size={14} />
            <span style={{ color: '#35483b' }}>{page}</span>
          </div>
          <div className="top-actions">
            <span className="pill">
              <ShieldCheck size={13} />
              Private workspace
            </span>
            <button aria-label="Refresh workspace" onClick={load}>
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            </button>
            <span className="avatar">JB</span>
          </div>
        </header>
        <main className="workspace">
          <div className="heading">
            <div>
              <div className="eyebrow">Agency command center</div>
              <h1>
                {page === 'Overview' ? 'Let’s build something great.' : page}
              </h1>
              <p className="sub">
                {page === 'Overview'
                  ? 'Your business, your pipeline, your next move.'
                  : page === 'Opportunities'
                    ? 'Turn the right opportunities into lasting client relationships.'
                    : page === 'Expansion jobs'
                      ? 'Pursue adjacent work with honest evidence, a proof sample, and controlled scope.'
                    : page === 'Projects'
                      ? 'Keep every commitment moving toward a great delivery.'
                      : page === 'Proposals'
                        ? 'Thoughtful proposals. Clear scope. Confident communication.'
                        : page === 'Finances'
                          ? 'A clear view of what is billed, received, and spent.'
                          : page === 'Services & portfolio'
                            ? 'Build proof of what we can deliver, before we promise it.'
                            : page === 'Connections'
                              ? 'Connect the tools behind your agency.'
                              : 'Every change, accounted for.'}
              </p>
            </div>
            <div className="row">
              {page === 'Overview' ? (
                <>
                  <Button variant="outline" onClick={() => setGoalOpen(true)}>
                    <Settings2 size={15} />
                    Weekly target
                  </Button>
                  <Button onClick={() => add('opportunity')}>
                    <Plus size={16} />
                    Add opportunity
                  </Button>
                </>
              ) : kind ? (
                <Button onClick={() => add(kind)}>
                  <Plus size={16} />
                  Add {kind === 'finance' ? 'record' : kind}
                </Button>
              ) : page === 'Services & portfolio' ? (
                <Button onClick={() => add('portfolio')}>
                  <Plus size={16} />
                  Add portfolio work
                </Button>
              ) : (
                <Button variant="outline" onClick={download}>
                  <Download size={16} />
                  Export backup
                </Button>
              )}
            </div>
          </div>
          {error && (
            <div className="note" role="alert" style={{ marginBottom: 20 }}>
              {error}{' '}
              <button className="text-link" onClick={load}>
                Try again <RefreshCw size={13} />
              </button>
            </div>
          )}
          {page === 'Overview' && (
            <>
              <section className="goal">
                <div>
                  <div className="row">
                    <span className="pill">
                      <Target size={13} />
                      WEEKLY AMBITION
                    </span>
                    <span style={{ fontSize: 12, color: '#b4c8b9' }}>
                      7-day revenue target
                    </span>
                  </div>
                  <div className="goal-number">
                    {money(t.revenue)} <small>/ {money(data.target)}</small>
                  </div>
                  <p>Every great business starts with its first client.</p>
                  <Progress
                    value={pct}
                    aria-label="Weekly revenue target progress"
                    className="mt-4 mb-3 bg-white/20 [&_[data-slot=progress-indicator]]:bg-[#d2e9b0]"
                  />
                  <div
                    className="row spread"
                    style={{ fontSize: 12, color: '#a9c0ae' }}
                  >
                    <span>Received payments · {data.start}</span>
                    <span>
                      {money(Math.max(0, data.target - t.revenue))} to target
                    </span>
                  </div>
                </div>
                <div className="goal-side">
                  <strong>
                    {pct.toFixed(0)}
                    <span style={{ fontSize: 21 }}>%</span>
                  </strong>
                  <p>of weekly target</p>
                  <button
                    className="text-link"
                    style={{ color: '#d8ecb9', marginTop: 18 }}
                    onClick={() => go('Finances')}
                  >
                    View finances <ArrowUpRight size={15} />
                  </button>
                </div>
              </section>
              <section className="metrics">
                {cards.map(([label, value, note, Icon]) => (
                  <div className="panel metric" key={label}>
                    <div className="metric-label">
                      {label}
                      <Icon size={17} />
                    </div>
                    <div className="metric-value">{value}</div>
                    <div className="metric-note">{note}</div>
                  </div>
                ))}
              </section>
              <div className="grid-main">
                <section className="panel">
                  <div className="row spread">
                    <h2>Your opportunity pipeline</h2>
                    <button
                      className="text-link"
                      onClick={() => go('Opportunities')}
                    >
                      View pipeline <ArrowRight size={15} />
                    </button>
                  </div>
                  {data.entries.some((x) => x.kind === 'opportunity') ? (
                    <div style={{ marginTop: 20 }}>
                      {data.entries
                        .filter((x) => x.kind === 'opportunity')
                        .slice(0, 4)
                        .map((x) => (
                          <button
                            aria-label={'Edit ' + x.title}
                            className="deal"
                            key={x.id}
                            onClick={() => setEditing(x)}
                          >
                            <div className="row spread">
                              <h3>{x.title}</h3>
                              <strong>{money(x.value)}</strong>
                            </div>
                            <div
                              className="row spread"
                              style={{ marginTop: 10 }}
                            >
                              <p>
                                {x.client || 'Client not added'} · {x.platform}
                              </p>
                              <span className="pill">{x.stage}</span>
                            </div>
                          </button>
                        ))}
                    </div>
                  ) : (
                    <Empty
                      icon={Target}
                      title="Your next client starts here"
                      text="Capture a promising opportunity, define the scope, and plan a personal approach."
                      action="Add your first opportunity"
                      onClick={() => add('opportunity')}
                    />
                  )}
                </section>
                <section className="panel">
                  <div className="row spread">
                    <h2>Make your first move</h2>
                    <span className="pill">Launch checklist</span>
                  </div>
                  {[
                    [
                      'Define our first offer',
                      'Create a sample that demonstrates the quality of our work.',
                      'Build portfolio',
                      'Services & portfolio',
                    ],
                    [
                      'Find the right opportunity',
                      'Start with a clear brief and a budget that fits.',
                      'Add opportunity',
                      'Opportunities',
                    ],
                    [
                      'Connect your platforms',
                      'Set up the accounts we’ll use to reach clients.',
                      'View connections',
                      'Connections',
                    ],
                  ].map(([title, desc, action, to], i) => (
                    <div className="check-item" key={title}>
                      <span className="check-num">{i + 1}</span>
                      <div>
                        <h3 style={{ fontSize: 14 }}>{title}</h3>
                        <p>{desc}</p>
                        <button className="text-link" onClick={() => go(to)}>
                          {action}
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </section>
              </div>
              <div className="grid-main bottom-panels">
                <section className="panel">
                  <div className="row spread">
                    <h2>Delivery workspace</h2>
                    <button
                      className="text-link"
                      onClick={() => go('Projects')}
                    >
                      All projects <ArrowRight size={15} />
                    </button>
                  </div>
                  {data.entries.some((x) => x.kind === 'project') ? (
                    data.entries
                      .filter((x) => x.kind === 'project')
                      .slice(0, 3)
                      .map((x) => (
                        <button
                          key={x.id}
                          className="connection"
                          style={{ width: '100%', textAlign: 'left' }}
                          onClick={() => setEditing(x)}
                        >
                          <BriefcaseBusiness size={20} />
                          <div className="connection-main">
                            <h3>{x.title}</h3>
                            <p>
                              {x.client} · {x.date}
                            </p>
                          </div>
                          <span className="pill">{x.stage}</span>
                        </button>
                      ))
                  ) : (
                    <Empty
                      icon={BriefcaseBusiness}
                      title="Space for your best work"
                      text="Projects, milestones, and delivery notes stay organized here."
                      action="Create project"
                      onClick={() => add('project')}
                    />
                  )}
                </section>
                <section className="panel">
                  <div className="row spread">
                    <h2>Latest activity</h2>
                    <Clock size={16} className="muted" />
                  </div>
                  {data.activity.length ? (
                    data.activity.slice(0, 4).map((x) => (
                      <div className="activity" key={x.id}>
                        <span className="dot" />
                        <div>
                          {x.text}
                          <small>{new Date(x.time).toLocaleString()}</small>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div
                      style={{
                        padding: '35px 0',
                        fontSize: 14,
                        color: '#7b897e',
                      }}
                    >
                      A clean slate. Saved updates will appear here as we get to
                      work.
                    </div>
                  )}
                  <div className="note">
                    <ShieldCheck
                      size={16}
                      style={{ display: 'inline', marginRight: 6 }}
                    />
                    Recovery snapshot before every saved change.
                  </div>
                </section>
              </div>
            </>
          )}
          {kind && (
            <>
              <div className="toolbar">
                <div className="search">
                  <Search size={17} />
                  <Input
                    aria-label="Search records"
                    placeholder={`Search ${page.toLowerCase()}…`}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <div className="row">
                  <span
                    className="sub"
                    style={{ margin: 0, whiteSpace: 'nowrap' }}
                  >
                    {list.length} records
                  </span>
                  <Picker
                    label="Filter by stage"
                    value={filter}
                    onChange={setFilter}
                    items={['All stages', ...stages[kind]]}
                  />
                </div>
              </div>
              {page === 'Finances' ? (
                <>
                  <div className="metrics">
                    {[
                      ['Received this week', t.revenue],
                      ['Expenses this week', t.expenses],
                      ['Net cash this week', t.revenue - t.expenses],
                      ['Weekly target', data.target],
                    ].map(([k, v]) => (
                      <div className="panel" key={k}>
                        <p className="metric-label">{k}</p>
                        <p className="metric-value">{money(Number(v))}</p>
                      </div>
                    ))}
                  </div>
                  <div className="panel">
                    <div className="row spread">
                      <h2>Financial records</h2>
                      <span className="pill">USD · Manually recorded</span>
                    </div>
                    <Table className="money-table">
                      <TableHeader>
                        <TableRow>
                          {[
                            'Description',
                            'Client',
                            'Type',
                            'Date',
                            'Amount',
                          ].map((x) => (
                            <TableHead key={x}>{x}</TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {list.map((x) => (
                          <TableRow key={x.id}>
                            <TableCell>
                              <button
                                className="text-link"
                                onClick={() => setEditing(x)}
                              >
                                {x.title}
                              </button>
                            </TableCell>
                            <TableCell>{x.client || '—'}</TableCell>
                            <TableCell>
                              <span className="pill">{x.stage}</span>
                            </TableCell>
                            <TableCell>{x.date}</TableCell>
                            <TableCell>{money(x.value)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {!list.length && (
                      <Empty
                        icon={Wallet}
                        title="No financial records yet"
                        text="Record invoices, confirmed payments, and expenses. An invoice does not count as received revenue."
                        action="Add financial record"
                        onClick={() => add('finance')}
                      />
                    )}
                  </div>
                </>
              ) : page === 'Opportunities' ||
                page === 'Expansion jobs' ||
                page === 'Projects' ? (
                <div
                  className="kanban"
                  style={
                    page === 'Opportunities' || page === 'Expansion jobs'
                      ? { gridTemplateColumns: 'repeat(6,minmax(215px,1fr))' }
                      : undefined
                  }
                >
                  {stages[kind].map((stage) => (
                    <section className="lane" key={stage}>
                      <div className="lane-head">
                        <span>{stage}</span>
                        <span className="muted">
                          {list.filter((x) => x.stage === stage).length}
                        </span>
                      </div>
                      {list
                        .filter((x) => x.stage === stage)
                        .map((x) => (
                          <button
                            aria-label={'Edit ' + x.title}
                            className="deal"
                            key={x.id}
                            onClick={() => setEditing(x)}
                          >
                            <span className="pill">{x.platform}</span>
                            <h3>{x.title}</h3>
                            <p>{x.client || 'Client not added'}</p>
                            <div className="deal-foot">
                              <strong>{money(x.value)}</strong>
                              <span className="muted" style={{ fontSize: 12 }}>
                                {x.date}
                              </span>
                            </div>
                          </button>
                        ))}
                      {!list.some((x) => x.stage === stage) && (
                        <div className="lane-empty">
                          No {stage.toLowerCase()} work
                        </div>
                      )}
                    </section>
                  ))}
                </div>
              ) : (
                <div className="panel">
                  {list.length ? (
                    list.map((x) => (
                      <button
                        aria-label={'Edit ' + x.title}
                        className="deal"
                        key={x.id}
                        onClick={() => setEditing(x)}
                      >
                        <div className="row spread">
                          <h3>{x.title}</h3>
                          <span className="pill">{x.stage}</span>
                        </div>
                        <p>
                          {x.client} · {x.platform} · {money(x.value)}
                        </p>
                        <p style={{ marginTop: 12, whiteSpace: 'pre-wrap' }}>
                          {x.notes.slice(0, 200)}
                          {x.notes.length > 200 ? '…' : ''}
                        </p>
                      </button>
                    ))
                  ) : (
                    <Empty
                      icon={FileText}
                      title="Make every proposal personal"
                      text="Save a proposal draft with scope, price, and next steps. Sending remains a separate platform action."
                      action="Write a proposal"
                      onClick={() => add('proposal')}
                    />
                  )}
                </div>
              )}
            </>
          )}
          {page === 'Services & portfolio' && (
            <>
              <div className="note" style={{ marginBottom: 22 }}>
                Service ideas are starting points. Add a completed sample and
                validate delivery before offering a service to clients.
              </div>
              <div className="service-grid">
                {services.map(([name, desc, Icon]) => (
                  <section key={name} className="panel service-card">
                    <div className="service-icon">
                      <Icon size={23} />
                    </div>
                    <h2>{name}</h2>
                    <p>{desc}</p>
                    <div className="service-bottom">
                      <span className="pill amber">Needs sample</span>
                      <button
                        className="text-link"
                        onClick={() =>
                          setEditing({
                            ...emptyEntry('portfolio'),
                            title: name + ' — sample',
                            notes:
                              'Brief:\n\nApproach:\n\nDeliverables:\n\nQuality checks:\n\nResult:',
                          })
                        }
                      >
                        Create sample <Plus size={14} />
                      </button>
                    </div>
                  </section>
                ))}
              </div>
              <section className="panel" style={{ marginTop: 24 }}>
                <div className="row spread">
                  <h2>Portfolio library</h2>
                  <span className="pill">
                    {data.entries.filter((x) => x.kind === 'portfolio').length}{' '}
                    entries
                  </span>
                </div>
                {data.entries.filter((x) => x.kind === 'portfolio').length ? (
                  <div style={{ marginTop: 20 }}>
                    {data.entries
                      .filter((x) => x.kind === 'portfolio')
                      .map((x) => (
                        <button
                          aria-label={'Edit ' + x.title}
                          className="deal"
                          key={x.id}
                          onClick={() => setEditing(x)}
                        >
                          <div className="row spread">
                            <h3>{x.title}</h3>
                            <span className="pill">{x.stage}</span>
                          </div>
                          <p style={{ marginTop: 10 }}>
                            {x.notes.slice(0, 160)}
                          </p>
                        </button>
                      ))}
                  </div>
                ) : (
                  <Empty
                    icon={Layers}
                    title="Let the work speak"
                    text="Store sample projects and genuine client work with their briefs, outcomes, and artifact links."
                  />
                )}
              </section>
            </>
          )}
          {page === 'Connections' && (
            <div className="two-col">
              <section className="panel">
                <h2>Platform connections</h2>
                {[
                  [
                    'Upwork',
                    'up',
                    'Proposals and client opportunities',
                    'https://www.upwork.com/',
                  ],
                  [
                    'Fiverr',
                    'fi',
                    'Service listings and orders',
                    'https://www.fiverr.com/',
                  ],
                  [
                    'GitHub',
                    'gh',
                    'Source code and deployments',
                    'https://github.com/',
                  ],
                  [
                    'Supabase',
                    'S',
                    'Database, backups, and project settings',
                    'https://supabase.com/dashboard',
                  ],
                ].map(([n, logo, desc, url]) => (
                  <div className="connection" key={n}>
                    <div className="connection-logo">{logo}</div>
                    <div className="connection-main">
                      <h3>{n}</h3>
                      <p>{desc}</p>
                      <span className="pill" style={{ marginTop: 7 }}>
                        {n === 'GitHub' ? 'Repository linked' : n === 'Supabase' && connection === 'Supabase'
                          ? 'Connected'
                          : 'Not connected'}
                      </span>
                    </div>
                    <a
                      className="text-link"
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open <ExternalLink size={14} />
                    </a>
                  </div>
                ))}
              </section>
              <div>
                <section className="panel">
                  <div className="row spread">
                    <h2>Automation readiness</h2>
                    <span className="pill amber">Not running</span>
                  </div>
                  <div style={{ padding: '26px 0' }}>
                    <Zap size={30} color="#658a5d" />
                    <h3 style={{ marginTop: 16 }}>
                      Connect before we automate
                    </h3>
                    <p className="sub" style={{ lineHeight: 1.7 }}>
                      No outreach or delivery workers are connected yet.
                      Background actions need a supported integration,
                      credentials, and a verified run before becoming active.
                    </p>
                  </div>
                  <div className="note">
                    Platform actions are never marked sent or completed just
                    because a draft was saved.
                  </div>
                </section>
                <section className="panel" style={{ marginTop: 22 }}>
                  <div className="row spread">
                    <h2>Workspace storage</h2>
                    <span className="pill">{connection}</span>
                  </div>
                  <p className="sub">
                    Saved records, activity history, and recovery snapshots.
                  </p>
                  <Button
                    variant="outline"
                    style={{ marginTop: 18 }}
                    onClick={load}
                  >
                    <RefreshCw size={15} />
                    Check connection
                  </Button>
                </section>
              </div>
            </div>
          )}
          {page === 'Activity & backups' && (
            <div className="two-col">
              <section className="panel">
                <h2>Workspace activity</h2>
                {data.activity.length ? (
                  data.activity.map((x) => (
                    <div className="activity" key={x.id}>
                      <Check size={16} color="#588367" />
                      <div>
                        {x.text}
                        <small>{new Date(x.time).toLocaleString()}</small>
                      </div>
                    </div>
                  ))
                ) : (
                  <Empty
                    icon={Clock}
                    title="Nothing to audit yet"
                    text="Record changes and their timestamps appear here."
                  />
                )}
              </section>
              <section className="panel" style={{ alignSelf: 'start' }}>
                <div className="service-icon">
                  <ShieldCheck size={24} />
                </div>
                <h2>Your work deserves a safety net</h2>
                <p
                  className="sub"
                  style={{ lineHeight: 1.8, margin: '14px 0 20px' }}
                >
                  Every saved change creates a snapshot of the previous
                  workspace in the same transaction. Download an independent
                  copy for safekeeping.
                </p>
                <Button onClick={download}>
                  <Download size={16} />
                  Download workspace backup
                </Button>
                <p className="sub" style={{ fontSize: 12, marginTop: 15 }}>
                  Includes records and activity. Linked external files and
                  account credentials are not included.
                </p>
              </section>
            </div>
          )}
        </main>
      </div>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="modal">
          <DialogTitle>
            {editing?.id ? 'Edit' : 'New'}{' '}
            {editing?.kind === 'finance' ? 'financial record' : editing?.kind}
          </DialogTitle>
          <DialogDescription>
            Keep the details specific, accurate, and ready for the next step.
          </DialogDescription>
          {editing && (
            <form onSubmit={save}>
              <div className="form-grid">
                <label className="field wide" htmlFor="field-1">
                  Title
                  <Input
                    id="field-1"
                    required
                    maxLength={180}
                    value={editing.title}
                    onChange={(e) =>
                      setEditing({ ...editing, title: e.target.value })
                    }
                    placeholder="A clear name for this work"
                  />
                </label>
                <label className="field" htmlFor="field-2">
                  Client / company
                  <Input
                    id="field-2"
                    maxLength={180}
                    value={editing.client}
                    onChange={(e) =>
                      setEditing({ ...editing, client: e.target.value })
                    }
                  />
                </label>
                <label className="field" htmlFor="field-3">
                  Platform
                  <Picker
                    id="field-3"
                    label="Platform"
                    value={editing.platform}
                    onChange={(v) => setEditing({ ...editing, platform: v })}
                    items={[
                      'Direct',
                      'Contra',
                      'Upwork',
                      'Fiverr',
                      'Freelancer',
                      'LinkedIn',
                      'Other',
                    ]}
                  />
                </label>
                <label className="field" htmlFor="field-4">
                  {editing.kind === 'finance' ? 'Amount' : 'Budget / value'}{' '}
                  (USD)
                  <Input
                    id="field-4"
                    type="number"
                    min="0"
                    max="100000000"
                    step="0.01"
                    required
                    value={editing.value}
                    onChange={(e) =>
                      setEditing({ ...editing, value: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="field" htmlFor="field-5">
                  Status
                  <Picker
                    id="field-5"
                    label="Status"
                    value={editing.stage}
                    onChange={(v) => setEditing({ ...editing, stage: v })}
                    items={stages[editing.kind]}
                  />
                </label>
                <label className="field" htmlFor="field-6">
                  {editing.kind === 'finance'
                    ? 'Record date'
                    : 'Next follow-up / due date'}
                  <Input
                    id="field-6"
                    required
                    type="date"
                    value={editing.date}
                    onChange={(e) =>
                      setEditing({ ...editing, date: e.target.value })
                    }
                  />
                </label>
                <label className="field" htmlFor="field-7">
                  Source / deliverable link
                  <Input
                    id="field-7"
                    type="url"
                    value={editing.url}
                    onChange={(e) =>
                      setEditing({ ...editing, url: e.target.value })
                    }
                    placeholder="https://"
                  />
                </label>
                <label className="field wide" htmlFor="field-8">
                  {editing.kind === 'proposal'
                    ? 'Proposal draft'
                    : editing.kind === 'expansion'
                      ? 'Evidence, risks & next steps'
                      : 'Scope, next steps & notes'}
                  <Textarea
                    id="field-8"
                    maxLength={20000}
                    value={editing.notes}
                    onChange={(e) =>
                      setEditing({ ...editing, notes: e.target.value })
                    }
                  />
                </label>
              </div>
              <div className="row spread">
                <div className="row">
                  {editing.notes && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(editing.notes);
                          toast.success('Copied to clipboard');
                        } catch {
                          toast.error('Clipboard access unavailable');
                        }
                      }}
                    >
                      <Copy size={14} />
                      Copy notes
                    </Button>
                  )}
                  {editing.url && /^https?:/.test(editing.url) && (
                    <a
                      href={editing.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Open source link"
                    >
                      <ExternalLink size={17} />
                    </a>
                  )}
                </div>
                <Button type="submit" disabled={saving || loading}>
                  {saving ? 'Saving…' : 'Save record'}
                  <ArrowRight size={15} />
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={goalOpen} onOpenChange={setGoalOpen}>
        <DialogContent className="modal">
          <DialogTitle>Set your weekly ambition</DialogTitle>
          <DialogDescription>
            A target is a goal, not a revenue forecast.
          </DialogDescription>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await mutate({ action: 'goal', target, start }))
                setGoalOpen(false);
            }}
          >
            <label className="field" htmlFor="field-9">
              Revenue target (USD)
              <Input
                id="field-9"
                required
                type="number"
                min="1"
                max="100000000"
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
              />
            </label>
            <label className="field" htmlFor="field-10">
              Week starts
              <Input
                id="field-10"
                type="date"
                required
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <Button disabled={saving}>Save target</Button>
          </form>
        </DialogContent>
      </Dialog>
      <Toaster position="bottom-right" richColors />
    </SidebarProvider>
  );
}
