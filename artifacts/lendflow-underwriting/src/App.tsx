import { useEffect, useMemo, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useCalculateAmortization, useCreateRisk, useGenerateMemo, useGetDeals, useGetRisks, useUpdateDealStage, getGetDealsQueryKey, getGetRisksQueryKey } from '@workspace/api-client-react';
import type { AmortizationResult, Deal, Risk } from '@workspace/api-client-react';
import { AlertCircle, ArrowDownRight, ArrowUpRight, BarChart3, BookOpen, Check, ChevronDown, ChevronRight, CircleHelp, Clock3, FileText, GripVertical, LayoutGrid, LoaderCircle, Plus, RefreshCw, Search, Send, ShieldAlert, SlidersHorizontal, Sparkles, Table2, X, Zap } from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Router as WouterRouter, useLocation } from 'wouter';

const queryClient = new QueryClient();

type View = 'pipeline' | 'securities' | 'diligence' | 'memo';
type Stage = 'Sourcing' | 'Screening' | 'Underwriting' | 'Due Diligence' | 'Financial Analysis' | 'Risk Assessment' | 'Investment Committee' | 'Closing';
const stages: Stage[] = ['Sourcing', 'Screening', 'Underwriting', 'Due Diligence', 'Financial Analysis', 'Risk Assessment', 'Investment Committee', 'Closing'];
const stageTone: Record<Stage, string> = {
  Sourcing: 'bg-slate-200 text-slate-700',
  Screening: 'bg-slate-200 text-slate-700',
  Underwriting: 'bg-blue-100 text-blue-800',
  'Due Diligence': 'bg-amber-100 text-amber-800',
  'Financial Analysis': 'bg-violet-100 text-violet-800',
  'Risk Assessment': 'bg-orange-100 text-orange-800',
  'Investment Committee': 'bg-lime-100 text-lime-900',
  Closing: 'bg-emerald-100 text-emerald-800',
};

function formatMoney(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 1, notation: 'compact' }).format(value);
}

function normalizeStage(value: string): Stage {
  const match = stages.find((stage) => stage.toLowerCase() === value.toLowerCase());
  return match ?? 'Sourcing';
}

