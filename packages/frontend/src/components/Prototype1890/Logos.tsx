// PROTOTYPE for issue #1890. Round 2 of /logos, switchable via ?variant=
// Direction from round 1: a clean wall of logos, and choosing a logo opens a space under its row with more about it.
// D-F differ in the wall AND in what the opened space holds. C is kept from round 1 for comparison (A and B are in history).
// The open organization is in ?org=, so it stays open when switching variants and can be linked to.
import { useRef, useState } from 'react';
import { Box, ButtonBase, Collapse, IconButton, Typography, useMediaQuery, useTheme } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useSearchParams } from 'react-router-dom';
import { Fields, SECTORS, useStore } from './store';
import { EXTRA, Org } from './logoSamples';
import { Byline, Face, Logo, Page, Switcher, useVariant } from './shared';

const LINE = '1px solid #ddd';
const PANEL_BG = '#f1f5f4';
const TITLE = 'Organizations that trust BetterVoting';
const NAMES = { D: 'Open wall, quote', E: 'Ruled grid, profile', F: 'By sector, cards', C: 'Round 1: row per organization' };

// Election facts only appear when that separate consent was given and approved
const useOrgs = (): Org[] => {
    const { items, replies } = useStore();
    const real = items.filter(i => i.kind === 'logo' && i.published).map(i => {
        const of = (kind: string) => items.filter(x => x.kind === kind && x.published && x.replyId === i.replyId).map(x => x.published);
        return { id: i.id, org: i.published.org, logo: i.published.logo, sector: replies.find(r => r.id === i.replyId)?.sector, quotes: of('quote'), elections: of('election') };
    });
    // Alternate the two lists so the awkward logos are spread out
    return Array.from({ length: Math.max(real.length, EXTRA.length) }, (_, n) => [EXTRA[n], real[n]]).flat().filter(Boolean);
};
const hasMore = (o: Org) => o.quotes.length + o.elections.length > 0;
const voters = (n: number) => `${n.toLocaleString('en-US')} voters`;

// Every logo gets about the same AREA, not the same height, so wide ones aren't tiny and tall ones aren't huge
const WallLogo = ({ o, area = 7500, maxH = 92 }: { o: Org; area?: number; maxH?: number }) => {
    const [ratio, setRatio] = useState(3);
    if (!o.logo) return <Typography component='span' sx={{ fontWeight: 700, fontSize: 17, lineHeight: 1.25 }}>{o.org}</Typography>;
    const w = Math.min(Math.sqrt(area * ratio), maxH * ratio);
    return <Box component='img' src={o.logo} alt={o.org} onLoad={ev => setRatio(ev.currentTarget.naturalWidth / ev.currentTarget.naturalHeight)} sx={{ width: w, maxWidth: '100%', height: 'auto', display: 'block' }} />;
};

