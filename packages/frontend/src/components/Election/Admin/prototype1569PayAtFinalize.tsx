// PROTOTYPE (#1569, Phase 1 Payment System map #1566). Throwaway: lives only on the
// prototype/1569-pay-at-finalize branch and must never merge.
//
// Question: how should the pay-at-finalize UI look and behave?
// Round 1 picked the receipt table and its own dialog (not useConfirm). Round 2: four takes on the
// table, switchable with ?variant=A|B|C|D on the real admin pages (Publish & Share, Manage
// Voters). Free → a one-line "no cost" note and today's finalize confirm. Owed → the table above
// Finalize, and a short dialog (no table) with "Proceed to payment". An over-limit upload after
// finalize → a dialog that does show the table, since it's the first time the user sees it.
// Checkout is stubbed: "Proceed to payment" goes to a fake Stripe page, and the
// return page fakes the wait for the webhook's entitlement grant. Nothing calls the real
// checkout or finalize endpoints.
//
// Prototype state (variant, roll-count override, simulated paid voters, slow webhook) lives in
// sessionStorage so it survives sidebar navigation, which drops ?variant=.
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Link, Paper, Switch, TextField, Typography } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import { ElectionEntitlements } from '@equal-vote/star-vote-shared/domain_model/Entitlement';
import { CartLineItem, itemize, PAYMENT_DISCLAIMER, productCatalog } from '@equal-vote/star-vote-shared/domain_model/ProductCatalog';
import { pricingConfig } from '@equal-vote/star-vote-shared/config';
import useElection from '~/components/ElectionContextProvider';
import useConfirm from '~/components/ConfirmationDialogProvider';
import PrototypeSwitcher from '~/components/PrototypeSwitcher';
import { useGetRolls } from '~/hooks/useAPI';
import { PrimaryButton, SecondaryButton } from '~/components/styles';
import { VARIANTS, VariantKey, variantComponents } from './prototype1569Variants';

export const PROTOTYPE_1569 = process.env.NODE_ENV !== 'production';

// ---------- shared money/itemization helpers (used by every variant) ----------

// Comma-grouped: fmt(25700) -> "25,700", money(1234500) -> "$12,345"
export const fmt = (n: number) => n.toLocaleString('en-US');
export const money = (cents: number) => '$' + (cents / 100).toLocaleString('en-US',
    { minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 });
export const lineTotal = (l: CartLineItem) => l.quantity * l.unit_amount;
export const cartTotal = (lines: CartLineItem[]) => lines.reduce((s, l) => s + lineTotal(l), 0);
export const productFor = (l: CartLineItem) => productCatalog[l.entitlement_type];

// Everything a variant needs to render the itemized component
export interface Itemization {
    rollCount: number; // after the pending upload, when there is one
    uploadCount?: number; // set when this came from adding voters after finalize
    entitlements: ElectionEntitlements;
    lines: CartLineItem[];
    total: number;
}

// "Poll" or "Election", following the election's term_type
export const termOf = (settings: { term_type?: string }) => settings.term_type === 'poll' ? 'Poll' : 'Election';

export interface CheckoutRequest {
    from: 'finalize' | 'voters';
    itemization: Itemization;
}

// ---------- prototype state ----------

interface ProtoState {
    variant: VariantKey;
    rollOverride: number | null; // pretend the roll has this many voters
    paidVoters: number; // pretend the webhook granted this many extra voters
    slowWebhook: boolean; // pretend the grant takes a long time to land
}
const DEFAULT_STATE: ProtoState = { variant: 'A', rollOverride: null, paidVoters: 0, slowWebhook: false };
const STORAGE_KEY = 'prototype1569';

interface ProtoCtx extends ProtoState {
    set: (patch: Partial<ProtoState>) => void;
    // Admin-only entitlements from GET /Election, plus any simulated payment
    entitlements: ElectionEntitlements;
    realRollCount: number | null;
    refreshRoll: () => void;
    itemizationFor: (uploadCount?: number, totalRollCount?: number) => Itemization;
    requestCheckout: (req: CheckoutRequest) => Promise<void>;
}
const Ctx = createContext<ProtoCtx>(null);
export const usePrototype1569 = () => useContext(Ctx);