function Button({ children, onClick, variant = 'primary', disabled = false, testId, className = '', type = 'button' }: { children: React.ReactNode; onClick?: () => void; variant?: 'primary' | 'quiet' | 'outline' | 'danger'; disabled?: boolean; testId: string; className?: string; type?: 'button' | 'submit' }) {
  const styles = {
    primary: 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] hover:bg-[hsl(224_44%_25%)]',
    quiet: 'bg-transparent text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--secondary))] hover:text-[hsl(var(--foreground))]',
    outline: 'border border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]',
    danger: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
  };
  return <button data-testid={testId} type={type} onClick={onClick} disabled={disabled} className={`inline-flex items-center justify-center gap-2 rounded-[3px] px-3 py-2 text-[11px] font-bold tracking-[.05em] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}>{children}</button>;
}

function Sidebar({ view, setView }: { view: View; setView: (view: View) => void }) {
  const items: { id: View; label: string; icon: typeof LayoutGrid; shortcut: string }[] = [
    { id: 'pipeline', label: 'Deal pipeline', icon: LayoutGrid, shortcut: '01' },
    { id: 'securities', label: 'Securities', icon: BarChart3, shortcut: '02' },
    { id: 'diligence', label: 'Diligence', icon: ShieldAlert, shortcut: '03' },
    { id: 'memo', label: 'IC memo', icon: FileText, shortcut: '04' },
  ];
  return <aside className="flex min-h-[100dvh] w-full shrink-0 flex-col bg-[hsl(var(--sidebar))] px-4 py-5 text-[hsl(var(--sidebar-foreground))] md:w-[236px]">
    <div className="flex items-center gap-3 px-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-[2px] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"><Zap size={16} strokeWidth={3} /></div>
      <div><div className="display-font text-[15px] font-bold tracking-tight">LendFlow</div><div className="mono mt-0.5 text-[8px] uppercase tracking-[.22em] text-slate-400">Underwriting OS</div></div>
    </div>
    <div className="mt-12 px-2 text-[9px] font-bold uppercase tracking-[.22em] text-slate-500">Workspace</div>
    <nav className="mt-3 space-y-1" aria-label="Workspace views">
      {items.map(({ id, label, icon: Icon, shortcut }) => <button key={id} data-testid={`nav-${id}`} onClick={() => setView(id)} className={`group flex w-full items-center justify-between rounded-[3px] px-2.5 py-3 text-left text-[12px] transition-colors ${view === id ? 'bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-foreground))]' : 'text-slate-400 hover:bg-[hsl(var(--sidebar-accent))] hover:text-slate-100'}`}>
        <span className="flex items-center gap-3"><Icon size={15} className={view === id ? 'text-[hsl(var(--accent))]' : ''} /><span>{label}</span></span><span className={`mono text-[9px] ${view === id ? 'text-[hsl(var(--accent))]' : 'text-slate-600'}`}>{shortcut}</span>
      </button>)}
    </nav>
    <div className="mt-auto rounded-[3px] border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-accent))] p-3">
      <div className="flex items-center justify-between"><span className="mono text-[9px] uppercase tracking-[.15em] text-slate-400">Desk status</span><span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--accent))]" /></div>
      <div className="mt-3 flex items-end justify-between"><span className="display-font text-[24px] font-bold">14</span><span className="text-right text-[10px] leading-4 text-slate-400">active files<br />across desk</span></div>
    </div>
    <div className="mt-4 flex items-center gap-2 px-2 text-[10px] text-slate-500"><div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-600 text-[9px] font-bold text-slate-200">CM</div><span>Credit Markets</span><ChevronDown size={13} className="ml-auto" /></div>
  </aside>;
}

function TopBar({ view, setView }: { view: View; setView: (view: View) => void }) {
  const titles: Record<View, [string, string]> = { pipeline: ['Deal pipeline', 'Move from first look to a decision'], securities: ['Securities', 'Price the structure before it prices you'], diligence: ['Diligence', 'Keep the open questions visible'], memo: ['IC memo', 'Make the evidence easy to find'] };
  return <header className="border-b border-[hsl(var(--border))] bg-[hsl(var(--card)/.82)] px-5 py-4 backdrop-blur md:px-8">
    <div className="flex items-center justify-between gap-4">
      <div><div className="mono mb-1 text-[9px] uppercase tracking-[.2em] text-[hsl(var(--muted-foreground))]">Private credit / 06 Feb 2025</div><h1 data-testid="text-page-title" className="display-font text-[22px] font-bold tracking-[-.03em]">{titles[view][0]}</h1><p className="mt-0.5 text-[11px] text-[hsl(var(--muted-foreground))]">{titles[view][1]}</p></div>
      <div className="flex items-center gap-2"><div className="hidden items-center gap-2 rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 md:flex"><Search size={13} className="text-[hsl(var(--muted-foreground))]" /><span className="text-[11px] text-[hsl(var(--muted-foreground))]">Search workspace</span><kbd className="mono ml-4 rounded border border-[hsl(var(--border))] px-1.5 py-0.5 text-[9px]">⌘ K</kbd></div><Button testId="button-help" variant="quiet" className="h-8 w-8 !p-0"><CircleHelp size={16} /></Button><div className="flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--primary))] text-[10px] font-bold text-[hsl(var(--primary-foreground))]">AL</div></div>
    </div>
    <div className="mt-5 flex gap-5 overflow-x-auto border-b border-[hsl(var(--border))]">
      {(['pipeline', 'securities', 'diligence', 'memo'] as View[]).map((item) => <button key={item} data-testid={`tab-${item}`} onClick={() => setView(item)} className={`relative whitespace-nowrap pb-2.5 text-[11px] font-bold capitalize transition-colors ${view === item ? 'text-[hsl(var(--foreground))]' : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'}`}>{item === 'pipeline' ? 'Pipeline' : item === 'memo' ? 'IC memo' : item}<span className={`absolute inset-x-0 -bottom-px h-0.5 ${view === item ? 'bg-[hsl(var(--accent))]' : 'bg-transparent'}`} /></button>)}
    </div>
  </header>;
}

function Metric({ label, value, note, up }: { label: string; value: string; note: string; up?: boolean }) {
  return <div className="border-l border-[hsl(var(--border))] pl-4"><div className="mono text-[9px] uppercase tracking-[.16em] text-[hsl(var(--muted-foreground))]">{label}</div><div data-testid={`metric-${label.toLowerCase().replaceAll(' ', '-')}`} className="display-font mt-1 text-[21px] font-bold">{value}</div><div className={`mt-1 flex items-center gap-1 text-[10px] ${up ? 'text-emerald-700' : 'text-[hsl(var(--muted-foreground))]'}`}>{up && <ArrowUpRight size={12} />}{note}</div></div>;
}

function DecisionSnapshot({ deal }: { deal: Deal | undefined }) {
  if (!deal) return null;
  if (deal.id !== 1) return <section data-testid="decision-snapshot" className="mb-6 rounded-[3px] border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 text-[11px] text-[hsl(var(--muted-foreground))]">IC decision snapshot is prepared for Atlas Logistics, the focused demo file.</section>;
  return <section data-testid="decision-snapshot" className="mb-6 rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 shadow-[var(--shadow-sm)]"><div className="flex flex-wrap items-start justify-between gap-4"><div><div className="mono text-[9px] uppercase tracking-[.16em] text-[hsl(var(--muted-foreground))]">IC decision snapshot / selected deal</div><h3 className="display-font mt-1 text-[18px] font-bold">{deal.name}</h3></div><span className="rounded-full bg-lime-100 px-2 py-1 text-[10px] font-bold text-lime-900">Approve with conditions</span></div><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">{[['Hold size', '$75mm'], ['Leverage', '4.2x'], ['LTV', '42%'], ['Spread', '550 bps'], ['Yield', '9.8%'], ['Maturity', '5.0 yrs'], ['IC date', '18 Feb'], ['Owner', 'A. Laurent']].map(([label, value]) => <div key={label} className="border-l border-[hsl(var(--border))] pl-3"><div className="mono text-[9px] uppercase tracking-[.1em] text-[hsl(var(--muted-foreground))]">{label}</div><div className="mt-1 text-[12px] font-bold">{value}</div></div>)}</div><div className="mt-4 grid gap-3 border-t border-[hsl(var(--border))] pt-3 text-[10px] md:grid-cols-2"><div><span className="font-bold">Top risks:</span> customer concentration, EBITDA add-backs, change-of-control consents.</div><div><span className="font-bold">Downside headroom:</span> 0.7x leverage cushion / 1.1x interest coverage cushion.</div></div></section>;
}

function ScenarioCard({ selectedDeal }: { selectedDeal: Deal | null }) {
  if (selectedDeal?.id !== 1) return null;
  const [scenario, setScenario] = useState<'Base' | 'Downside'>('Base');
  const downside = scenario === 'Downside';
  return <section data-testid="scenario-card" className="mb-4 rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="mono text-[9px] uppercase tracking-[.16em] text-[hsl(var(--muted-foreground))]">Credit sensitivity</div><h3 className="mt-1 text-[12px] font-bold">Base case vs downside case</h3></div><div className="flex rounded-[3px] border border-[hsl(var(--border))] p-0.5">{(['Base', 'Downside'] as const).map((item) => <button key={item} data-testid={`scenario-${item.toLowerCase()}`} onClick={() => setScenario(item)} className={`rounded-[2px] px-3 py-1.5 text-[10px] font-bold ${scenario === item ? 'bg-[hsl(var(--primary))] text-white' : 'text-[hsl(var(--muted-foreground))]'}`}>{item}</button>)}</div></div><div className="mt-4 grid grid-cols-3 gap-3">{[['Leverage', downside ? '5.1x' : '4.2x'], ['Interest coverage', downside ? '2.4x' : '3.7x'], ['Covenant headroom', downside ? '0.2x' : '0.9x']].map(([label, value]) => <div key={label} className={`border-l-2 pl-3 ${downside ? 'border-amber-500' : 'border-emerald-500'}`}><div className="mono text-[9px] uppercase tracking-[.1em] text-[hsl(var(--muted-foreground))]">{label}</div><div className="mt-1 text-[15px] font-bold">{value}</div></div>)}</div><p className="mt-3 text-[10px] text-[hsl(var(--muted-foreground))]">{downside ? 'Downside assumes 12% EBITDA compression and higher benchmark carry.' : 'Base case reflects current lender-adjusted EBITDA and contracted pricing.'}</p></section>;
}

function EvidenceTrace({ selectedDeal }: { selectedDeal: Deal | null }) {
  if (selectedDeal?.id !== 1) return null;
  const evidence = [
    ['Revenue Concentration', 'Atlas 2024 QoE', 'p. 18 / §3.2', 'M. Chen', 'Open', 'First-lien / §4.02(c)'],
    ['Adjusted EBITDA', 'Atlas 2024 QoE', 'p. 28 / §5.1', 'A. Laurent', 'In review', 'First-lien / §1.01'],
    ['Change of Control', 'Credit Agreement draft', 'p. 42 / §5.04', 'Legal', 'Cleared', 'First-lien / §5.04'],
  ];
  return <section data-testid="evidence-trace" className="mb-4 rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4"><div className="flex items-center justify-between gap-3"><div><div className="mono text-[9px] uppercase tracking-[.16em] text-[hsl(var(--muted-foreground))]">Evidence trace / Atlas Logistics</div><h3 className="mt-1 text-[12px] font-bold">Every risk has a source and an owner</h3></div><span className="mono text-[9px] text-[hsl(var(--muted-foreground))]">synthetic demo data</span></div><div className="mt-3 space-y-2">{evidence.map(([risk, source, page, owner, status, security]) => <div key={risk} className="grid gap-2 border-t border-[hsl(var(--border))] pt-2 text-[10px] md:grid-cols-[1fr_1.2fr_.8fr_.7fr_.7fr_1.2fr]"><span className="font-bold">{risk}</span><span>{source}</span><span className="mono text-[9px] text-[hsl(var(--muted-foreground))]">{page}</span><span>{owner}</span><span className={status === 'Open' ? 'font-bold text-amber-700' : 'text-emerald-700'}>{status}</span><span className="text-[hsl(var(--muted-foreground))]">{security}</span></div>)}</div></section>;
}

function PipelineView({ setView, onSelectDeal }: { setView: (view: View) => void; onSelectDeal: (deal: Deal) => void }) {
  const queryClient = useQueryClient();
  const dealsQuery = useGetDeals();
  const updateStage = useUpdateDealStage();
  const [selected, setSelected] = useState<Deal | null>(null);
  const [dragged, setDragged] = useState<Deal | null>(null);
  const deals = dealsQuery.data ?? [];
  const grouped = useMemo(() => stages.map((stage) => ({ stage, deals: deals.filter((deal) => normalizeStage(deal.stage) === stage) })), [deals]);
  const total = deals.reduce((sum, deal) => sum + deal.amount, 0);
  const moveDeal = (deal: Deal, stage: Stage) => {
    if (normalizeStage(deal.stage) === stage) return;
    updateStage.mutate({ id: deal.id, data: { stage } }, { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetDealsQueryKey() }); setSelected({ ...deal, stage }); } });
  };
  return <div className="fade-up">
    <DecisionSnapshot deal={selected ?? deals.find((deal) => deal.name.startsWith('Atlas Logistics')) ?? deals[0]} />
    <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
      <div><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] text-[hsl(var(--muted-foreground))]"><span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--accent))]" /> Morning review / 09:32 ET</div><h2 className="display-font mt-2 text-[30px] font-bold tracking-[-.05em]">The book, at a glance.</h2><p className="mt-1 max-w-xl text-[12px] text-[hsl(var(--muted-foreground))]">Advance a deal when the evidence and decision gate are ready.</p></div>
      <div className="grid grid-cols-3 gap-6"><Metric label="Live deals" value={String(deals.length || 0).padStart(2, '0')} note="on the desk" /><Metric label="Gross ask" value={formatMoney(total)} note="across pipeline" up /><Metric label="Avg. spread" value="638 bps" note="+24 bps / last week" up /></div>
    </div>
    {dealsQuery.isLoading ? <PipelineSkeleton /> : dealsQuery.isError ? <ErrorState onRetry={() => dealsQuery.refetch()} label="We couldn't load the deal book." /> : deals.length === 0 ? <EmptyState icon={<LayoutGrid size={20} />} title="No deals on the desk" description="The pipeline is clear. New opportunities will appear here when they arrive." /> : <div className="flex gap-3 overflow-x-auto pb-5">
      {grouped.map(({ stage, deals: stageDeals }, columnIndex) => <section key={stage} className="min-w-[250px] flex-1" onDragOver={(event) => event.preventDefault()} onDrop={() => dragged && moveDeal(dragged, stage)}>
        <div className="mb-2 flex items-center justify-between px-1"><div className="flex items-center gap-2"><span className="mono text-[10px] text-[hsl(var(--muted-foreground))]">0{columnIndex + 1}</span><h3 className="text-[11px] font-bold">{stage}</h3><span className={`rounded-full px-1.5 py-0.5 mono text-[9px] ${stageTone[stage]}`}>{stageDeals.length}</span></div><button data-testid={`button-add-${stage.toLowerCase().replace(' ', '-')}`} onClick={() => setView('memo')} className="text-[hsl(var(--muted-foreground))] transition-colors hover:text-[hsl(var(--foreground))]"><Plus size={14} /></button></div>
        <div className={`min-h-[310px] rounded-[3px] border border-dashed p-2 transition-colors ${dragged ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent)/.06)]' : 'border-[hsl(var(--border))] bg-[hsl(var(--secondary)/.42)]'}`}>
          {stageDeals.length === 0 ? <div className="flex h-[290px] flex-col items-center justify-center text-center"><div className="mb-2 h-1 w-8 bg-[hsl(var(--border))]" /><span className="mono text-[9px] uppercase tracking-[.13em] text-[hsl(var(--muted-foreground))]">Drop here</span></div> : stageDeals.map((deal, index) => <DealCard key={deal.id} deal={deal} index={index} selected={selected?.id === deal.id} onSelect={() => { setSelected(deal); onSelectDeal(deal); }} onDragStart={() => setDragged(deal)} onDragEnd={() => setDragged(null)} />)}
        </div>
      </section>)}
    </div>}
    {selected && <DealDrawer deal={selected} onClose={() => setSelected(null)} onMove={(stage) => moveDeal(selected, stage)} moving={updateStage.isPending} setView={setView} />}
  </div>;
}

