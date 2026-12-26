// PROTOTYPE for issue #1890. Throwaway.
import { useEffect, useState } from 'react';
import { Box, Button, Chip, IconButton, MenuItem, Paper, TextField, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { actions, Fields, Item, Reply, SECTORS, statusOf, isWaiting, useStore } from './store';

export const useVariant = (first = 'A') => useSearchParams()[0].get('variant') ?? first;

export const Switcher = ({ names, extra }: { names: Record<string, string>; extra?: React.ReactNode }) => {
    const [params, setParams] = useSearchParams();
    const { pathname } = useLocation();
    const waiting = useStore().items.filter(isWaiting).length;
    const keys = Object.keys(names);
    const current = params.get('variant') ?? keys[0];
    const go = (d: number) => { params.set('variant', keys[(keys.indexOf(current) + d + keys.length) % keys.length]); setParams(params, { replace: true }); };
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.target as HTMLElement).closest?.('input,textarea,[contenteditable],[role=combobox],[role=tab]')) return;
            if (e.key === 'ArrowLeft') go(-1);
            if (e.key === 'ArrowRight') go(1);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });
    if (process.env.NODE_ENV === 'production') return null;
    return <Paper elevation={8} sx={{ position: 'fixed', bottom: 12, left: '50%', transform: 'translateX(-50%)', zIndex: 2000, bgcolor: '#111', color: '#fff', borderRadius: 6, px: 2, py: 0.5, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 1, width: 'max-content', maxWidth: '95vw' }}>
        {['quotes', 'logos', 'dataset', 'dashboard'].map(p => <Link key={p} to={p === 'dashboard' ? '/prototype/dashboard' : `/${p}`} style={{ color: pathname.endsWith(p) ? '#ffd54a' : '#bbb', fontSize: 14 }}>/{p}</Link>)}
        <IconButton aria-label='Previous variant' size='small' sx={{ color: '#fff' }} onClick={() => go(-1)}><ArrowBackIcon fontSize='small' /></IconButton>
        <Typography component='span' sx={{ fontSize: 14, minWidth: 170, textAlign: 'center' }}><b>{current}</b> ({names[current]})</Typography>
        <IconButton aria-label='Next variant' size='small' sx={{ color: '#fff' }} onClick={() => go(1)}><ArrowForwardIcon fontSize='small' /></IconButton>
        {extra}
        <Typography component='span' sx={{ fontSize: 13, color: '#bbb' }}>{waiting} waiting</Typography>
        <Button size='small' sx={{ color: '#bbb', textTransform: 'none' }} onClick={actions.reset}>Reset data</Button>
    </Paper>;
};

export const Page = ({ title, intro, children, width = 1100 }: { title: string; intro?: string; children: React.ReactNode; width?: number }) =>
    <Box sx={{ maxWidth: width, mx: 'auto', px: 2, pt: 4, pb: 14 }}>
        <Typography variant='h3' component='h1'>{title}</Typography>
        {intro && <Typography sx={{ mt: 1, mb: 4, fontSize: 18 }}>{intro}</Typography>}
        {children}
    </Box>;

// White-on-transparent logos disappear on a white page. This is left visible on purpose: see Lumen Lab.
export const Logo = ({ f, h = 64, nameFallback = true }: { f: Fields; h?: number; nameFallback?: boolean }) => f.logo
    ? <Box component='img' src={f.logo} alt={f.org} title={f.org} sx={{ maxHeight: h, maxWidth: '100%', objectFit: 'contain', display: 'block' }} />
    : nameFallback ? <Typography component='span' sx={{ fontWeight: 700, fontSize: Math.max(15, h / 3.5), lineHeight: 1.2 }}>{f.org}</Typography> : null;

export const Face = ({ f, size = 48 }: { f: Fields; size?: number }) => f.photo
    ? <Box component='img' src={f.photo} alt='' sx={{ width: size, height: size, borderRadius: '50%', flexShrink: 0 }} /> : null;

export const Byline = ({ f }: { f: Fields }) => <Box>
    <Typography sx={{ fontWeight: 700 }}>{f.name}</Typography>
    {(f.title || f.org) && <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{[f.title, f.org].filter(Boolean).join(', ')}</Typography>}
    {f.sourceUrl && <a href={f.sourceUrl} style={{ fontSize: 14 }}>Source</a>}
</Box>;

export const StatusChip = ({ item }: { item: Item }) => {
    const s = statusOf(item);
    return <Chip size='small' label={s} color={s === 'Public' ? 'success' : s === 'Denied' ? 'default' : 'warning'} variant={s === 'Public' ? 'outlined' : 'filled'} />;
};

export const SectorSelect = ({ reply }: { reply?: Reply }) => reply ? <TextField select size='small' label='Sector' value={reply.sector ?? ''} sx={{ minWidth: 190 }} onChange={e => actions.setSector(reply.id, e.target.value)}>
    {SECTORS.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
</TextField> : null;

export const Contents = ({ f, kind }: { f: Fields; kind: Item['kind'] }) => <Box>
    {kind === 'quote' && <><Typography sx={{ mb: 1 }}>“{f.text}”</Typography><Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}><Face f={f} size={36} /><Byline f={f} /></Box></>}
    {kind === 'logo' && <><Logo f={f} h={56} nameFallback={false} /><Typography sx={{ fontWeight: 700, mt: f.logo ? 1 : 0 }}>{f.org}</Typography>{!f.logo && <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>No logo, so the name is shown as text</Typography>}</>}
    {kind === 'election' && <><Typography sx={{ fontWeight: 700 }}>{f.electionTitle}</Typography><Typography sx={{ fontSize: 14 }}>{f.voters} voters, {f.methods}. Research use: {f.research ? 'yes' : 'no'}</Typography></>}
</Box>;

export const QuoteEditor = ({ item }: { item: Item }) => {
    const [draft, setDraft] = useState<string | null>(null);
    if (item.kind !== 'quote' || !item.pending) return null;
    if (draft === null) return <Box>
        <Button size='small' onClick={() => setDraft(item.pending.text)}>Edit quote</Button>
        {item.original && <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Edited by you. Original: “{item.original}”</Typography>}
    </Box>;
    return <Box sx={{ mt: 1 }}>
        <TextField fullWidth multiline label='Quote' value={draft} onChange={e => setDraft(e.target.value)} />
        <Button size='small' onClick={() => { actions.editText(item.id, draft); setDraft(null); }}>Save edit</Button>
        <Button size='small' onClick={() => setDraft(null)}>Cancel</Button>
    </Box>;
};
