// PROTOTYPE #1888, variant A: four steps, one per screen. Coming back opens a summary.
import { useState } from 'react';
import { Box, Button, Step, StepButton, Stepper, Typography } from '@mui/material';
import { PrimaryButton, SecondaryButton } from '~/components/styles';
import { F } from './store';
import { CASE_QUESTION, COME_BACK, CaseStudy, EmailReminder, FeedbackBox, H, Note, ORG_QUESTION, OrgChoice, OrgDetails, QUOTE_TITLE, QuoteStep, Restored, SavedMark, Sharing, Stack, caseSummary, orgSummary, quoteSummary, sharingSummary } from './parts';

const STEPS = ['Your organization', 'Your election', 'Optional Quote', 'Last questions'];
const DONE = 4;

export const VariantA = ({ f }: { f: F }) => {
    const answered = [f.isAnswered('org'), f.isAnswered('basic'), f.isAnswered('quote'), f.isAnswered('caseStudy')];
    const emailDiffers = !!f.emailClick && f.emailClick !== f.saved.org;
    const [step, setStep] = useState(() => {
        if (!answered[0] || emailDiffers || f.changed('org', 'orgName', 'logo')) return 0;
        if (f.changed('basic', 'dataset')) return 1;
        if (f.quoteChanged()) return 2;
        return f.changed('caseStudy', 'feedback') ? 3 : DONE;
    });
    const [justSaved, setJustSaved] = useState(false);
    const go = (n: number, savedNow = false) => { setStep(n); setJustSaved(savedNow); window.scrollTo(0, 0); };
    const next = () => {
        if (step === 0) f.save('org', 'orgName', 'logo');
        if (step === 1) f.save('basic', 'dataset');
        if (step === 2) f.save('quote');
        if (step === 3) f.save('caseStudy', 'feedback');
        go(step + 1, true);
    };

    if (step === DONE) return <Box sx={{ maxWidth: 640, mx: 'auto' }}><Stack>
        <Typography variant='h4' component='h1'>Thank you!</Typography>
        {justSaved && <SavedMark>Everything is saved</SavedMark>}
        <Typography>{COME_BACK}</Typography>
        {[orgSummary(f), sharingSummary(f), quoteSummary(f), `${caseSummary(f)}. ${f.saved.feedback ? 'Private feedback sent' : 'No private feedback'}.`].map((text, i) => <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, borderTop: '1px solid #ccc', pt: 2 }}>
            <Box><Typography sx={{ fontWeight: 700 }}>{STEPS[i]}</Typography><Note>{answered[i] ? text : 'Not answered yet'}</Note></Box>
            <Button sx={{ textTransform: 'none', flexShrink: 0 }} onClick={() => go(i)}>{answered[i] ? 'Change' : 'Answer'}</Button>
        </Box>)}
    </Stack></Box>;

    return <Box sx={{ maxWidth: 640, mx: 'auto' }}><Stack gap={3}>
        {step === 0 && <Box>
            <Typography variant='h4' component='h1'>Thanks for using BetterVoting!</Typography>
            <Typography sx={{ mt: 1 }}>Four short steps about “{f.title}”. Everything is optional, and Next saves each step.</Typography>
        </Box>}
        <Stepper nonLinear activeStep={step} alternativeLabel>
            {STEPS.map((s, i) => <Step key={s} completed={answered[i]}><StepButton disabled={!answered[i] && i !== step} onClick={() => go(i)}>{s}</StepButton></Step>)}
        </Stepper>
        {justSaved && <SavedMark />}
        <Restored f={f} />
        {step === 0 && <><H>{ORG_QUESTION}</H><OrgChoice f={f} />{f.draft.org === 'yes' && <OrgDetails f={f} />}</>}
        {step === 1 && <><H>What can we share about “{f.title}”?</H><Sharing f={f} /></>}
        {step === 2 && <><H>{QUOTE_TITLE}</H><QuoteStep f={f} /></>}
        {step === 3 && <><Box><H>{CASE_QUESTION}</H><CaseStudy f={f} /></Box><FeedbackBox f={f} /></>}
        {step === 0 && !f.restored && <EmailReminder f={f} />}
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            {step > 0 ? <SecondaryButton onClick={() => go(step - 1)}>Back</SecondaryButton> : <span />}
            <PrimaryButton sx={{ px: 5 }} onClick={next}>{step === 3 ? 'Save and finish' : 'Next'}</PrimaryButton>
        </Box>
    </Stack></Box>;
};