function DealCard({ deal, index, selected, onSelect, onDragStart, onDragEnd }: { deal: Deal; index: number; selected: boolean; onSelect: () => void; onDragStart: () => void; onDragEnd: () => void }) {
  return <article draggable data-testid={`card-deal-${deal.id}`} onClick={onSelect} onDragStart={onDragStart} onDragEnd={onDragEnd} className={`group mb-2 cursor-grab rounded-[3px] border bg-[hsl(var(--card))] p-3 shadow-[var(--shadow-sm)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] active:cursor-grabbing ${selected ? 'border-[hsl(var(--accent))] ring-1 ring-[hsl(var(--accent)/.3)]' : 'border-[hsl(var(--card-border))]'}`} style={{ animationDelay: `${index * 55}ms` }}>
    <div className="flex items-start justify-between gap-2"><span className="mono text-[9px] text-[hsl(var(--muted-foreground))]">LF-{String(deal.id).padStart(4, '0')}</span><GripVertical size={14} className="text-[hsl(var(--border))] transition-colors group-hover:text-[hsl(var(--muted-foreground))]" /></div>
    <h4 data-testid={`text-deal-name-${deal.id}`} className="mt-3 text-[13px] font-bold leading-tight">{deal.name}</h4><p className="mt-1 truncate text-[10px] text-[hsl(var(--muted-foreground))]">{deal.sponsor} / {deal.borrower}</p>
    <div className="mt-4 flex items-end justify-between border-t border-[hsl(var(--border))] pt-2.5"><div><div className="mono text-[9px] text-[hsl(var(--muted-foreground))]">ASK</div><div className="mt-0.5 text-[12px] font-bold">{formatMoney(deal.amount)}</div></div><span className="rounded-[2px] bg-[hsl(var(--secondary))] px-1.5 py-1 text-[9px] font-semibold text-[hsl(var(--muted-foreground))]">{deal.instrument}</span></div>
  </article>;
}

