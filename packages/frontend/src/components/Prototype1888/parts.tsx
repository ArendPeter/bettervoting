/* eslint-disable react/no-unescaped-entities */
// PROTOTYPE for issue #1888. Questions and consent wording, shared so the variants differ only in structure.
import { useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Link, Radio, RadioGroup, FormControlLabel, TextField, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { SECONDARY_INDENT, SwitchSetting } from '~/components/util';
import { F, Org, Quote, blankQuote } from './store';

const small = { fontSize: 15, color: 'text.secondary' };
export const Note = ({ children, sx = {} }: { children: React.ReactNode; sx?: object }) => <Typography sx={{ ...small, ...sx }}>{children}</Typography>;
export const H = ({ children }: { children: React.ReactNode }) => <Typography component='h2' sx={{ fontSize: 24, fontWeight: 700, lineHeight: 1.25 }}>{children}</Typography>;
export const Stack = ({ children, gap = 2 }: { children: React.ReactNode; gap?: number }) => <Box sx={{ display: 'flex', flexDirection: 'column', gap }}>{children}</Box>;

export const SavedMark = ({ children = 'Progress saved' }: { children?: React.ReactNode }) =>
    <Box role='status' sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: '#2e6b1f', fontSize: 15, fontWeight: 600 }}><CheckCircleIcon sx={{ fontSize: 19 }} />{children}</Box>;

export const ORG_QUESTION = "Can we show your organization's name and logo, and say it trusts BetterVoting?";
export const WHERE = 'on BetterVoting and Equal Vote Coalition websites, on social media, in presentations and in case studies';

export const OrgChoice = ({ f }: { f: F }) => <Box>
    <RadioGroup row aria-label={ORG_QUESTION} value={f.draft.org ?? ''} onChange={e => f.set({ org: e.target.value as Org })}>
        <FormControlLabel value='yes' control={<Radio />} label='Yes' />
        <FormControlLabel value='no' control={<Radio />} label='No' />
    </RadioGroup>
    <Note sx={{ mt: 1 }}>If you say yes, they may appear {WHERE}.</Note>
    {f.saved.org === 'yes' && f.draft.org !== 'yes' && <Alert severity='info' sx={{ mt: 1.5 }}>
        When you press {f.action}, we'll take your organization's name and logo off our pages{f.saved.quotes.length > 0 && ', including from your quotes'}.
    </Alert>}
</Box>;

// The one thing people arriving from the email are most likely to miss
export const EmailReminder = ({ f }: { f: F }) => f.emailClick && f.draft.org === f.emailClick && f.saved.org !== f.draft.org
    ? <Alert severity='warning' icon={false} sx={{ fontSize: 16 }}>You chose <b>{f.emailClick === 'yes' ? 'Yes' : 'No'}</b> in the email. Press {f.action} to save it.</Alert> : null;

export const Restored = ({ f }: { f: F }) => f.restored && f.anyUnsaved
    ? <Alert severity='warning'>We kept what you typed last time in this browser, but it isn't saved yet. Press {f.action} to save it.</Alert> : null;

export const ImagePick = ({ label, value, onChange, round }: { label: string; value: string; onChange: (v: string) => void; round?: boolean }) =>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {value && <Box component='img' src={value} alt='' sx={{ height: 64, width: round ? 64 : 'auto', maxWidth: 200, borderRadius: round ? '50%' : 0, objectFit: round ? 'cover' : 'contain' }} />}
        <Button component='label' variant='outlined' sx={{ textTransform: 'none' }}>
            {value ? `Replace ${label}` : `Add ${label}`}
            <input hidden type='file' accept='image/*' onChange={e => { const x = e.target.files?.[0]; if (x) onChange(URL.createObjectURL(x)); }} />
        </Button>
        {value && <Button sx={{ textTransform: 'none' }} onClick={() => onChange('')}>Remove</Button>}
    </Box>;