export function Prototype1569Provider({ children }: { children: ReactNode }) {
    const { election, entitlements: realEntitlements } = useElection();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [state, setState] = useState<ProtoState>(() => {
        try { return { ...DEFAULT_STATE, ...JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') }; }
        catch { return DEFAULT_STATE; }
    });
    const set = (patch: Partial<ProtoState>) => setState(s => {
        const next = { ...s, ...patch };
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return next;
    });

    // ?variant= wins when present, then sticks across navigation
    const urlVariant = searchParams.get('variant');
    useEffect(() => {
        if (urlVariant && urlVariant in VARIANTS && urlVariant !== state.variant) set({ variant: urlVariant as VariantKey });
    }, [urlVariant]);

    const { data: rollData, makeRequest: fetchRolls } = useGetRolls(election.election_id);
    const closed = election.settings.voter_access === 'closed';
    useEffect(() => { if (closed) fetchRolls(); }, [closed]);
    const realRollCount = closed ? (rollData?.electionRoll.length ?? null) : null;

    const base = realEntitlements ?? pricingConfig.ENTITLEMENT_DEFAULTS;
    const entitlements = { ...base, voter_limit: base.voter_limit + state.paidVoters };

    // totalRollCount: the caller already knows roll + upload (AddElectionRoll's fresh fetch)
    const itemizationFor = (uploadCount?: number, totalRollCount?: number): Itemization => {
        const rollCount = totalRollCount ?? (state.rollOverride ?? realRollCount ?? 0) + (uploadCount ?? 0);
        const lines = closed ? itemize({ roll_count: rollCount }, entitlements) : [];
        return { rollCount, uploadCount, entitlements, lines, total: cartTotal(lines) };
    };

    const [pending, setPending] = useState<{ req: CheckoutRequest; resolve: (ok: boolean) => void } | null>(null);

    const requestCheckout = async (req: CheckoutRequest) => {
        const ok = await new Promise<boolean>(resolve => setPending({ req, resolve }));
        setPending(null);
        if (!ok) return;
        // Real build: POST /Election/:id/CheckoutSession with req.itemization.lines, then window.location = url
        console.log('[prototype1569] would POST CheckoutSession', { line_items: req.itemization.lines });
        const params = new URLSearchParams({ from: req.from, total: String(req.itemization.total),
            voters: String(req.itemization.lines.reduce((s, l) => s + l.quantity * l.unit_entitlement, 0)) });
        navigate(`/${election.election_id}/admin/prototype_stripe?${params}`);
    };

    const value: ProtoCtx = { ...state, set, entitlements, realRollCount, refreshRoll: fetchRolls, itemizationFor, requestCheckout };
    return <Ctx.Provider value={value}>
        {children}
        {pending && <CheckoutDialog req={pending.req} onClose={ok => pending.resolve(ok)} />}
        {PROTOTYPE_1569 && <>
            <PrototypeSwitcher variants={Object.entries(VARIANTS).map(([key, label]) => ({ key, label }))} current={state.variant} />
            <ScenarioPanel />
        </>}
    </Ctx.Provider>;
}

// ---------- floating scenario panel: knobs + full state readout ----------

function ScenarioPanel() {
    const p = usePrototype1569();
    const { election } = useElection();
    const [open, setOpen] = useState(true);
    const it = p.itemizationFor();
    return <Paper elevation={8} sx={{ position: 'fixed', right: 16, bottom: 72, zIndex: 2000, p: 1.5, width: 300,
        border: '2px solid #ffb300', bgcolor: '#111', color: '#fff', fontSize: 12 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => setOpen(!open)}>
            <b>PROTOTYPE #1569 scenario</b><span>{open ? '▾' : '▸'}</span>
        </Box>
        {open && <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
            <TextField size='small' type='number' label='Pretend roll count' value={p.rollOverride ?? ''}
                placeholder={`real: ${p.realRollCount ?? 'n/a'}`}
                onChange={e => p.set({ rollOverride: e.target.value === '' ? null : Number(e.target.value) })}
                slotProps={{ inputLabel: { shrink: true, sx: { color: '#ffb300' } }, htmlInput: { style: { color: '#fff' } } }} />
            <FormControlLabel control={<Switch size='small' checked={p.slowWebhook} onChange={e => p.set({ slowWebhook: e.target.checked })} />}
                label={<span style={{ fontSize: 12 }}>Slow webhook (grant takes &gt;30s)</span>} />
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button size='small' variant='outlined' sx={{ color: '#fff', fontSize: 11 }}
                    onClick={() => p.requestCheckout({ from: 'voters', itemization: p.itemizationFor(50) })}>
                    Simulate over-limit upload of 50
                </Button>
                <Button size='small' variant='outlined' sx={{ color: '#fff', fontSize: 11 }} onClick={() => p.set({ paidVoters: 0, rollOverride: null })}>
                    Reset
                </Button>
            </Box>
            <pre style={{ margin: 0, maxHeight: 220, overflow: 'auto', fontSize: 11 }}>{JSON.stringify({
                election_state: election.state, voter_access: election.settings.voter_access,
                roll_count: it.rollCount, voter_limit: it.entitlements.voter_limit,
                simulated_paid_voters: p.paidVoters, cart: it.lines, total: money(it.total),
            }, null, 1)}</pre>
        </Box>}
    </Paper>;
}

// ---------- the itemized section above Finalize (Publish & Share) ----------

export function Prototype1569CostSection() {
    const p = usePrototype1569();
    const { election } = useElection();
    const location = useLocation();
    useEffect(() => {
        if (location.hash === '#finalize-cost') document.getElementById('finalize-cost')?.scrollIntoView({ behavior: 'smooth' });
    }, [location.hash]);
    if (election.settings.voter_access !== 'closed') return null; // open elections have no roll to price
    const V = variantComponents[p.variant];
    const it = p.itemizationFor();
    const covered = it.entitlements.voter_limit > pricingConfig.FREE_TIER_LIMIT ? 'your voter limit' : 'the free tier';
    return <Box id='finalize-cost' sx={{ maxWidth: 800, mt: 2, scrollMarginTop: 80 }}>
        {it.total === 0
            ? <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                <CheckCircleOutlineIcon color='success' fontSize='small' />
                <Typography variant='body1'>No cost to finalize: your {fmt(it.rollCount)} voters are covered by {covered}.</Typography>
            </Box>
            : <V.Section itemization={it} title={`Cost to Finalize ${termOf(election.settings)}`} />}
    </Box>;
}

// ---------- the two payment dialogs (shared by every variant) ----------

function CheckoutDialog({ req, onClose }: { req: CheckoutRequest; onClose: (ok: boolean) => void }) {
    const p = usePrototype1569();
    const { election, t } = useElection();
    const it = req.itemization;
    const term = termOf(election.settings);
    const V = variantComponents[p.variant];
    return <Dialog open fullWidth maxWidth={req.from === 'voters' ? 'sm' : 'xs'} onClose={() => onClose(false)}>
        {req.from === 'finalize' ? <>
            {/* They've already seen the table above the button: just the warning and the amount */}
            <DialogTitle>Finalize {term}</DialogTitle>
            <DialogContent>
                <Typography sx={{ mb: 2 }}>{t('admin_home.finalize_confirm.message')}</Typography>
                <Typography>Finalizing costs <b>{money(it.total)}</b>. Your {term.toLowerCase()} is finalized once payment is confirmed.</Typography>
            </DialogContent>
        </> : <>
            {/* First time they see the cost, so show the table */}
            <DialogTitle>Adding {fmt(it.uploadCount)} voters needs a higher voter limit</DialogTitle>
            <DialogContent>
                <Typography sx={{ mb: 2 }}>
                    This would bring your list to {fmt(it.rollCount)} voters, over your limit of {fmt(it.entitlements.voter_limit)}.
                    Your voters won&apos;t be added yet: after paying, you&apos;ll come back here to re-submit your list.
                </Typography>
                <V.Section itemization={it} title='' inDialog />
            </DialogContent>
        </>}
        <DialogActions>
            <SecondaryButton fullWidth={false} onClick={() => onClose(false)}>Cancel</SecondaryButton>
            <PrimaryButton fullWidth={false} onClick={() => onClose(true)}>Proceed to payment ({money(it.total)})</PrimaryButton>
        </DialogActions>
    </Dialog>;
}

// Finalize click: free → today's flow; owed → the variant's itemized confirmation
export function usePrototype1569Finalize() {
    const p = usePrototype1569();
    const it = p?.itemizationFor();
    return {
        owed: !!it && it.total > 0,
        checkout: () => p.requestCheckout({ from: 'finalize', itemization: it }),
    };
}

// ---------- Manage Voters: link to the cost section, no running price ----------

export function Prototype1569VotersLink() {
    const p = usePrototype1569();
    const { election } = useElection();
    if (election.state !== 'draft' || election.settings.voter_access !== 'closed') return null;
    const n = p.rollOverride ?? p.realRollCount ?? 0;
    return <Typography variant='body2' sx={{ my: 1 }}>
        {fmt(n)} voters, <Link component={RouterLink} to={`/${election.election_id}/admin/publish#finalize-cost`}>see the cost of finalizing</Link>
    </Typography>;
}

// ---------- Add Voters: tier copy at the bottom, "re-submit" banner at the top after paying ----------

export function Prototype1569PaymentReceivedBanner() {
    const [searchParams] = useSearchParams();
    if (!searchParams.get('payment_received')) return null;
    return <Alert severity='success' sx={{ mb: 2 }}>Payment received. Please re-submit your list.</Alert>;
}

export function Prototype1569AddVotersNotes() {
    const { election } = useElection();
    const { FREE_TIER_LIMIT, BLOCK_SIZE, PRICE_PER_BLOCK_CENTS } = pricingConfig;
    return <Box sx={{ mt: 2, mb: 1 }}>
        <Typography variant='body2' color='text.secondary' align='center'>
            The first {fmt(FREE_TIER_LIMIT)} voters are covered by the free tier, and additional voters are charged
            at {money(PRICE_PER_BLOCK_CENTS)} per {fmt(BLOCK_SIZE)} voters.
            {election.state === 'draft' && <> View your ongoing quote under{' '}
                <Link component={RouterLink} to={`/${election.election_id}/admin/publish#finalize-cost`}>Publish &amp; Share</Link>.</>}
        </Typography>
        <Typography variant='body2' color='text.secondary' align='center' sx={{ mt: 1 }}>
            For elections above 10,000 voters we also recommend reaching out to{' '}
            <Link href='mailto:elections@equal.vote'>elections@equal.vote</Link> so our team is aware.
        </Typography>
    </Box>;
}

// ---------- fake Stripe (stub for the hosted Checkout page) ----------

export function Prototype1569FakeStripe() {
    const [sp] = useSearchParams();
    const { election } = useElection();
    const navigate = useNavigate();
    const p = usePrototype1569();
    const from = sp.get('from');
    const ret = (status: 'success' | 'cancel') => {
        if (status === 'success') p.set({ paidVoters: p.paidVoters + Number(sp.get('voters')) });
        navigate(`/${election.election_id}/admin/payment_return?status=${status}&from=${from}`);
    };
    return <Box sx={{ maxWidth: 480, mx: 'auto', my: 6, p: 4, border: '3px dashed #635bff', borderRadius: 2, textAlign: 'center' }}>
        <Typography variant='overline'>Fake Stripe Checkout (prototype stub)</Typography>
        <Typography variant='h4' sx={{ my: 2 }}>{money(Number(sp.get('total')))}</Typography>
        <Typography variant='body2' sx={{ mb: 2 }}>Adds {sp.get('voters')} voters to &ldquo;{election.title}&rdquo;</Typography>
        <Typography variant='caption' sx={{ mb: 3 }}>{PAYMENT_DISCLAIMER}</Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <SecondaryButton fullWidth={false} onClick={() => ret('cancel')}>← Back (cancel)</SecondaryButton>
            <PrimaryButton fullWidth={false} onClick={() => ret('success')}>Pay</PrimaryButton>
        </Box>
    </Box>;
}

// ---------- return-from-Stripe page ----------

export function Prototype1569PaymentReturn() {
    const [sp] = useSearchParams();
    const { election, t } = useElection();
    const navigate = useNavigate();
    const emailConfirm = useConfirm();
    const p = usePrototype1569();
    const status = sp.get('status');
    const from = sp.get('from');
    const [phase, setPhase] = useState<'waiting' | 'slow' | 'finalizing'>('waiting');
    const admin = `/${election.election_id}/admin`;

    useEffect(() => {
        // Cancel: back to where they were, nothing changed
        if (status !== 'success') { navigate(from === 'voters' ? `${admin}/voters` : `${admin}/publish`, { replace: true }); return; }
        // Real build: poll GET /Election/:id until entitlements cover the cart, then finalize
        if (p.slowWebhook) { const id = setTimeout(() => setPhase('slow'), 2500); return () => clearTimeout(id); }
        const id = setTimeout(async () => {
            if (from === 'voters') { navigate(`${admin}/voters?payment_received=1`, { replace: true }); return; }
            setPhase('finalizing');
            await new Promise(r => setTimeout(r, 1000)); // stub for the normal finalize call
            if (election.settings.invitation === 'email' && await emailConfirm(t('admin_home.finalize_email_confirm'))) {
                navigate(`${admin}/voters`, { replace: true });
            } else {
                navigate(`${admin}/publish`, { replace: true });
            }
        }, 2500);
        return () => clearTimeout(id);
    }, []);

    return <Box sx={{ maxWidth: 520, mx: 'auto', my: 6, textAlign: 'center' }}>
        {phase !== 'slow' && <>
            <CircularProgress />
            <Typography variant='h6' sx={{ mt: 2 }}>
                {phase === 'waiting' ? 'Confirming payment…' : 'Payment confirmed. Finalizing your election…'}
            </Typography>
        </>}
        {phase === 'slow' && <Alert severity='info' sx={{ textAlign: 'left' }}>
            Stripe hasn&apos;t confirmed your payment yet. This can take a few minutes for some payment methods.
            You can leave this page: once the payment lands, the cost on <Link component={RouterLink} to={`${admin}/publish`}>Publish &amp; Share</Link> will
            show as paid and you can finalize from there.
        </Alert>}
    </Box>;
}
