// PROTOTYPE #1889, variant C: look the election up first, then work on it full page. The form is on the left.
// On the right, what is about to change, how they agreed, and everything recorded before.
import { useEffect } from 'react';
import { Box, Button, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Note, SavedMark, Stack } from '../Prototype1888/parts';
import { CaseStudySection, Election, FeedbackSection, Organization, Title } from '../Prototype1888/VariantD';
import { useStore } from '../Prototype1890/store';
import { ElsewhereFacts, Errors, History, Lookup, Notes, QuoteSource, Quotes, useStaff } from './parts';
import { Target, useStaffForm } from './useStaffForm';

const Card = ({ children }: { children: React.ReactNode }) => <Box sx={{ border: '1px solid #ddd', borderRadius: 2, p: 2.5 }}>{children}</Box>;

export const Workspace = ({ target, back }: { target: Target; back: () => void }) => {
    const form = useStaffForm(target);
    useEffect(() => { window.scrollTo(0, 0); }, []);
    const { done } = useStaff();
    const { items } = useStore();
    const { f, elsewhere, reply } = form;
    const onlyQuote = target.mode === 'quote';
    const recorded = items.filter(i => i.kind === 'quote' && (onlyQuote ? i.by === 'You' && !i.replyId : reply && i.replyId === reply.id));
    const save = () => { const what = form.save(); if (what) done(`Saved. ${what}`); };
    return <Box>
        <Button startIcon={<ArrowBackIcon />} sx={{ ml: -1 }} onClick={back}>All organizations</Button>
        <Typography variant='h4' component='h1' sx={{ mt: 1 }}>{onlyQuote ? 'Quotes with no election' : reply?.election ?? (form.draft.title || 'Election run elsewhere')}</Typography>
        {reply && <Note>{[elsewhere && 'Run elsewhere', `${reply.voters} voters`, reply.methods, reply.ended && `ended ${reply.ended}`, reply.email].filter(Boolean).join(' · ')}</Note>}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 360px' }, gap: 4, mt: 3, alignItems: 'start' }}>
            <Stack>
                {elsewhere && <Card><ElsewhereFacts form={form} /></Card>}
                {!onlyQuote && !elsewhere && <Card><Organization f={f} /></Card>}
                {!onlyQuote && <Card><Election f={f} /></Card>}
                {!elsewhere && <Card>
                    <Quotes form={form} linked={!onlyQuote} />
                    {recorded.length > 0 && <Box sx={{ mt: 2 }}><Typography sx={{ fontWeight: 700 }}>Already recorded</Typography>{recorded.map(q => { const v = q.pending ?? q.published; return <Box key={q.id} sx={{ py: 1 }}><Typography>“{v.text}”</Typography><Note>{[v.name, v.title].filter(Boolean).join(', ')}</Note><QuoteSource item={q} /></Box>; })}</Box>}
                </Card>}
                {!onlyQuote && !elsewhere && <><Card><CaseStudySection f={f} /></Card><Card><FeedbackSection f={f} /></Card></>}
            </Stack>
            <Box sx={{ position: { md: 'sticky' }, top: 90, bgcolor: '#f1f5f4', borderRadius: 2, p: 2.5 }}><Stack gap={2.5}>
                <Box><Title>What will change</Title>
                    {form.changes.length === 0 ? (reply?.log?.[0]?.days === 0 ? <SavedMark>Everything is saved</SavedMark> : <Note>Nothing yet</Note>)
                        : form.changes.map(c => <Typography key={c.key} sx={{ mt: 0.5 }}>{c.text}{c.before && <Box component='span' sx={{ color: 'text.secondary', fontSize: 14 }}> (was {c.before})</Box>}</Typography>)}</Box>
                {form.dirty && <><Notes form={form} /><Errors form={form} /><Button variant='contained' onClick={save}>Save</Button></>}
                {reply && <Box><Title>Who entered what</Title><History reply={reply} />{!reply.log?.length && reply.answer === 'none' && <Note>Nobody has entered anything, and there is no reply from the owner.</Note>}</Box>}
            </Stack></Box>
        </Box>
    </Box>;
};

export const LookupBar = () => <Box sx={{ bgcolor: '#f1f5f4', borderRadius: 2, p: 2.5, my: 3 }}><Typography component='h2' sx={{ fontSize: 18, fontWeight: 700, m: 0, mb: 1.5 }}>Record a follow-up or quote</Typography><Lookup /></Box>;