// Click the circle to add or change an image. Photos fill the circle; logos are shown whole, since a circle would crop wide ones.
export const ImageCircle = ({ kind, value, onChange, size = 88 }: { kind: 'logo' | 'photo'; value: string; onChange: (v: string) => void; size?: number }) => <Box sx={{ textAlign: 'center', flexShrink: 0, width: size }}>
    <Box component='label' sx={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', position: 'relative', color: 'text.secondary', fontSize: 14, lineHeight: 1.2, overflow: 'hidden',
        ...(value && kind === 'logo' ? {} : { borderRadius: '50%' }), ...(value ? {} : { border: '2px dashed #888', bgcolor: '#f3f6f7' }), '&:hover': { bgcolor: '#e6ecee' }, '&:focus-within': { outline: '3px solid #02627C', outlineOffset: 2 } }}>
        {value ? <Box component='img' src={value} alt={`Your ${kind}`} sx={kind === 'logo' ? { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' } : { width: '100%', height: '100%', objectFit: 'cover' }} /> : <>Add<br />{kind}</>}
        <Box component='input' type='file' accept='image/*' aria-label={`${value ? 'Replace' : 'Add'} ${kind}`} sx={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => { const x = e.target.files?.[0]; if (x) onChange(URL.createObjectURL(x)); }} />
    </Box>
    {value && <Button size='small' sx={{ textTransform: 'none', minWidth: 0 }} onClick={() => onChange('')}>Remove</Button>}
</Box>;
export const OrgDetails = ({ f, size }: { f: F; size?: number }) => <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
    <ImageCircle kind='logo' size={size} value={f.draft.logo} onChange={logo => f.set({ logo })} />
    <TextField label='Organization name' value={f.draft.orgName} onChange={e => f.set({ orgName: e.target.value })} fullWidth />
</Box>;

export const FeedbackBox = ({ f, heading = true }: { f: F; heading?: boolean }) => <Box>
    {heading && <Typography sx={{ fontWeight: 600, mb: 0.5 }}>{f.draft.org === 'no' ? 'What could we have done better?' : 'Anything we could do better?'}</Typography>}
    <TextField multiline minRows={3} fullWidth value={f.draft.feedback} onChange={e => f.set({ feedback: e.target.value })} slotProps={{ htmlInput: { 'aria-label': 'Private feedback' } }} />
    <Note sx={{ mt: 0.5 }}>Private. Only the BetterVoting team sees this.</Note>
</Box>;

export const QUOTE_TITLE = 'Optional Quote';
export const QUOTE_QUESTION = 'What would you tell someone thinking about using BetterVoting?';
export const QuoteConsent = () => <Note>If you share a quote, we may publish it with your name, title and photo {WHERE}. Leave it blank to skip.</Note>;
export const setQ = (f: F, p: Partial<Quote>) => f.set({ quote: { ...f.draft.quote, ...p } });
export const QuoteText = ({ f }: { f: F }) => <TextField label='Your quote' multiline minRows={4} fullWidth value={f.draft.quote.text} onChange={e => setQ(f, { text: e.target.value })} />;
export const QuotePerson = ({ f }: { f: F }) => <Stack>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
        <TextField label='Your name' value={f.draft.quote.name} onChange={e => setQ(f, { name: e.target.value })} />
        <TextField label='Your title (optional)' value={f.draft.quote.title} onChange={e => setQ(f, { title: e.target.value })} />
    </Box>
    <ImagePick label='photo of you' round value={f.draft.quote.photo} onChange={photo => setQ(f, { photo })} />
</Stack>;

export const SavedQuotes = ({ f, onEdit }: { f: F; onEdit: () => void }) => {
    const [deleting, setDeleting] = useState<Quote | null>(null);
    return <Box>
        {f.saved.quotes.map(q => <Box key={q.id} sx={{ py: 1.5, borderBottom: '1px solid #ddd' }}>
            <Typography>“{q.text}”</Typography>
            <Note>{[q.name || 'No name given', q.title].filter(Boolean).join(', ')}</Note>
            <Button size='small' sx={{ textTransform: 'none', ml: -0.5 }} onClick={() => { f.set({ quote: q }); onEdit(); }}>Edit</Button>
            <Button size='small' color='error' sx={{ textTransform: 'none' }} onClick={() => setDeleting(q)}>Delete</Button>
        </Box>)}
        <Dialog open={!!deleting} onClose={() => setDeleting(null)}>
            <DialogTitle>Delete this quote?</DialogTitle>
            <DialogContent>It comes off our pages right away, and we'll stop using it anywhere else.</DialogContent>
            <DialogActions>
                <Button onClick={() => setDeleting(null)}>Keep it</Button>
                <Button color='error' onClick={() => { f.deleteQuote(deleting!.id); setDeleting(null); }}>Delete quote</Button>
            </DialogActions>
        </Dialog>
    </Box>;
};

// Saved quotes, plus the fields for a new one or the one being edited
export const QuoteStep = ({ f }: { f: F }) => {
    const [writing, setWriting] = useState(f.saved.quotes.length === 0 || f.quoteChanged());
    const showFields = writing || f.saved.quotes.length === 0;
    return <Stack>
        <SavedQuotes f={f} onEdit={() => setWriting(true)} />
        {showFields ? <><Typography>{QUOTE_QUESTION}</Typography><QuoteConsent /><QuoteText f={f} /><QuotePerson f={f} /></>
            : <Button variant='outlined' sx={{ textTransform: 'none', alignSelf: 'flex-start' }} onClick={() => { f.set({ quote: blankQuote }); setWriting(true); }}>Add another quote</Button>}
    </Stack>;
};

export const Sharing = ({ f }: { f: F }) => {
    const [more, setMore] = useState(false);
    return <Box>
        <SwitchSetting label='Share basic information' toggled={f.draft.basic} onToggle={basic => f.set({ basic, dataset: basic && f.draft.dataset })} />
        <Note sx={{ maxWidth: 480 }}>We can publicly mention its title, number of voters and voting methods.</Note>
        <Box sx={{ ml: SECONDARY_INDENT, mt: 2 }}>
            <SwitchSetting label='Add its ballots to our public dataset' toggled={f.draft.basic && f.draft.dataset} disabled={!f.draft.basic} onToggle={dataset => f.set({ dataset })} />
            <Note sx={{ maxWidth: 480 }}>
                Anyone can download the anonymized ballots.{' '}
                <Link component='button' type='button' sx={{ fontSize: 15, verticalAlign: 'baseline' }} aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Show less' : 'Learn more'}</Link>
            </Note>
            {more && <Note sx={{ maxWidth: 480, mt: 1 }}>Voters' emails and IDs are left out, but names that voters wrote in are included. You can turn this off later and we'll remove the election right away, but we can't take back copies people have already downloaded.</Note>}
        </Box>
        {!f.resultsPublic && <Alert severity='info' sx={{ mt: 2 }}>This election's results are private. Nothing here is shared unless you make them public.</Alert>}
    </Box>;
};

export const CASE_QUESTION = 'Would you be open to a case study about your election?';
export const CaseStudy = ({ f }: { f: F }) => <Box>
    <RadioGroup row aria-label={CASE_QUESTION} value={f.draft.caseStudy ?? ''} onChange={e => f.set({ caseStudy: e.target.value as 'yes' | 'no' })}>
        <FormControlLabel value='yes' control={<Radio />} label='Yes' />
        <FormControlLabel value='no' control={<Radio />} label='No' />
    </RadioGroup>
    <Note>If yes, someone from our team will email you about it.</Note>
</Box>;

// One-line summaries of what is saved, for coming back later
export const orgSummary = ({ saved: s }: F) => s.org === 'yes' ? `Yes, you can show ${s.orgName || 'our name'}${s.logo ? ' and our logo' : ' (no logo added)'}`
    : s.org === 'no' ? "No, don't show our name or logo" : 'Not answered';
export const quoteSummary = ({ saved: s }: F) => s.quotes.length === 0 ? 'No quote' : s.quotes.length === 1 ? `“${s.quotes[0].text}”` : `${s.quotes.length} quotes`;
export const sharingSummary = (f: F) => !f.isAnswered('basic') ? 'Not answered. Nothing is shared.' : !f.saved.basic ? 'Not shared' : f.saved.dataset ? 'Basic information and ballots shared' : 'Basic information shared, ballots not shared';
export const caseSummary = ({ saved: s }: F) => s.caseStudy === 'yes' ? 'Open to a case study' : s.caseStudy === 'no' ? 'No case study' : 'Case study not answered';
export const COME_BACK = 'You can change or remove any of this later with the link in your email.';