function DealDrawer({ deal, onClose, onMove, moving, setView }: { deal: Deal; onClose: () => void; onMove: (stage: Stage) => void; moving: boolean; setView: (view: View) => void }) {
  return <div className="fixed inset-0 z-40 flex justify-end bg-[hsl(224_44%_18%/.18)]" onClick={onClose}><aside data-testid="panel-deal-detail" onClick={(event) => event.stopPropagation()} className="scroll-thin h-full w-full max-w-[390px] overflow-y-auto border-l border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 shadow-2xl fade-up">
    <div className="flex items-center justify-between"><span className="mono text-[9px] uppercase tracking-[.18em] text-[hsl(var(--muted-foreground))]">Deal dossier / LF-{String(deal.id).padStart(4, '0')}</span><button data-testid="button-close-deal" onClick={onClose} className="rounded p-1 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--secondary))]"><X size={16} /></button></div>
    <h2 className="display-font mt-8 text-[27px] font-bold leading-tight tracking-[-.04em]">{deal.name}</h2><div className="mt-2 flex items-center gap-2"><span className={`rounded-full px-2 py-1 text-[9px] font-bold ${stageTone[normalizeStage(deal.stage)]}`}>{normalizeStage(deal.stage)}</span><span className="mono text-[10px] text-[hsl(var(--muted-foreground))]">{deal.instrument}</span></div>
    <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--border))]">{[['Ask', formatMoney(deal.amount)], ['Sponsor', deal.sponsor], ['Borrower', deal.borrower], ['Intermediary', deal.intermediary], ['Lender', deal.lender], ['Source', '01 / 06 Feb']].map(([label, value]) => <div key={label} className="bg-[hsl(var(--card))] p-3"><div className="mono text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">{label}</div><div className="mt-1 truncate text-[11px] font-semibold">{value}</div></div>)}</div>
    <div className="mt-8"><div className="mono mb-3 text-[9px] uppercase tracking-[.18em] text-[hsl(var(--muted-foreground))]">Move file</div><div className="grid grid-cols-2 gap-2">{stages.map((stage) => <button key={stage} data-testid={`button-move-${stage.toLowerCase().replace(' ', '-')}`} disabled={moving || normalizeStage(deal.stage) === stage} onClick={() => onMove(stage)} className={`rounded-[3px] border p-2.5 text-left text-[10px] font-bold transition-colors ${normalizeStage(deal.stage) === stage ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent)/.15)]' : 'border-[hsl(var(--border))] hover:border-[hsl(var(--primary))]'}`}>{stage}<span className="mt-1 block text-[9px] font-normal text-[hsl(var(--muted-foreground))]">{normalizeStage(deal.stage) === stage ? 'Current stage' : 'Move here'}</span></button>)}</div></div>
    <div className="mt-8 border-t border-[hsl(var(--border))] pt-5"><Button testId="button-open-securities" variant="outline" className="w-full justify-between" onClick={() => { onClose(); setView('securities'); }}>Open securities model <ChevronRight size={14} /></Button></div>
  </aside></div>;
}

function SecuritiesView({ selectedDeal }: { selectedDeal: Deal | null }) {
  const calculator = useCalculateAmortization();
  const [form, setForm] = useState({ facilityType: 'Senior Secured First-Lien Term Loan', principal: String(selectedDeal?.amount ?? 150), benchmark: 'SOFR', spreadBps: '550', floor: '1.00', amortizationType: 'Bullet (payment at maturity)', maturityYears: '5' });
  useEffect(() => { if (selectedDeal) setForm((current) => ({ ...current, principal: String(selectedDeal.amount), facilityType: selectedDeal.instrument })); }, [selectedDeal]);
  const result = calculator.data;
  const submit = (event: React.FormEvent) => { event.preventDefault(); calculator.mutate({ data: { principal: Number(form.principal), benchmark: form.benchmark, spreadBps: Number(form.spreadBps), floor: Number(form.floor), amortizationType: form.amortizationType, maturityYears: Number(form.maturityYears) } }); };
  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  return <div className="fade-up"><div className="mb-7 flex items-end justify-between"><div><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] text-[hsl(var(--muted-foreground))]"><BarChart3 size={13} className="text-[hsl(var(--accent-foreground))]" /> Structure lab</div><h2 className="display-font mt-2 text-[30px] font-bold tracking-[-.05em]">Securities, under the microscope.</h2><p className="mt-1 text-[12px] text-[hsl(var(--muted-foreground))]">Stress the terms. See the cash. Take the cleanest version to committee.</p></div><div className="hidden items-center gap-2 text-[10px] text-[hsl(var(--muted-foreground))] md:flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {selectedDeal?.name ?? 'Atlas Logistics — Unitranche'} / synthetic demo data</div></div>
    <div className="grid gap-4 xl:grid-cols-[310px_1fr]"><form onSubmit={submit} className="rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 shadow-[var(--shadow-sm)]"><div className="flex items-center justify-between border-b border-[hsl(var(--border))] pb-4"><div><h3 className="text-[12px] font-bold">Term sheet inputs</h3><p className="mt-1 text-[10px] text-[hsl(var(--muted-foreground))]">Base case / floating rate</p></div><SlidersHorizontal size={15} className="text-[hsl(var(--muted-foreground))]" /></div><div className="mt-5 space-y-4"><Field label="Principal" value={form.principal} onChange={(value) => update('principal', value)} prefix="$" testId="input-principal" /><div className="grid grid-cols-2 gap-3"><Field label="Benchmark" value={form.benchmark} onChange={(value) => update('benchmark', value)} testId="input-benchmark" /><Field label="Spread" value={form.spreadBps} onChange={(value) => update('spreadBps', value)} suffix="bps" testId="input-spread" /></div><div className="grid grid-cols-2 gap-3"><Field label="Floor" value={form.floor} onChange={(value) => update('floor', value)} suffix="%" testId="input-floor" /><Field label="Maturity" value={form.maturityYears} onChange={(value) => update('maturityYears', value)} suffix="yrs" testId="input-maturity" /></div><label className="block"><span className="mono mb-1.5 block text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Amortization</span><select data-testid="select-amortization" value={form.amortizationType} onChange={(event) => update('amortizationType', event.target.value)} className="h-9 w-full rounded-[3px] border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-2.5 text-[11px] outline-none focus:border-[hsl(var(--accent))]"><option>Interest-only</option><option>30-year amortizing</option><option>25-year amortizing</option></select></label></div><Button testId="button-calculate" type="submit" disabled={calculator.isPending} className="mt-7 w-full">{calculator.isPending ? <LoaderCircle size={14} className="animate-spin" /> : <Zap size={14} />} Run model <span className="ml-auto mono text-[9px] opacity-60">↵</span></Button>{calculator.isError && <p className="mt-3 flex items-center gap-1.5 text-[10px] text-red-700"><AlertCircle size={13} /> Calculation failed. Check inputs and retry.</p>}</form><SchedulePanel result={result} /></div>
  </div>;
}

