// PROTOTYPE #1889, variant B: the whole user form in a panel beside the table, with one Save and one note about consent.
import { useEffect, useRef, useState } from 'react';
import { Box, Button, Drawer, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { Note, Stack } from '../Prototype1888/parts';
import { CaseStudySection, Election, FeedbackSection, Organization, Title } from '../Prototype1888/VariantD';
import { ElsewhereFacts, Errors, History, Lookup, Notes, Quotes, useStaff } from './parts';
import { Target, useStaffForm } from './useStaffForm';

const PanelForm = ({ target, close, onDirty }: { target: Target; close: () => void; onDirty: (d: boolean) => void }) => {
    const form = useStaffForm(target);
    const { done } = useStaff();
    const { f, elsewhere, reply } = form;
    const quotes = useRef<HTMLDivElement>(null);
    useEffect(() => { if (target.focus === 'quotes') quotes.current?.scrollIntoView(); }, [target]);
    useEffect(() => { onDirty(form.dirty); }, [form.dirty, onDirty]);
    const save = () => { const what = form.save(); if (what) { close(); done(`Saved. ${what}`); } };
    const onlyQuote = target.mode === 'quote';
    return <>
        <Box sx={{ flex: 1, overflowY: 'auto', px: 3, py: 2 }}><Stack gap={5}>
            {reply && <Box><Typography sx={{ fontSize: 20, fontWeight: 700 }}>{reply.election}</Typography><Note>{[`${reply.voters} voters`, reply.methods, reply.ended && `ended ${reply.ended}`, reply.email].filter(Boolean).join(' · ')}</Note></Box>}
            {elsewhere && <ElsewhereFacts form={form} />}
            {!onlyQuote && !elsewhere && <Organization f={f} />}
            {!onlyQuote && <Election f={f} />}
            {!elsewhere && <Box ref={quotes}><Quotes form={form} linked={!onlyQuote} /></Box>}
            {!onlyQuote && !elsewhere && <><CaseStudySection f={f} /><FeedbackSection f={f} /></>}
            <Notes form={form} />
            {reply && <Box><Title>Who entered what</Title><History reply={reply} /></Box>}
        </Stack></Box>
        <Box sx={{ borderTop: '1px solid #ddd', px: 3, py: 2, pb: 9 }}><Stack gap={1}>
            <Errors form={form} />
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}><Button variant='contained' disabled={!form.dirty} onClick={save}>Save</Button><Note>{form.dirty ? form.changes.map(c => c.text).join(', ') : 'No changes yet'}</Note></Box>
        </Stack></Box>
    </>;
};

export const SidePanel = ({ target, close }: { target: Target | 'lookup' | null; close: () => void }) => {
    const [dirty, setDirty] = useState(false);
    const [asking, setAsking] = useState(false);
    const really = () => { setDirty(false); setAsking(false); close(); };
    const tryClose = () => dirty ? setAsking(true) : really();
    return <Drawer anchor='right' open={!!target} onClose={tryClose} slotProps={{ paper: { sx: { width: { xs: '100%', sm: 600 } } } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 1, borderBottom: '1px solid #ddd' }}>
            <Typography component='h2' sx={{ fontSize: 16, fontWeight: 700, m: 0 }}>{target === 'lookup' ? 'Add a follow-up or quote' : target?.mode === 'quote' ? 'Add a quote' : target?.replyId ? 'Edit follow-up' : 'Add an election run elsewhere'}</Typography>
            <IconButton aria-label='Close' onClick={tryClose}><CloseIcon /></IconButton>
        </Box>
        {asking && <Box role='alert' sx={{ bgcolor: '#fff4e5', px: 3, py: 1.5, display: 'flex', gap: 1, alignItems: 'center' }}><Typography sx={{ flex: 1 }}>Close without saving?</Typography><Button size='small' onClick={() => setAsking(false)}>Keep editing</Button><Button size='small' color='error' onClick={really}>Discard</Button></Box>}
        {target === 'lookup' ? <Box sx={{ p: 3 }}><Lookup /></Box> : target && <PanelForm key={JSON.stringify(target)} target={target} close={really} onDirty={setDirty} />}
    </Drawer>;
};
