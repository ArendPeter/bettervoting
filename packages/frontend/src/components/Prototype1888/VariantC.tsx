/* eslint-disable react/no-unescaped-entities */
// PROTOTYPE #1888, variant C: one question per screen, beside a live view of what the public would see.
import { useState } from 'react';
import { Box, LinearProgress, Paper, Typography, Button } from '@mui/material';
import { PrimaryButton, SecondaryButton } from '~/components/styles';
import { Answers, F } from './store';
import { CASE_QUESTION, COME_BACK, CaseStudy, EmailReminder, FeedbackBox, H, Note, ORG_QUESTION, OrgChoice, OrgDetails, QUOTE_QUESTION, QUOTE_TITLE, QuoteConsent, QuotePerson, QuoteText, Restored, SavedMark, SavedQuotes, Sharing, Stack } from './parts';

type Id = 'org' | 'details' | 'quote' | 'person' | 'sharing' | 'case' | 'feedback' | 'done';
const KEYS: Record<Id, (keyof Answers | 'quote')[]> = { org: ['org'], details: ['orgName', 'logo'], quote: ['quote'], person: ['quote'], sharing: ['basic', 'dataset'], case: ['caseStudy'], feedback: ['feedback'], done: [] };

const Tag = ({ state }: { state: 'saved' | 'unsaved' | 'off' }) => <Typography component='span' sx={{ fontSize: 14, fontWeight: 600, color: { saved: '#2e6b1f', unsaved: '#8a4b00', off: 'text.secondary' }[state] }}>
    {{ saved: 'Saved', unsaved: 'Not saved yet', off: 'Not shown' }[state]}</Typography>;

const Preview = ({ f }: { f: F }) => {
    const { draft: d, saved: s } = f;
    const typing = !!d.quote.text.trim();
    const quotes = [...s.quotes.filter(q => q.id !== d.quote.id), ...(typing ? [d.quote] : [])];
    const row = { borderTop: '1px solid #ccc', pt: 1.5, pb: 2 };
    const head = (title: string, state: 'saved' | 'unsaved' | 'off') => <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}><Typography sx={{ fontWeight: 700 }}>{title}</Typography><Tag state={state} /></Box>;
    const orgUnsaved = f.changed('org', 'orgName', 'logo') || !f.isAnswered('org');
    const shareUnsaved = f.changed('basic', 'dataset') || !f.isAnswered('basic');
    return <Paper elevation={0} sx={{ bgcolor: '#f3f6f7', p: 3 }}>
        <Typography component='h2' sx={{ fontWeight: 700, fontSize: 20, mb: 2 }}>What people would see</Typography>
        <Box sx={row}>{head('Your organization', orgUnsaved && d.org ? 'unsaved' : d.org === 'yes' ? 'saved' : 'off')}
            {d.org === 'yes' ? <>{d.logo && <Box component='img' src={d.logo} alt='' sx={{ maxHeight: 60, maxWidth: '100%' }} />}<Typography sx={{ fontSize: 20 }}>{d.orgName || 'Your name and logo'}</Typography></> : <Note>Your name and logo won't appear.</Note>}</Box>
        <Box sx={row}>{head('Your election', shareUnsaved ? 'unsaved' : d.basic ? 'saved' : 'off')}
            {d.basic ? <><Typography>{f.title}</Typography><Note>146 voters, STAR</Note><Note>{d.dataset ? 'Ballots can be downloaded by anyone' : 'Ballots not shared'}</Note></> : <Note>Nothing about this election is shared.</Note>}
            {d.basic && !f.resultsPublic && <Note sx={{ mt: 1 }}>Hidden while its results are private.</Note>}</Box>
        <Box sx={row}>{head('Your quote', typing ? 'unsaved' : quotes.length ? 'saved' : 'off')}
            {quotes.length === 0 && <Note>No quote.</Note>}
            {quotes.map(q => <Box key={q.id} sx={{ mb: 1.5 }}><Typography>“{q.text}”</Typography><Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>{q.photo && <Box component='img' src={q.photo} alt='' sx={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} />}<Note>{[q.name || 'Your name', q.title, d.org === 'yes' && d.orgName].filter(Boolean).join(', ')}</Note></Box></Box>)}</Box>
    </Paper>;
};

