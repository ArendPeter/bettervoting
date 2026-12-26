/* eslint-disable react/no-unescaped-entities */
// PROTOTYPE #1888, variant B: one page. Saving a section folds it into a line and opens the next one.
import { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { PrimaryButton } from '~/components/styles';
import { Answers, F } from './store';
import { CASE_QUESTION, COME_BACK, CaseStudy, EmailReminder, FeedbackBox, Note, ORG_QUESTION, OrgChoice, OrgDetails, QUOTE_TITLE, QuoteStep, Restored, SavedMark, Sharing, Stack, caseSummary, orgSummary, quoteSummary, sharingSummary } from './parts';

type Section = { title: string; keys: (keyof Answers | 'quote')[]; summary: string; body: React.ReactNode };

export const VariantB = ({ f }: { f: F }) => {
    const sections: Section[] = [
        { title: ORG_QUESTION, keys: ['org', 'orgName', 'logo'], summary: orgSummary(f), body: <>
            <OrgChoice f={f} />{f.draft.org === 'yes' && <OrgDetails f={f} />}{!f.restored && <EmailReminder f={f} />}</> },
        { title: `What can we share about “${f.title}”?`, keys: ['basic', 'dataset'], summary: sharingSummary(f), body: <Sharing f={f} /> },
        { title: QUOTE_TITLE, keys: ['quote'], summary: quoteSummary(f), body: <QuoteStep f={f} /> },
        { title: 'Anything else?', keys: ['caseStudy', 'feedback'], summary: `${caseSummary(f)}. ${f.saved.feedback ? 'Private feedback sent' : 'No private feedback'}.`, body: <>
            <Box><Typography sx={{ fontWeight: 600 }}>{CASE_QUESTION}</Typography><CaseStudy f={f} /></Box><FeedbackBox f={f} /></> },
    ];
    const isDone = (s: Section) => s.keys.every(f.isAnswered);
    const unsaved = (s: Section) => s.keys.some(k => k === 'quote' ? f.quoteChanged() : f.changed(k));
    const firstOpen = () => {
        const i = sections.findIndex(s => !isDone(s) || unsaved(s));
        return i;
    };
    const [open, setOpen] = useState(firstOpen);
    const next = (i: number) => {
        f.save(...sections[i].keys);
        const later = sections.findIndex((s, j) => j !== i && !isDone(s));
        setOpen(later);
    };
    const allDone = sections.every(isDone);
    return <Box sx={{ maxWidth: 720, mx: 'auto' }}><Stack>
        <Typography variant='h4' component='h1'>{allDone ? 'Thank you!' : 'Thanks for using BetterVoting!'}</Typography>
        <Typography>{allDone ? COME_BACK : 'Four quick questions. Answer as many as you like: each one saves when you press Next.'}</Typography>
        <Restored f={f} />
        <Box>{sections.map((s, i) => {
            const isOpen = open === i, done = isDone(s);
            return <Box key={i} sx={{ borderTop: '1px solid #ccc', py: 2.5, display: 'flex', gap: 2 }}>
                {done && !(isOpen && unsaved(s)) ? <CheckCircleIcon sx={{ color: '#2e6b1f', mt: 0.25 }} /> : <RadioButtonUncheckedIcon sx={{ color: isOpen ? 'var(--brand-pop)' : '#999', mt: 0.25 }} />}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                        <Typography component='h2' sx={{ fontWeight: 700, fontSize: isOpen ? 22 : 17, lineHeight: 1.3 }}>{s.title}</Typography>
                        {!isOpen && <Button sx={{ textTransform: 'none', flexShrink: 0, py: 0 }} onClick={() => setOpen(i)}>{done ? 'Change' : 'Answer'}</Button>}
                    </Box>
                    {!isOpen && done && <Box sx={{ mt: 0.5 }}><Note>{s.summary}</Note><SavedMark>Saved</SavedMark></Box>}
                    {!isOpen && unsaved(s) && <Note sx={{ color: '#8a4b00', fontWeight: 600 }}>You have changes here that aren't saved</Note>}
                    {isOpen && <Box sx={{ mt: 2 }}><Stack>{s.body}<Box><PrimaryButton sx={{ px: 5 }} onClick={() => next(i)}>{i === 3 ? 'Save and finish' : 'Next'}</PrimaryButton></Box></Stack></Box>}
                </Box>
            </Box>;
        })}</Box>
    </Stack></Box>;
};
