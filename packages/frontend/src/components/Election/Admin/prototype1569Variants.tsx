// PROTOTYPE (#1569). Throwaway: see prototype1569PayAtFinalize.tsx.
// Three structurally different takes on the itemized cost component and its confirmation.
//   A  Receipt table: a table of line items + total; own Dialog that embeds the same table.
//   B  Plain sentence: prose cost summary, Finalize button carries the price; the confirmation
//      is useConfirm extended with a `content` slot (answers "extend useConfirm?").
//   C  Voter meter: a bar of the roll against free / paid / to-buy blocks; own two-step Dialog
//      (review what finalizing locks → pay), reusing the meter.
import React, { useState } from 'react';
import { Box, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Step, StepLabel, Stepper,
    Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { PAYMENT_DISCLAIMER } from '@equal-vote/star-vote-shared/domain_model/ProductCatalog';
import { pricingConfig } from '@equal-vote/star-vote-shared/config';
import { PrimaryButton, SecondaryButton } from '~/components/styles';
import { CheckoutRequest, Itemization, lineTotal, money, productFor } from './prototype1569PayAtFinalize';

const { FREE_TIER_LIMIT, BLOCK_SIZE } = pricingConfig;
const FINALIZE_WARNING = "Once finalized you won't be able to edit your election.";

const heading = (req: CheckoutRequest) => req.from === 'finalize'
    ? 'Finalize election'
    : `Adding ${req.itemization.uploadCount} voters needs a higher voter limit`;
const proceedLabel = (it: Itemization) => `Proceed to Stripe (${money(it.total)})`;

export interface VariantImpl {
    Section: (props: { itemization: Itemization; inDialog?: boolean }) => React.ReactElement;
    Dialog?: (props: { req: CheckoutRequest; onClose: (ok: boolean) => void }) => React.ReactElement;
    confirmWithUseConfirm?: (req: CheckoutRequest) => { title: string; message: string; content: React.ReactElement; submit: string };
    finalizeLabel?: (it: Itemization) => string | undefined;
}

// ======================= A: Receipt table =======================

function SectionA({ itemization: it, inDialog }: { itemization: Itemization; inDialog?: boolean }) {
    const alreadyPaid = it.entitlements.voter_limit - FREE_TIER_LIMIT;
    return <Box sx={{ border: inDialog ? 0 : 1, borderColor: 'divider', borderRadius: 1, p: inDialog ? 0 : 2 }}>
        {!inDialog && <Typography variant='h6'>Cost to finalize</Typography>}
        <Typography variant='body2' color='text.secondary'>{it.rollCount} voters on your list</Typography>
        <Table size='small'>
            <TableHead><TableRow>
                <TableCell>Item</TableCell><TableCell align='right'>Qty</TableCell><TableCell align='right'>Amount</TableCell>
            </TableRow></TableHead>
            <TableBody>
                <TableRow>
                    <TableCell>Free tier (first {FREE_TIER_LIMIT} voters)</TableCell><TableCell /><TableCell align='right'>Free</TableCell>
                </TableRow>
                {alreadyPaid > 0 && <TableRow>
                    <TableCell>Already paid ({alreadyPaid} voters)</TableCell><TableCell /><TableCell align='right'>Paid</TableCell>
                </TableRow>}
                {it.lines.map(l => {
                    const p = productFor(l);
                    const added = l.quantity * l.unit_entitlement;
                    return <TableRow key={l.entitlement_type}>
                        <TableCell>
                            {p.name}
                            <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
                                {p.describeChange(it.entitlements[l.entitlement_type], it.entitlements[l.entitlement_type] + added)} · {money(l.unit_amount)} per {l.unit_entitlement}
                            </Typography>
                        </TableCell>
                        <TableCell align='right'>{l.quantity}</TableCell>
                        <TableCell align='right'>{money(lineTotal(l))}</TableCell>
                    </TableRow>;
                })}
                <TableRow>
                    <TableCell colSpan={2}><b>Total</b></TableCell>
                    <TableCell align='right'><b>{it.total === 0 ? 'Free' : money(it.total)}</b></TableCell>
                </TableRow>
            </TableBody>
        </Table>
        {it.total > 0 && <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>{PAYMENT_DISCLAIMER}</Typography>}
    </Box>;
}

function DialogA({ req, onClose }: { req: CheckoutRequest; onClose: (ok: boolean) => void }) {
    return <Dialog open fullWidth maxWidth='sm' onClose={() => onClose(false)}>
        <DialogTitle>{heading(req)}</DialogTitle>
        <DialogContent>
            {req.from === 'finalize' && <Typography sx={{ mb: 2 }}>{FINALIZE_WARNING}</Typography>}
            {req.from === 'voters' && <Typography sx={{ mb: 2 }}>
                Your voters will not be added yet. After paying, you&apos;ll come back here to re-submit your list.
            </Typography>}
            <SectionA itemization={req.itemization} inDialog />
        </DialogContent>
        <DialogActions>
            <SecondaryButton fullWidth={false} onClick={() => onClose(false)}>Cancel</SecondaryButton>
            <PrimaryButton fullWidth={false} onClick={() => onClose(true)}>{proceedLabel(req.itemization)}</PrimaryButton>
        </DialogActions>
    </Dialog>;
}

// ======================= B: Plain sentence (OpaVote-like) =======================

function SectionB({ itemization: it, inDialog }: { itemization: Itemization; inDialog?: boolean }) {
    return <Box sx={{ textAlign: inDialog ? 'left' : 'center' }}>
        {it.total === 0
            ? <Typography>Your {it.rollCount} voters are covered by your voter limit ({it.entitlements.voter_limit}). Finalizing is <b>free</b>.</Typography>
            : <>
                <Typography>
                    Your election has <b>{it.rollCount} voters</b>. Your current limit covers {it.entitlements.voter_limit}.
                </Typography>
                {it.lines.map(l => <Typography key={l.entitlement_type}>
                    {productFor(l).name}: {l.quantity} × {l.unit_entitlement} voters at {money(l.unit_amount)} = <b>{money(lineTotal(l))}</b>
                </Typography>)}
                <Typography variant={inDialog ? 'h6' : 'h5'} sx={{ mt: 1 }}>We will charge {money(it.total)}.</Typography>
                <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>{PAYMENT_DISCLAIMER}</Typography>
            </>}
    </Box>;
}

const confirmB: VariantImpl['confirmWithUseConfirm'] = req => ({
    title: heading(req),
    message: req.from === 'finalize'
        ? `${FINALIZE_WARNING} Did you double check that everything is correct?`
        : "Your voters won't be added yet. After paying, re-submit your list.",
    content: <Box sx={{ mt: 2 }}><SectionB itemization={req.itemization} inDialog /></Box>,
    submit: proceedLabel(req.itemization),
});

// ======================= C: Voter meter =======================

function SectionC({ itemization: it, inDialog }: { itemization: Itemization; inDialog?: boolean }) {
    const limit = it.entitlements.voter_limit;
    const toBuy = it.lines.reduce((s, l) => s + l.quantity * l.unit_entitlement, 0);
    const scale = Math.max(it.rollCount, limit + toBuy, 1);
    const pct = (n: number) => `${(100 * n) / scale}%`;
    const paid = limit - FREE_TIER_LIMIT;
    const blocks = Math.round(toBuy / BLOCK_SIZE);
    return <Box sx={{ p: inDialog ? 0 : 2, border: inDialog ? 0 : 1, borderColor: 'divider', borderRadius: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1 }}>
            <Typography variant='subtitle1'><b>{it.rollCount}</b> voters</Typography>
            <Chip color={it.total ? 'warning' : 'success'} label={it.total ? `${money(it.total)} to finalize` : 'Free'} />
        </Box>
        <Box sx={{ position: 'relative', height: 28, display: 'flex', borderRadius: 1, overflow: 'hidden', bgcolor: 'grey.200' }}>
            <Box sx={{ width: pct(FREE_TIER_LIMIT), bgcolor: 'success.light' }} title='Free tier' />
            {paid > 0 && <Box sx={{ width: pct(paid), bgcolor: 'info.light' }} title='Already paid' />}
            {Array.from({ length: blocks }).map((_, i) => <Box key={i} sx={{ width: pct(BLOCK_SIZE), bgcolor: 'warning.light',
                borderLeft: '2px solid white', fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {blocks <= 12 ? `+${BLOCK_SIZE}` : ''}
            </Box>)}
            <Box sx={{ position: 'absolute', top: 0, bottom: 0, left: pct(it.rollCount), width: 3, bgcolor: 'text.primary' }} title='Your voters' />
        </Box>
        <Box sx={{ display: 'flex', gap: 2, mt: 1, flexWrap: 'wrap', fontSize: 12 }}>
            <span>■ <span style={{ color: '#81c784' }}>Free: {FREE_TIER_LIMIT}</span></span>
            {paid > 0 && <span>■ <span style={{ color: '#4fc3f7' }}>Paid: {paid}</span></span>}
            {it.lines.map(l => <span key={l.entitlement_type}>■ <span style={{ color: '#ffb74d' }}>
                {productFor(l).name}: {l.quantity} × {money(l.unit_amount)} = {money(lineTotal(l))}</span></span>)}
            <span>▮ your voters</span>
        </Box>
        {it.total > 0 && <Typography variant='caption' color='text.secondary' sx={{ mt: 1 }}>{PAYMENT_DISCLAIMER}</Typography>}
    </Box>;
}

function DialogC({ req, onClose }: { req: CheckoutRequest; onClose: (ok: boolean) => void }) {
    const steps = req.from === 'finalize' ? ['Review', 'Pay'] : ['Pay'];
    const [step, setStep] = useState(0);
    const reviewing = steps[step] === 'Review';
    return <Dialog open fullWidth maxWidth='sm' onClose={() => onClose(false)}>
        <DialogTitle>{heading(req)}</DialogTitle>
        <DialogContent>
            {steps.length > 1 && <Stepper activeStep={step} sx={{ mb: 2 }}>{steps.map(s => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}</Stepper>}
            {reviewing
                ? <Box component='ul' sx={{ pl: 2 }}>
                    <li>{FINALIZE_WARNING}</li>
                    <li>Ballot, candidates and settings are locked.</li>
                    <li>You can still add voters later. If that goes over your limit you&apos;ll be asked to pay for the difference.</li>
                </Box>
                : <>
                    {req.from === 'voters' && <Typography sx={{ mb: 2 }}>Your voters won&apos;t be added yet. After paying, re-submit your list.</Typography>}
                    <SectionC itemization={req.itemization} inDialog />
                </>}
        </DialogContent>
        <DialogActions>
            <SecondaryButton fullWidth={false} onClick={() => step === 0 ? onClose(false) : setStep(step - 1)}>{step === 0 ? 'Cancel' : 'Back'}</SecondaryButton>
            {reviewing
                ? <PrimaryButton fullWidth={false} onClick={() => setStep(step + 1)}>Looks right</PrimaryButton>
                : <PrimaryButton fullWidth={false} onClick={() => onClose(true)}>{proceedLabel(req.itemization)}</PrimaryButton>}
        </DialogActions>
    </Dialog>;
}

// ======================= registry =======================

export const VARIANTS = { A: 'Receipt table', B: 'Plain sentence (useConfirm)', C: 'Voter meter + steps' } as const;
export type VariantKey = keyof typeof VARIANTS;

export const variantComponents: Record<VariantKey, VariantImpl> = {
    A: { Section: SectionA, Dialog: DialogA },
    B: { Section: SectionB, confirmWithUseConfirm: confirmB, finalizeLabel: it => it.total > 0 ? `Finalize & pay ${money(it.total)}` : undefined },
    C: { Section: SectionC, Dialog: DialogC },
};