const useOpenOrg = () => {
    const [params, setParams] = useSearchParams();
    const open = params.get('org');
    const set = (id: string | null) => {
        if (id) params.set('org', id); else params.delete('org');
        setParams(params, { replace: true });
    };
    const toggle = (id: string, el: HTMLElement) => {
        const top = el.getBoundingClientRect().top;
        const opening = id !== open;
        set(opening ? id : null);
        if (!opening) return;
        // If a panel higher up is closing, hold the chosen logo still on screen while the page reflows
        const end = performance.now() + 380;
        const hold = () => {
            if (!el.isConnected) return;
            const moved = el.getBoundingClientRect().top - top;
            if (open && Math.abs(moved) > 0.5) window.scrollBy({ top: moved, behavior: 'instant' });
            if (performance.now() < end) requestAnimationFrame(hold);
            else document.getElementById(`about-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        };
        requestAnimationFrame(hold);
    };
    return { open, toggle, close: () => set(null) };
};

type WallProps = {
    orgs: Org[]; cols: number; height: number; ruled?: boolean; mark?: boolean; area?: number;
    panel: (o: Org) => React.ReactNode;
};
// One row of logos, and the space under it that opens. The last organization stays rendered while the space closes.
const Row = ({ row, cols, height, ruled, mark, area, panel }: WallProps & { row: Org[] }) => {
    const { open, toggle, close } = useOpenOrg();
    const still = useMediaQuery('(prefers-reduced-motion: reduce)');
    const chosen = row.find(o => o.id === open && hasMore(o));
    const last = useRef<Org>(undefined);
    if (chosen) last.current = chosen;
    const shown = chosen ?? last.current;
    const at = row.findIndex(o => o.id === shown?.id);
    const onKeyDown = (ev: React.KeyboardEvent) => {
        if (ev.key !== 'Escape' || !chosen) return;
        close();
        document.getElementById(`logo-${chosen.id}`)?.focus();
    };
    return <Box onKeyDown={onKeyDown}>
        <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, borderBottom: ruled ? LINE : 0 }}>
            {row.map((o, n) => {
                const on = o === chosen;
                const cell = {
                    position: 'relative', height, px: { xs: 2, sm: 3 }, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
                    borderLeft: ruled && n > 0 ? LINE : 0, transition: 'opacity .2s, background-color .2s',
                    // On the open wall the other logos in the row step back
                    opacity: !ruled && chosen && !on ? 0.4 : 1, bgcolor: ruled && on ? PANEL_BG : 'transparent',
                } as const;
                if (!hasMore(o)) return <Box key={o.id} sx={cell}><WallLogo o={o} area={area} /></Box>;
                return <ButtonBase key={o.id} id={`logo-${o.id}`} disableRipple aria-expanded={on} aria-controls={on ? `about-${o.id}` : undefined} onClick={ev => toggle(o.id, ev.currentTarget)}
                    sx={{ ...cell, fontFamily: 'inherit', '&:hover': { opacity: 1, bgcolor: PANEL_BG }, '&:focus-visible': { outline: '3px solid #0b7285', outlineOffset: -3, opacity: 1 } }}>
                    <WallLogo o={o} area={area} />
                    {mark && <Box aria-hidden sx={{ position: 'absolute', right: 10, bottom: 4, fontSize: 20, color: '#666', transform: on ? 'rotate(45deg)' : 'none', transition: 'transform .2s' }}>+</Box>}
                </ButtonBase>;
            })}
        </Box>
        <Collapse in={!!chosen} timeout={still ? 0 : 280} unmountOnExit>
            {shown && <Box id={`about-${shown.id}`} role='region' aria-label={`About ${shown.org}`} sx={{ position: 'relative', scrollMarginBottom: '90px', pt: ruled ? 0 : 1.5, pb: ruled ? 0 : 3 }}>
                {!ruled && at >= 0 && <Box aria-hidden sx={{ position: 'absolute', top: 1, left: `${(at + 0.5) / cols * 100}%`, ml: '-12px', borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderBottom: `12px solid ${PANEL_BG}` }} />}
                <Box sx={{ position: 'relative', bgcolor: PANEL_BG, borderRadius: ruled ? 0 : 3, borderBottom: ruled ? LINE : 0, p: { xs: 3, sm: 4 }, pr: { xs: 6, sm: 8 } }}>
                    <IconButton aria-label='Close' onClick={close} sx={{ position: 'absolute', top: 8, right: 8 }}><CloseIcon /></IconButton>
                    {panel(shown)}
                </Box>
            </Box>}
        </Collapse>
    </Box>;
};
const Wall = (p: WallProps) => <>{Array.from({ length: Math.ceil(p.orgs.length / p.cols) }, (_, r) => <Row key={r} {...p} row={p.orgs.slice(r * p.cols, (r + 1) * p.cols)} />)}</>;

const useCols = (xs: number, sm: number, md: number) => {
    const t = useTheme();
    const isSm = useMediaQuery(t.breakpoints.up('sm'));
    const isMd = useMediaQuery(t.breakpoints.up('md'));
    return isMd ? md : isSm ? sm : xs;
};
const Quote = ({ f, size }: { f: Fields; size: number }) => <Typography component='blockquote' sx={{ m: 0, fontSize: size, lineHeight: 1.45 }}>“{f.text}”</Typography>;
const Person = ({ f }: { f: Fields }) => <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', mt: 2 }}><Face f={f} size={52} /><Byline f={{ ...f, org: undefined }} /></Box>;

// D: open wall, nothing but logos. The space holds one large quote, with the elections as a single line under the organization's name
const PanelD = ({ o }: { o: Org }) => {
    const [n, setN] = useState(0);
    const f = o.quotes[n];
    return <Box sx={{ maxWidth: 760, mx: 'auto' }}>
        <Typography component='h2' sx={{ fontSize: 15, fontWeight: 700, m: 0 }}>{o.org}</Typography>
        {o.elections.length > 0 && <Typography sx={{ mt: f ? 0.25 : 1, fontSize: f ? 15 : 22, color: f ? 'text.secondary' : 'text.primary' }}>
            {o.elections.length === 1 ? `Ran “${o.elections[0].electionTitle}” with ${voters(o.elections[0].voters)}, using ${o.elections[0].methods}.`
                : `Ran ${o.elections.length} elections. The largest had ${voters(Math.max(...o.elections.map(x => x.voters)))}.`}
        </Typography>}
        {f && <Box sx={{ mt: 2 }}><Quote f={f} size={24} /><Person f={f} /></Box>}
        {o.quotes.length > 1 && <ButtonBase onClick={() => setN((n + 1) % o.quotes.length)} sx={{ mt: 2, fontSize: 15, textDecoration: 'underline', fontFamily: 'inherit' }}>Next quote ({n + 1} of {o.quotes.length})</ButtonBase>}
    </Box>;
};
const VariantD = ({ orgs }: { orgs: Org[] }) => <Page title={TITLE} intro='Choose a logo to hear from them.' width={1240}>
    <Wall orgs={orgs} cols={useCols(2, 3, 5)} height={150} panel={o => <PanelD key={o.id} o={o} />} />
</Page>;

// E: hairline grid with a + on every logo that opens. The space is a profile: facts on the left, every quote on the right
const PanelE = ({ o }: { o: Org }) => <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: o.quotes.length ? '300px 1fr' : '1fr' }, gap: { xs: 3, md: 6 } }}>
    <Box>
        <Typography variant='h5' component='h2' sx={{ m: 0 }}>{o.org}</Typography>
        {o.sector && <Typography sx={{ color: 'text.secondary' }}>{o.sector}</Typography>}
        {o.elections.map(x => <Box key={x.electionTitle} sx={{ mt: 2 }}>
            <Typography sx={{ fontWeight: 700 }}>{x.electionTitle}</Typography>
            <Typography sx={{ fontSize: 15 }}>{voters(x.voters)}, {x.methods}</Typography>
        </Box>)}
    </Box>
    {o.quotes.length > 0 && <Box sx={{ display: 'grid', gap: 4 }}>{o.quotes.map(f => <Box key={f.text}><Quote f={f} size={18} /><Person f={f} /></Box>)}</Box>}
</Box>;
const VariantE = ({ orgs }: { orgs: Org[] }) => <Box sx={{ maxWidth: 1240, mx: 'auto', px: 2, pt: 5, pb: 14 }}>
    <Typography variant='h4' component='h1' sx={{ textAlign: 'center', mb: 4 }}>{TITLE}</Typography>
    <Box sx={{ borderTop: LINE }}><Wall orgs={orgs} cols={useCols(2, 3, 4)} height={128} ruled mark panel={o => <PanelE key={o.id} o={o} />} /></Box>
</Box>;

// F: "who like me uses this?" Logos sit beside their sector. The space is a strip of cards, one per quote or election
const PanelF = ({ o }: { o: Org }) => <>
    <Typography component='h3' sx={{ fontSize: 18, fontWeight: 700, m: 0, mb: 2 }}>{o.org}</Typography>
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        {o.quotes.map(f => <Box key={f.text} sx={{ flex: '2 1 280px', bgcolor: '#fff', borderRadius: 2, p: 2.5 }}><Quote f={f} size={17} /><Person f={f} /></Box>)}
        {o.elections.map(x => <Box key={x.electionTitle} sx={{ flex: '1 1 160px', maxWidth: 260, bgcolor: '#fff', borderRadius: 2, p: 2.5 }}>
            <Typography sx={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>{x.voters.toLocaleString('en-US')}</Typography>
            <Typography sx={{ fontSize: 14 }}>voters</Typography>
            <Typography sx={{ mt: 1.5, fontWeight: 700 }}>{x.electionTitle}</Typography>
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{x.methods}</Typography>
        </Box>)}
    </Box>
</>;
const VariantF = ({ orgs }: { orgs: Org[] }) => {
    const cols = useCols(2, 3, 4);
    const groups = [...SECTORS, undefined].map(s => ({ s, list: orgs.filter(o => o.sector === s) })).filter(g => g.list.length);
    return <Page title={TITLE} intro='Find a group like yours, then choose its logo to see more.' width={1240}>
        {groups.map(({ s, list }) => <Box key={s ?? 'none'} component='section' sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '190px minmax(0, 1fr)' }, borderTop: LINE, py: 1.5 }}>
            <Typography component='h2' sx={{ m: 0, fontSize: 18, fontWeight: 700, pt: { xs: 1, md: 5.5 } }}>{s ?? 'Other'}</Typography>
            <Box><Wall orgs={list} cols={cols} height={124} area={6000} panel={o => <PanelF key={o.id} o={o} />} /></Box>
        </Box>)}
    </Page>;
};

const VariantC = ({ orgs }: { orgs: Org[] }) => <Page title={TITLE} width={960}>
    <Box sx={{ mt: 3 }}>{orgs.map(o => <Box key={o.id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '200px 1fr' }, gap: 3, alignItems: 'center', py: 3, borderTop: LINE }}>
        <Box sx={{ display: 'flex', justifyContent: { sm: 'center' } }}><Logo f={o} h={80} nameFallback={false} /></Box>
        <Box>
            <Typography variant='h6' component='h2' sx={{ m: 0 }}>{o.org}</Typography>
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{[o.sector, o.elections[0] && voters(o.elections[0].voters), o.elections[0]?.methods].filter(Boolean).join(' · ')}</Typography>
            {o.quotes[0] && <Typography sx={{ mt: 1 }}>“{o.quotes[0].text}” <Box component='span' sx={{ color: 'text.secondary' }}>{o.quotes[0].name}</Box></Typography>}
        </Box>
    </Box>)}</Box>
</Page>;

const VARIANTS = { D: VariantD, E: VariantE, F: VariantF, C: VariantC };
const PrototypeLogos = () => {
    const Variant = VARIANTS[useVariant('D')] ?? VariantD;
    const orgs = useOrgs();
    return <><Variant orgs={orgs} /><Switcher names={NAMES} /></>;
};
export default PrototypeLogos;