function Field({ label, value, onChange, prefix, suffix, testId }: { label: string; value: string; onChange: (value: string) => void; prefix?: string; suffix?: string; testId: string }) {
  return <label className="block"><span className="mono mb-1.5 block text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">{label}</span><div className="relative"><input data-testid={testId} value={value} onChange={(event) => onChange(event.target.value)} className={`h-9 w-full rounded-[3px] border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-2.5 text-[11px] outline-none transition-colors focus:border-[hsl(var(--accent))] ${prefix ? 'pl-6' : ''} ${suffix ? 'pr-8' : ''}`} />{prefix && <span className="absolute left-2 top-2 text-[11px] text-[hsl(var(--muted-foreground))]">{prefix}</span>}{suffix && <span className="absolute right-2 top-2 mono text-[9px] text-[hsl(var(--muted-foreground))]">{suffix}</span>}</div></label>;
}

function SchedulePanel({ result }: { result?: AmortizationResult }) {
  if (!result) return <div className="flex min-h-[470px] flex-col items-center justify-center rounded-[3px] border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--secondary)/.28)] px-8 text-center"><div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))]"><Table2 size={19} className="text-[hsl(var(--muted-foreground))]" /></div><h3 className="text-[13px] font-bold">Your schedule is waiting.</h3><p className="mt-1 max-w-xs text-[11px] leading-5 text-[hsl(var(--muted-foreground))]">Run the base case to map interest expense, principal paydown, and maturity exposure.</p></div>;
  const maxInterest = Math.max(...result.schedule.map((row) => row.interest), 1);
  return <div className="min-w-0 rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-[var(--shadow-sm)]"><div className="grid grid-cols-2 gap-px border-b border-[hsl(var(--border))] bg-[hsl(var(--border))] md:grid-cols-4"><div className="bg-[hsl(var(--card))] p-4"><div className="mono text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Effective rate</div><div data-testid="value-effective-rate" className="display-font mt-1 text-[20px] font-bold">{result.effectiveRate.toFixed(2)}%</div></div><div className="bg-[hsl(var(--card))] p-4"><div className="mono text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Total interest</div><div data-testid="value-total-interest" className="display-font mt-1 text-[20px] font-bold">{formatMoney(result.totalInterest)}</div></div><div className="bg-[hsl(var(--card))] p-4"><div className="mono text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Periods</div><div className="display-font mt-1 text-[20px] font-bold">{result.schedule.length}</div></div><div className="bg-[hsl(var(--card))] p-4"><div className="mono text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Paydown</div><div className="display-font mt-1 text-[20px] font-bold">{result.schedule.length ? `${Math.round((1 - result.schedule.at(-1)!.endingBalance / result.schedule[0].beginningBalance) * 100)}%` : '0%'}</div></div></div><div className="p-5"><div className="mb-4 flex items-center justify-between"><div><h3 className="text-[12px] font-bold">Debt service profile</h3><p className="mt-1 text-[10px] text-[hsl(var(--muted-foreground))]">Interest expense by period</p></div><span className="mono text-[9px] text-[hsl(var(--muted-foreground))]">USD / period</span></div><div className="flex h-[120px] items-end gap-1 border-b border-[hsl(var(--border))] pb-0">{result.schedule.map((row) => <div key={row.period} title={`Period ${row.period}: ${formatMoney(row.interest)}`} className="group relative flex-1 bg-[hsl(var(--accent))] opacity-80 transition-opacity hover:opacity-100" style={{ height: `${Math.max(5, row.interest / maxInterest * 100)}%` }}><span className="absolute -top-5 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-[hsl(var(--primary))] px-1.5 py-1 mono text-[8px] text-white group-hover:block">{formatMoney(row.interest)}</span></div>)}</div><div className="scroll-thin mt-5 max-h-[215px] overflow-auto"><table className="w-full text-left text-[10px]"><thead className="sticky top-0 bg-[hsl(var(--card))]"><tr className="border-b border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]"><th className="py-2 font-medium">Period</th><th className="py-2 font-medium">Beginning</th><th className="py-2 font-medium">Interest</th><th className="py-2 font-medium">Principal</th><th className="py-2 text-right font-medium">Ending</th></tr></thead><tbody>{result.schedule.map((row) => <tr key={row.period} data-testid={`row-schedule-${row.period}`} className="border-b border-[hsl(var(--border)/.65)] last:border-0"><td className="py-2 mono">P{String(row.period).padStart(2, '0')}</td><td className="py-2 text-[hsl(var(--muted-foreground))]">{formatMoney(row.beginningBalance)}</td><td className="py-2">{formatMoney(row.interest)}</td><td className="py-2">{formatMoney(row.principalPayment)}</td><td className="py-2 text-right font-semibold">{formatMoney(row.endingBalance)}</td></tr>)}</tbody></table></div></div></div>;
}

