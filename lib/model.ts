export type Entry = {
  id: string;
  kind: string;
  title: string;
  client: string;
  platform: string;
  value: number;
  stage: string;
  notes: string;
  url: string;
  date: string;
  created: string;
};
export type State = {
  entries: Entry[];
  activity: { id: string; text: string; time: string }[];
  target: number;
  start: string;
  revision: number;
};
export const initial: State = {
  entries: [],
  activity: [],
  target: 50000,
  start: '2026-09-05',
  revision: 0,
};
export const stages: Record<string, string[]> = {
  opportunity: [
    'Discovered',
    'Qualified',
    'Proposal',
    'Negotiation',
    'Won',
    'Lost',
  ],
  expansion: [
    'Discovered',
    'Capability check',
    'Sample building',
    'Ready to apply',
    'Applied',
    'Closed',
  ],
  project: ['Planning', 'In progress', 'Review', 'Delivered'],
  proposal: ['Draft', 'Ready', 'Sent', 'Replied', 'Closed'],
  portfolio: ['Sample', 'Client work'],
  finance: ['Invoice', 'Payment', 'Expense'],
  service: ['Needs sample', 'Ready to offer'],
};
export const money = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
export function totals(s: State) {
  const e = s.entries;
  const end = new Date(s.start + 'T00:00:00Z');
  end.setUTCDate(end.getUTCDate() + 7);
  const week = e.filter(
    (x) => x.date >= s.start && x.date < end.toISOString().slice(0, 10),
  );
  return {
    revenue: week
      .filter((x) => x.kind === 'finance' && x.stage === 'Payment')
      .reduce((a, x) => a + x.value, 0),
    pipeline: e
      .filter(
        (x) => x.kind === 'opportunity' && !['Won', 'Lost'].includes(x.stage),
      )
      .reduce((a, x) => a + x.value, 0),
    projects: e.filter((x) => x.kind === 'project' && x.stage !== 'Delivered')
      .length,
    proposals: e.filter(
      (x) => x.kind === 'proposal' && ['Sent', 'Replied'].includes(x.stage),
    ).length,
    expenses: week
      .filter((x) => x.kind === 'finance' && x.stage === 'Expense')
      .reduce((a, x) => a + x.value, 0),
  };
}
