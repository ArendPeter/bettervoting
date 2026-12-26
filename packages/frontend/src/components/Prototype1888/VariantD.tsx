/* eslint-disable react/no-unescaped-entities */
// PROTOTYPE #1888, variant D: everything on one scrolling page with a single Save at the end.
// Each section says why it matters, then exactly what they'd be agreeing to.
// Save is only at the end, not pinned to the screen: the two sharing switches start on, so nobody
// should be able to save them without having scrolled past them.
import { useState } from 'react';
import { Box, Button, FormControlLabel, Link, Radio, RadioGroup, TextField, Typography } from '@mui/material';
import { PrimaryButton, Tip } from '~/components/styles';
import { SECONDARY_INDENT, SwitchSetting } from '~/components/util';
import { F, blankQuote } from './store';
import { COME_BACK, ImageCircle, Note, OrgDetails, Restored, SavedMark, SavedQuotes, Stack, setQ } from './parts';

const CIRCLE = 72;
const Title = ({ children }: { children: React.ReactNode }) => <Typography component='h2' sx={{ fontSize: 20, fontWeight: 700, lineHeight: 1.3 }}>{children}</Typography>;
const Why = ({ children }: { children: React.ReactNode }) => <Typography sx={{ fontSize: 16 }}>{children}</Typography>;

// Opens in a new tab so nobody loses what they've typed
const Example = ({ to, children }: { to: string; children: React.ReactNode }) => <Link href={to} target='_blank' rel='noreferrer'>{children}</Link>;

const YesNo = ({ label, value, onChange }: { label: string; value: 'yes' | 'no' | null; onChange: (v: 'yes' | 'no') => void }) =>
    <RadioGroup row aria-label={label} value={value ?? ''} onChange={e => onChange(e.target.value as 'yes' | 'no')} sx={{ flexWrap: 'nowrap', flexShrink: 0 }}>
        <FormControlLabel value='yes' control={<Radio />} label='Yes' />
        <FormControlLabel value='no' control={<Radio />} label='No' sx={{ mr: 0 }} />
    </RadioGroup>;