function DiligenceView({ selectedDeal }: { selectedDeal: Deal | null }) {
  const queryClient = useQueryClient();
  const risksQuery = useGetRisks();
  const createRisk = useCreateRisk();
  const [editing, setEditing] = useState<Record<number, Partial<Risk>>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState('All');
  const [form, setForm] = useState({ dealId: selectedDeal?.id ?? 1, category: 'Financial', description: '', severity: 'Medium', mitigant: '', reference: '' });
  const risks = (risksQuery.data ?? []).filter((risk) => risk.dealId === selectedDeal?.id);
  useEffect(() => setForm((current) => ({ ...current, dealId: selectedDeal?.id ?? 1 })), [selectedDeal?.id]);
  const categories = ['All', ...Array.from(new Set(risks.map((risk) => risk.category)))];
  const visibleRisks = risks.filter((risk) => filter === 'All' || risk.category === filter);
  const patch = (id: number, key: keyof Risk, value: string) => setEditing((current) => ({ ...current, [id]: { ...current[id], [key]: value } }));
  const submit = (event: React.FormEvent) => { event.preventDefault(); createRisk.mutate({ data: form }, { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetRisksQueryKey() }); setForm({ dealId: selectedDeal?.id ?? 1, category: 'Financial', description: '', severity: 'Medium', mitigant: '', reference: '' }); setShowAdd(false); } }); };
  return <div className="fade-up"><div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] text-[hsl(var(--muted-foreground))]"><ShieldAlert size={13} className="text-amber-700" /> Evidence register</div><h2 className="display-font mt-2 text-[30px] font-bold tracking-[-.05em]">The uncomfortable questions.</h2><p className="mt-1 text-[12px] text-[hsl(var(--muted-foreground))]">Risks are not blockers. Unnamed risks are.</p></div><div className="flex items-center gap-3"><span className="mono text-[9px] text-[hsl(var(--muted-foreground))]">{selectedDeal?.name ?? 'Atlas Logistics — Unitranche'} / synthetic demo data</span><Button testId="button-add-risk" onClick={() => setShowAdd(true)}><Plus size={14} /> Add risk</Button></div></div>
    {risksQuery.isLoading ? <RegistrySkeleton /> : risksQuery.isError ? <ErrorState onRetry={() => risksQuery.refetch()} label="The evidence register is unavailable." /> : <><div className="mb-4 flex items-center justify-between gap-3 overflow-x-auto border-b border-[hsl(var(--border))]">{categories.map((category) => <button key={category} data-testid={`filter-risk-${category.toLowerCase()}`} onClick={() => setFilter(category)} className={`whitespace-nowrap border-b-2 px-1 pb-2.5 text-[10px] font-bold ${filter === category ? 'border-[hsl(var(--accent))] text-[hsl(var(--foreground))]' : 'border-transparent text-[hsl(var(--muted-foreground))]'}`}>{category}<span className="mono ml-1.5 text-[9px] opacity-60">{category === 'All' ? risks.length : risks.filter((risk) => risk.category === category).length}</span></button>)}</div><div className="overflow-hidden rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-[var(--shadow-sm)]"><div className="hidden grid-cols-[120px_1.3fr_1fr_84px_90px] gap-4 border-b border-[hsl(var(--border))] bg-[hsl(var(--secondary)/.5)] px-4 py-3 mono text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))] md:grid"><span>Category</span><span>Risk / question</span><span>Mitigant</span><span>Severity</span><span>Reference</span></div>{visibleRisks.length === 0 ? <div className="p-10 text-center text-[11px] text-[hsl(var(--muted-foreground))]">No risks in this category yet.</div> : visibleRisks.map((risk) => <RiskRow key={risk.id} risk={{ ...risk, ...editing[risk.id] }} onChange={(key, value) => patch(risk.id, key, value)} />)}</div></>}
    {showAdd && <AddRiskPanel form={form} setForm={setForm} onClose={() => setShowAdd(false)} onSubmit={submit} pending={createRisk.isPending} />}
  </div>;
}