export const VariantC = ({ f }: { f: F }) => {
    // Screens depend on the answers so far
    const screens: Id[] = ['org', ...(f.draft.org === 'yes' ? ['details' as const] : []), 'sharing', 'quote', ...(f.draft.quote.text.trim() ? ['person' as const] : []), 'case', 'feedback'];
    const unsaved = (id: Id) => KEYS[id].some(k => k === 'quote' ? f.quoteChanged() : f.changed(k));
    const [id, setId] = useState<Id>(() => screens.find(s => unsaved(s) || !KEYS[s].every(f.isAnswered)) ?? 'done');
    const [justSaved, setJustSaved] = useState(false);
    const at = screens.indexOf(id);
    const go = (to: Id, savedNow = false) => { setId(to); setJustSaved(savedNow); window.scrollTo(0, 0); };
    const next = () => {
        const following = screens[at + 1] ?? 'done';
        // The quote is saved with the person's name, so it's never stored without having asked
        const waitForName = id === 'quote' && f.draft.quote.text.trim();
        if (!waitForName) f.save(...KEYS[id]);
        go(following, !waitForName);
    };
    return <Box sx={{ maxWidth: 1080, mx: 'auto', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '3fr 2fr' }, gap: { xs: 5, md: 8 }, alignItems: 'start' }}>
        <Stack gap={3}>
            {id !== 'done' && <LinearProgress variant='determinate' aria-label='Progress through the form' value={100 * at / screens.length} sx={{ height: 6 }} />}
            {id === 'org' && <Typography sx={{ fontSize: 18 }}>Thanks for running “{f.title}” on BetterVoting!</Typography>}
            {justSaved && <SavedMark />}
            <Restored f={f} />
            {id === 'org' && <><H>{ORG_QUESTION}</H><OrgChoice f={f} />{!f.restored && <EmailReminder f={f} />}</>}
            {id === 'details' && <><H>What should we show?</H><OrgDetails f={f} /></>}
            {id === 'quote' && <><H>{QUOTE_TITLE}</H><SavedQuotes f={f} onEdit={() => undefined} /><Typography>{QUOTE_QUESTION}</Typography><QuoteConsent /><QuoteText f={f} /></>}
            {id === 'person' && <><H>Who should we credit?</H><QuotePerson f={f} /></>}
            {id === 'sharing' && <><H>What can we share about this election?</H><Sharing f={f} /></>}
            {id === 'case' && <><H>{CASE_QUESTION}</H><CaseStudy f={f} /></>}
            {id === 'feedback' && <><H>{f.draft.org === 'no' ? 'What could we have done better?' : 'Anything we could do better?'}</H><FeedbackBox f={f} heading={false} /></>}
            {id === 'done' && <><H>Thank you!</H><Typography>{COME_BACK}</Typography><Box>
                {([['org', 'Change your organization'], ['sharing', 'Change what we share about the election'], ['quote', f.saved.quotes.length ? 'Change, add or delete quotes' : 'Add a quote'], ['case', 'Change your case study answer'], ['feedback', 'Change your private feedback']] as [Id, string][]).map(([to, label]) =>
                    <Button key={to} sx={{ textTransform: 'none', display: 'block', fontSize: 16 }} onClick={() => go(to)}>{label}</Button>)}</Box></>}
            {id !== 'done' && <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                {at > 0 ? <SecondaryButton onClick={() => go(screens[at - 1])}>Back</SecondaryButton> : <span />}
                <PrimaryButton sx={{ px: 5 }} onClick={next}>{id === 'feedback' ? 'Save and finish' : 'Next'}</PrimaryButton>
            </Box>}
        </Stack>
        <Preview f={f} />
    </Box>;
};