const Organization = ({ f }: { f: F }) => <Stack gap={1}>
    <Title>Display your logo?</Title>
    <Note>If yes, we may show your organization's name and logo, and say it trusts BetterVoting, on BetterVoting and Equal Vote Coalition websites, social media, presentations and case studies. <Example to='/logos'>See our logos page</Example></Note>
    <YesNo label='Show your organization' value={f.draft.org} onChange={org => f.set({ org })} />
    {f.draft.org === 'yes' && <OrgDetails f={f} size={CIRCLE} />}
    {f.saved.org === 'yes' && f.draft.org === 'no' && <Note>When you save, your organization's name and logo come off our pages{f.saved.quotes.length > 0 && ', including from your quotes'}.</Note>}
</Stack>;

// The settings page switch, but on the left with its label right beside it
const switchOnLeft = { '& .MuiFormControlLabel-root': { width: 'auto', flexDirection: 'row', justifyContent: 'flex-start', gap: 1.5, py: 0 }, '& .MuiFormControlLabel-label': { fontWeight: 600 } };
const Election = ({ f }: { f: F }) => {
    const under = { ml: '54px' }; // lines up with the label: 42px switch + 12px gap
    return <Stack gap={1}>
        <Title>Share your election</Title>
        <Why>Real elections show other groups what's possible, and let researchers, including the <Example to='https://mathematics-democracy-institute.org/'>Institute for Mathematics and Democracy</Example>, study how voting methods work in practice.</Why>
        <Note>Whatever you leave on can be shared publicly for “{f.title}”.</Note>
        {!f.resultsPublic && <Note sx={{ fontWeight: 600 }}>Its results are private, so nothing here is shared unless you make them public.</Note>}
        <Box sx={{ ...switchOnLeft, mt: 1 }}>
            <SwitchSetting label='Basic information' toggled={f.draft.basic} onToggle={basic => f.set({ basic, dataset: basic && f.draft.dataset })} />
            <Note sx={under}>Title, number of voters and voting methods</Note>
            <Box sx={{ ml: SECONDARY_INDENT, mt: 2 }}>
                <SwitchSetting label='Anonymized ballots' toggled={f.draft.basic && f.draft.dataset} disabled={!f.draft.basic} onToggle={dataset => f.set({ dataset })} />
                <Note sx={under}>Researchers may access them from our <Example to='/dataset'>public dataset</Example>
                    <Tip content={{ title: 'Anonymized ballots', description: 'Ballot data redacted to protect voter identity. Candidate names are still included.' }} /></Note>
            </Box>
        </Box>
    </Stack>;
};

// Laid out like the finished quote card: photo on the left, words and name on the right
const OptionalQuote = ({ f }: { f: F }) => {
    const [writing, setWriting] = useState(f.saved.quotes.length === 0 || f.quoteChanged());
    const q = f.draft.quote;
    return <Stack gap={1}>
        <Title>Quote (optional)</Title>
        <Why>What would you tell a group considering BetterVoting?</Why>
        <SavedQuotes f={f} onEdit={() => setWriting(true)} />
        {writing || f.saved.quotes.length === 0 ? <>
            <Note>Your words carry more weight than ours. We may publish them with your name, title and photo on the same websites, social media, presentations and case studies. <Example to='/quotes'>See our quotes page</Example></Note>
            <Box sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
                <ImageCircle kind='photo' size={CIRCLE} value={q.photo} onChange={photo => setQ(f, { photo })} />
                <Box sx={{ flex: 1, minWidth: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
                    <TextField label='Your quote' multiline minRows={2} value={q.text} onChange={e => setQ(f, { text: e.target.value })} sx={{ gridColumn: '1 / -1' }} />
                    <TextField size='small' label='Your name' value={q.name} onChange={e => setQ(f, { name: e.target.value })} />
                    <TextField size='small' label='Your title' value={q.title} onChange={e => setQ(f, { title: e.target.value })} />
                </Box>
            </Box>
        </> : <Button variant='outlined' sx={{ textTransform: 'none', alignSelf: 'flex-start' }} onClick={() => { f.set({ quote: blankQuote }); setWriting(true); }}>Add another quote</Button>}
    </Stack>;
};

export const VariantD = ({ f: base }: { f: F }) => {
    const f = { ...base, action: 'Save at the end of the page' };
    const [saves, setSaves] = useState(0);
    const returning = f.isAnswered('org');
    const upToDate = returning && !f.anyUnsaved;
    const save = () => {
        f.save('org', 'orgName', 'logo', 'basic', 'dataset', 'quote', 'caseStudy', 'feedback');
        setSaves(n => n + 1); window.scrollTo(0, 0);
    };
    return <Box sx={{ maxWidth: 640, mx: 'auto' }}><Stack gap={6}>
        <Stack gap={1}>
            <Typography variant='h4' component='h1'>{returning ? 'Thank you!' : 'Thanks for using BetterVoting!'}</Typography>
            {upToDate && <SavedMark>Everything is saved</SavedMark>}
            <Why>{returning ? COME_BACK : 'BetterVoting is an open source project built by volunteers. Sharing your experience for future users is the most powerful way to spread better voting methods, and support a more democratic future.'}</Why>
            <Restored f={f} />
        </Stack>
        <Organization f={f} />
        <Election f={f} />
        <OptionalQuote key={saves} f={f} />
        <Stack gap={1}>
            <Title>Be a case study?</Title>
            <Why>Your story could show a group like yours how to do this.</Why>
            <Note>If yes, someone from our team will email you. See the stories of the <Example to='https://www.starvoting.org/python'>Python Steering Council</Example> and <Example to='https://www.starvoting.org/afm99'>Musicians Union Local 99</Example>.</Note>
            <YesNo label='Open to a case study' value={f.draft.caseStudy} onChange={caseStudy => f.set({ caseStudy })} />
        </Stack>
        <Stack gap={1}>
            <Title>What could we do better?</Title>
            <TextField multiline minRows={2} fullWidth value={f.draft.feedback} onChange={e => f.set({ feedback: e.target.value })} slotProps={{ htmlInput: { 'aria-label': 'Private feedback' } }} />
            <Note>Private. Only the BetterVoting team sees this.</Note>
        </Stack>
        <Stack gap={1}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <PrimaryButton sx={{ px: 5 }} onClick={save}>Save</PrimaryButton>
                {upToDate ? <SavedMark>Saved</SavedMark> : returning && <Typography sx={{ color: '#8a4b00', fontWeight: 600 }}>You have unsaved changes</Typography>}
            </Box>
        </Stack>
    </Stack></Box>;
};