function RiskRow({ risk, onChange }: { risk: Risk; onChange: (key: keyof Risk, value: string) => void }) {
  const severity = risk.severity.toLowerCase();
  return <div data-testid={`row-risk-${risk.id}`} className="grid gap-3 border-b border-[hsl(var(--border))] px-4 py-4 last:border-0 md:grid-cols-[120px_1.3fr_1fr_84px_90px] md:items-start md:gap-4"><div><span className="rounded-[2px] bg-[hsl(var(--secondary))] px-1.5 py-1 text-[9px] font-bold">{risk.category}</span></div><div><textarea data-testid={`input-risk-description-${risk.id}`} value={risk.description} onChange={(event) => onChange('description', event.target.value)} rows={2} className="w-full resize-none bg-transparent text-[11px] font-semibold leading-5 outline-none focus:bg-[hsl(var(--secondary)/.5)]" /><div className="mono mt-1 text-[9px] text-[hsl(var(--muted-foreground))]">Risk {String(risk.id).padStart(2, '0')}</div></div><textarea data-testid={`input-risk-mitigant-${risk.id}`} value={risk.mitigant} onChange={(event) => onChange('mitigant', event.target.value)} rows={2} className="w-full resize-none bg-transparent text-[10px] leading-5 text-[hsl(var(--muted-foreground))] outline-none focus:bg-[hsl(var(--secondary)/.5)]" /><div><select data-testid={`select-risk-severity-${risk.id}`} value={risk.severity} onChange={(event) => onChange('severity', event.target.value)} className={`rounded-full border-0 px-2 py-1 text-[9px] font-bold outline-none ${severity === 'high' ? 'bg-red-100 text-red-700' : severity === 'medium' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}><option>High</option><option>Medium</option><option>Low</option></select></div><input data-testid={`input-risk-reference-${risk.id}`} value={risk.reference} onChange={(event) => onChange('reference', event.target.value)} className="w-full bg-transparent mono text-[9px] text-[hsl(var(--muted-foreground))] outline-none focus:bg-[hsl(var(--secondary)/.5)]" /></div>;
}

function AddRiskPanel({ form, setForm, onClose, onSubmit, pending }: { form: { dealId: number; category: string; description: string; severity: string; mitigant: string; reference: string }; setForm: React.Dispatch<React.SetStateAction<{ dealId: number; category: string; description: string; severity: string; mitigant: string; reference: string }>>; onClose: () => void; onSubmit: (event: React.FormEvent) => void; pending: boolean }) {
  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  return <div className="fixed inset-0 z-40 flex justify-end bg-[hsl(224_44%_18%/.18)]" onClick={onClose}><form data-testid="form-add-risk" onSubmit={onSubmit} onClick={(event) => event.stopPropagation()} className="scroll-thin h-full w-full max-w-[390px] overflow-y-auto border-l border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 shadow-2xl fade-up"><div className="flex items-center justify-between"><div><div className="mono text-[9px] uppercase tracking-[.18em] text-[hsl(var(--muted-foreground))]">New register item</div><h2 className="display-font mt-2 text-[23px] font-bold">Name the risk.</h2></div><button data-testid="button-close-risk" type="button" onClick={onClose} className="text-[hsl(var(--muted-foreground))]"><X size={16} /></button></div><div className="mt-8 space-y-4"><label className="block"><span className="mono mb-1.5 block text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Category</span><select data-testid="select-new-risk-category" value={form.category} onChange={(event) => update('category', event.target.value)} className="h-9 w-full rounded-[3px] border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-2 text-[11px]"><option>Financial</option><option>Legal</option><option>Market</option><option>Operational</option><option>Management</option></select></label><label className="block"><span className="mono mb-1.5 block text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Risk / question</span><textarea required data-testid="input-new-risk-description" value={form.description} onChange={(event) => update('description', event.target.value)} rows={4} placeholder="What could change the underwriting?" className="w-full rounded-[3px] border border-[hsl(var(--input))] bg-[hsl(var(--background))] p-2.5 text-[11px] outline-none focus:border-[hsl(var(--accent))]" /></label><label className="block"><span className="mono mb-1.5 block text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Mitigant</span><textarea required data-testid="input-new-risk-mitigant" value={form.mitigant} onChange={(event) => update('mitigant', event.target.value)} rows={4} placeholder="What makes this manageable?" className="w-full rounded-[3px] border border-[hsl(var(--input))] bg-[hsl(var(--background))] p-2.5 text-[11px] outline-none focus:border-[hsl(var(--accent))]" /></label><div className="grid grid-cols-2 gap-3"><label className="block"><span className="mono mb-1.5 block text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Severity</span><select data-testid="select-new-risk-severity" value={form.severity} onChange={(event) => update('severity', event.target.value)} className="h-9 w-full rounded-[3px] border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-2 text-[11px]"><option>High</option><option>Medium</option><option>Low</option></select></label><label className="block"><span className="mono mb-1.5 block text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Reference</span><input data-testid="input-new-risk-reference" value={form.reference} onChange={(event) => update('reference', event.target.value)} placeholder="e.g. Q3 / p. 14" className="h-9 w-full rounded-[3px] border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-2 text-[11px]" /></label></div></div><Button testId="button-submit-risk" type="submit" disabled={pending} className="mt-8 w-full">{pending ? <LoaderCircle size={14} className="animate-spin" /> : <Check size={14} />} Add to register</Button></form></div>;
}

function MemoView({ selectedDeal }: { selectedDeal: Deal | null }) {
  const risksQuery = useGetRisks();
  const generate = useGenerateMemo();
  const [dealName, setDealName] = useState(selectedDeal?.name ?? 'Atlas Logistics — Unitranche');
  const [terms, setTerms] = useState('Senior secured first-lien term loan of $150mm, SOFR + 550 bps with a 1.00% floor. Five-year maturity with bullet repayment.');
  useEffect(() => { if (selectedDeal) { setDealName(selectedDeal.name); setTerms(`${selectedDeal.instrument} of $${selectedDeal.amount}mm for ${selectedDeal.borrower}, sponsored by ${selectedDeal.sponsor}.`); } }, [selectedDeal]);
  const [memo, setMemo] = useState('');
  const [streaming, setStreaming] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const risks = (risksQuery.data ?? []).filter((risk) => risk.dealId === selectedDeal?.id);
  const generateDocument = () => {
    if (timer.current) clearInterval(timer.current);
    setMemo('');
    generate.mutate({ data: { dealName, terms, risks } }, { onSuccess: (result) => { let index = 0; setStreaming(true); timer.current = setInterval(() => { index += 5; setMemo(result.memo.slice(0, index)); if (index >= result.memo.length) { if (timer.current) clearInterval(timer.current); setStreaming(false); } }, 18); } });
  };
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  return <div className="fade-up"><div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] text-[hsl(var(--muted-foreground))]"><FileText size={13} className="text-[hsl(var(--accent-foreground))]" /> Committee room</div><h2 className="display-font mt-2 text-[30px] font-bold tracking-[-.05em]">Turn diligence into a decision.</h2><p className="mt-1 text-[12px] text-[hsl(var(--muted-foreground))]">Evidence in the left rail. The narrative in the right.</p></div><div className="flex items-center gap-2"><span className="mono text-[9px] text-[hsl(var(--muted-foreground))]">{risks.length} linked risks</span><Button testId="button-generate-memo" onClick={generateDocument} disabled={generate.isPending || streaming}>{generate.isPending || streaming ? <LoaderCircle size={14} className="animate-spin" /> : <Sparkles size={14} />} {streaming ? 'Writing…' : 'Generate memo'}</Button></div></div>
    <div className="grid gap-4 xl:grid-cols-[.72fr_1.28fr]"><div className="space-y-4"><div className="rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 shadow-[var(--shadow-sm)]"><div className="mb-5 flex items-center gap-2"><div className="flex h-6 w-6 items-center justify-center rounded bg-[hsl(var(--secondary))] mono text-[9px] font-bold">01</div><div><h3 className="text-[12px] font-bold">Deal frame</h3><p className="text-[10px] text-[hsl(var(--muted-foreground))]">The facts the memo must carry</p></div></div><label className="block"><span className="mono mb-1.5 block text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Deal name</span><input data-testid="input-memo-deal-name" value={dealName} onChange={(event) => setDealName(event.target.value)} className="h-9 w-full rounded-[3px] border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-2.5 text-[11px] outline-none focus:border-[hsl(var(--accent))]" /></label><label className="mt-4 block"><span className="mono mb-1.5 block text-[9px] uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))]">Terms snapshot</span><textarea data-testid="input-memo-terms" value={terms} onChange={(event) => setTerms(event.target.value)} rows={6} className="w-full resize-none rounded-[3px] border border-[hsl(var(--input))] bg-[hsl(var(--background))] p-2.5 text-[11px] leading-5 outline-none focus:border-[hsl(var(--accent))]" /></label></div><div className="rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 shadow-[var(--shadow-sm)]"><div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2"><div className="flex h-6 w-6 items-center justify-center rounded bg-[hsl(var(--accent)/.32)] mono text-[9px] font-bold">02</div><div><h3 className="text-[12px] font-bold">Risks & mitigants</h3><p className="text-[10px] text-[hsl(var(--muted-foreground))]">Pulled from the evidence register</p></div></div><span data-testid="text-risk-count" className="mono text-[10px] text-[hsl(var(--muted-foreground))]">{risks.length} items</span></div><div className="space-y-2">{risks.length === 0 ? <div className="rounded border border-dashed border-[hsl(var(--border))] p-4 text-center text-[10px] text-[hsl(var(--muted-foreground))]">Add diligence risks to anchor the memo.</div> : risks.map((risk) => <div key={risk.id} data-testid={`memo-risk-${risk.id}`} className="border-l-2 border-[hsl(var(--accent))] py-1 pl-3"><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold">{risk.description}</span><span className="mono shrink-0 text-[9px] text-[hsl(var(--muted-foreground))]">{risk.severity}</span></div><p className="mt-1 text-[10px] leading-4 text-[hsl(var(--muted-foreground))]">{risk.mitigant}</p></div>)}</div></div></div><div className="min-h-[590px] rounded-[3px] border border-[hsl(var(--border))] bg-[#faf8f1] shadow-[var(--shadow-sm)]"><div className="flex items-center justify-between border-b border-[hsl(var(--border))] px-6 py-4"><div className="flex items-center gap-2"><BookOpen size={14} className="text-[hsl(var(--muted-foreground))]" /><span className="mono text-[9px] uppercase tracking-[.16em] text-[hsl(var(--muted-foreground))]">Working draft / v0.3</span></div><div className="flex items-center gap-3 text-[10px] text-[hsl(var(--muted-foreground))]"><span className="flex items-center gap-1.5"><span className={`h-1.5 w-1.5 rounded-full ${streaming ? 'animate-pulse bg-[hsl(var(--accent))]' : 'bg-emerald-500'}`} />{streaming ? 'Generating' : 'Autosaved'}</span><Button testId="button-share-memo" variant="quiet" className="!px-1.5"><Send size={13} /></Button></div></div><div data-testid="editor-memo" contentEditable suppressContentEditableWarning className="prose prose-sm max-w-none px-6 py-7 text-[12px] leading-7 outline-none md:px-10 md:py-9">{memo ? <><h1 className="display-font text-[25px] font-bold tracking-[-.035em]">{dealName}</h1><div className="mono mt-2 text-[9px] uppercase tracking-[.16em] text-[hsl(var(--muted-foreground))]">Investment committee memorandum</div><div className="my-6 h-px bg-[hsl(var(--border))]" /><div className="whitespace-pre-wrap">{memo}</div>{streaming && <span className="ml-1 inline-block h-4 w-1.5 animate-pulse bg-[hsl(var(--accent))] align-middle" />}</> : <div className="flex min-h-[470px] flex-col items-center justify-center text-center not-prose"><div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[hsl(var(--secondary))]"><Sparkles size={18} className="text-[hsl(var(--muted-foreground))]" /></div><h3 className="text-[13px] font-bold">A blank page, by design.</h3><p className="mt-1 max-w-xs text-[11px] leading-5 text-[hsl(var(--muted-foreground))]">Generate a first pass from the terms and linked risks. You keep the judgment; the draft keeps the thread.</p></div>}</div></div></div>
    {generate.isError && <div className="mt-3 flex items-center gap-2 text-[10px] text-red-700"><AlertCircle size={13} /> Memo generation failed. Try again.</div>}
  </div>;
}

function PipelineSkeleton() {
  return <div className="grid grid-cols-4 gap-3">{stages.map((stage) => <div key={stage}><div className="mb-2 h-4 w-24 animate-pulse rounded bg-[hsl(var(--secondary))]" /><div className="h-[310px] animate-pulse rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--secondary)/.5)]" /></div>)}</div>;
}
function RegistrySkeleton() { return <div className="space-y-2">{[1, 2, 3, 4].map((i) => <div key={i} className="h-20 animate-pulse rounded-[3px] bg-[hsl(var(--secondary))]" />)}</div>; }
function ErrorState({ onRetry, label }: { onRetry: () => void; label: string }) { return <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[3px] border border-red-200 bg-red-50 text-center"><AlertCircle size={20} className="text-red-600" /><p className="mt-3 text-[12px] font-bold text-red-800">{label}</p><Button testId="button-retry" variant="danger" onClick={onRetry} className="mt-4"><RefreshCw size={13} /> Retry</Button></div>; }
function EmptyState({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) { return <div className="flex min-h-[360px] flex-col items-center justify-center rounded-[3px] border border-dashed border-[hsl(var(--border))] text-center"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--secondary))]">{icon}</div><h3 className="mt-4 text-[13px] font-bold">{title}</h3><p className="mt-1 max-w-xs text-[11px] leading-5 text-[hsl(var(--muted-foreground))]">{description}</p></div>; }

function Workspace() {
  const [view, setView] = useState<View>('pipeline');
  const dealsQuery = useGetDeals();
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  useEffect(() => { if (!selectedDeal && dealsQuery.data?.length) setSelectedDeal(dealsQuery.data.find((deal) => deal.name.startsWith('Atlas Logistics')) ?? dealsQuery.data[0]); }, [dealsQuery.data, selectedDeal]);
  return <div className="noise flex min-h-[100dvh] flex-col bg-[hsl(var(--background))] md:flex-row">
    <Sidebar view={view} setView={setView} />
    <main className="shell-grid min-w-0 flex-1">
      <TopBar view={view} setView={setView} />
      <div className="mx-auto max-w-[1600px] p-5 md:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-[hsl(var(--border))] bg-[hsl(var(--card)/.72)] px-3 py-2">
          <div className="flex items-center gap-2"><span className="mono text-[9px] uppercase tracking-[.16em] text-[hsl(var(--muted-foreground))]">Selected deal</span><span className="text-[11px] font-bold">{selectedDeal?.name ?? 'Loading deal book…'}</span></div>
          <span className="mono text-[9px] uppercase tracking-[.14em] text-[hsl(var(--muted-foreground))]">Synthetic demo data / professional review required</span>
        </div>
        <div className="mb-4 rounded-[3px] border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-4 text-amber-900"><span className="font-bold">Prototype boundary:</span> this workspace uses in-memory example arrays and simulated document retrieval. AI drafts only from approved deal facts and linked evidence; an investment professional remains accountable for approval.</div>
        {view === 'pipeline' && <PipelineView setView={setView} onSelectDeal={setSelectedDeal} />}
        {view === 'securities' && <><ScenarioCard selectedDeal={selectedDeal} /><SecuritiesView selectedDeal={selectedDeal} /></>}
        {view === 'diligence' && <><EvidenceTrace selectedDeal={selectedDeal} /><DiligenceView selectedDeal={selectedDeal} /></>}
        {view === 'memo' && <MemoView selectedDeal={selectedDeal} />}
      </div>
    </main>
  </div>;
}

function Router() {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}><Workspace /></ErrorBoundary>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router /></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}

export default App;
