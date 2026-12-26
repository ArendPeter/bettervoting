// PROTOTYPE for issue #1888. Four variants of the form people reach from the follow-up email,
// switchable via ?variant= on the throwaway route /prototype/followup. Never merge.
import { useEffect, useState } from 'react';
import { Box, Button, FormControlLabel, IconButton, Paper, Switch, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useSearchParams } from 'react-router-dom';
import { useFollowup } from './store';
import { VariantA } from './VariantA';
import { VariantB } from './VariantB';
import { VariantC } from './VariantC';
import { VariantD } from './VariantD';

const VARIANTS = { A: { name: 'Four steps', C: VariantA }, B: { name: 'One page that folds up', C: VariantB }, C: { name: 'One question at a time', C: VariantC }, D: { name: 'One scrolling page', C: VariantD } };
type Key = keyof typeof VARIANTS;
const keys = Object.keys(VARIANTS) as Key[];

const PrototypeFollowup = () => {
    const f = useFollowup();
    const [params, setParams] = useSearchParams();
    const [panel, setPanel] = useState(() => window.innerWidth > 1750);
    const current = keys.find(k => k === params.get('variant')) ?? 'A';
    const go = (d: number) => { params.set('variant', keys[(keys.indexOf(current) + d + keys.length) % keys.length]); setParams(params, { replace: true }); };
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.target as HTMLElement).closest?.('input,textarea,[contenteditable],[role=dialog]')) return;
            if (e.key === 'ArrowLeft') go(-1);
            if (e.key === 'ArrowRight') go(1);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });
    const { C, name } = VARIANTS[current];
    const btn = (label: string, onClick: () => void) => <Button size='small' variant='outlined' sx={{ textTransform: 'none', color: '#fff', borderColor: '#777', justifyContent: 'flex-start' }} onClick={onClick}>{label}</Button>;
    const label = (t: string) => <Typography sx={{ fontSize: 13, color: '#ffd54a', mt: 1 }}>{t}</Typography>;
    const img = (v: string) => v ? '(image)' : '';
    const show = { ...f.saved, logo: img(f.saved.logo), quotes: f.saved.quotes.map(q => ({ text: q.text, name: q.name, title: q.title, photo: img(q.photo) })) };
    return <Box sx={{ px: 2, pt: 5, pb: 16 }}>
        <C key={`${current}${f.visit}`} f={f} />
        {process.env.NODE_ENV !== 'production' && <>
            {panel && <Paper elevation={8} sx={{ position: 'fixed', right: 12, bottom: 64, width: 270, maxHeight: '75vh', overflow: 'auto', zIndex: 1200, bgcolor: '#111', color: '#fff', p: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                {label('Start over, arriving from the email')}
                {btn('Clicked Yes', () => f.reset('yes'))}{btn('Clicked No', () => f.reset('no'))}
                {label('Leave now, then come back')}
                {btn('Open the plain link', () => f.open(null))}{btn('Click Yes in the email again', () => f.open('yes'))}{btn('Click No in the email again', () => f.open('no'))}
                {label('Settings')}
                <FormControlLabel sx={{ '& .MuiFormControlLabel-label': { fontSize: 13 } }} control={<Switch size='small' sx={{ '& .MuiSwitch-thumb': { bgcolor: '#ffd54a' }, '& .MuiSwitch-track': { bgcolor: '#999 !important' } }} checked={f.keepDrafts} onChange={(_, v) => f.setKeepDrafts(v)} />} label='Browser keeps unsaved text' />
                <FormControlLabel sx={{ '& .MuiFormControlLabel-label': { fontSize: 13 } }} control={<Switch size='small' sx={{ '& .MuiSwitch-thumb': { bgcolor: '#ffd54a' }, '& .MuiSwitch-track': { bgcolor: '#999 !important' } }} checked={f.resultsPublic} onChange={(_, v) => f.setResultsPublic(v)} />} label="Election's results are public" />
                {label(`Saved so far (unsaved changes: ${f.anyUnsaved ? 'yes' : 'no'})`)}
                <Box component='pre' sx={{ fontSize: 11, m: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{f.saved.answered.length ? JSON.stringify(show, null, 1) : 'nothing'}</Box>
            </Paper>}
            <Paper elevation={8} sx={{ position: 'fixed', bottom: 12, left: '50%', transform: 'translateX(-50%)', zIndex: 1200, bgcolor: '#111', color: '#fff', borderRadius: 6, px: 2, py: 0.5, display: 'flex', alignItems: 'center', gap: 1, width: 'max-content', maxWidth: '96vw' }}>
                <IconButton aria-label='Previous variant' size='small' sx={{ color: '#fff' }} onClick={() => go(-1)}><ArrowBackIcon fontSize='small' /></IconButton>
                <Typography component='span' sx={{ fontSize: 14, textAlign: 'center' }}><b>{current}</b> ({name})</Typography>
                <IconButton aria-label='Next variant' size='small' sx={{ color: '#fff' }} onClick={() => go(1)}><ArrowForwardIcon fontSize='small' /></IconButton>
                <Button size='small' sx={{ color: '#ffd54a', textTransform: 'none' }} onClick={() => setPanel(!panel)}>{panel ? 'Hide controls' : 'Controls'}</Button>
            </Paper>
        </>}
    </Box>;
};
export default PrototypeFollowup;
