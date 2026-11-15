// PROTOTYPE (#1569). Throwaway: see prototype1569PayAtFinalize.tsx.
// Round 2: the receipt table (A) won. A is the baseline with review feedback applied; B–D build on
// it and explore the two open questions: how to style the header row, and where the
// "N voters on your list" context and the service-fee disclaimer should sit.
//   A  Baseline: as reviewed (Quantity spelled out, "Cost to Finalize <Poll>").
//   B  Shaded header; voter count right-aligned on the title line; disclaimer as a footnote on Total*.
//   C  Context rows: voter count and free tier are rows in the table; underlined header; disclaimer
//      behind an info icon next to Total.
//   D  Invoice: solid header bar, unit-price column, voter count in an info strip above, total
//      callout with the disclaimer beneath it.
// Only the owed case renders these. "No cost" and the dialogs are shared (see the provider).
import React from 'react';
import { Box, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { PAYMENT_DISCLAIMER } from '@equal-vote/star-vote-shared/domain_model/ProductCatalog';
import { pricingConfig } from '@equal-vote/star-vote-shared/config';
import { fmt, Itemization, lineTotal, money, productFor } from './prototype1569PayAtFinalize';

const { FREE_TIER_LIMIT } = pricingConfig;

export interface SectionProps {
    itemization: Itemization;
    title: string; // "Cost to Finalize Poll"
    inDialog?: boolean; // the over-limit upload dialog: it has its own title
}
export interface VariantImpl { Section: (props: SectionProps) => React.ReactElement }

const Frame = ({ inDialog, children }: { inDialog?: boolean; children: React.ReactNode }) =>
    <Box sx={inDialog ? {} : { border: 1, borderColor: 'divider', borderRadius: 1, p: 2 }}>{children}</Box>;

const alreadyPaid = (it: Itemization) => it.entitlements.voter_limit - FREE_TIER_LIMIT;
// "From 100 to 25,700": the item name already says what changes. (The catalog's describeChange
// stays as is for Stripe's checkout summary.)
const change = (it: Itemization, l: Itemization['lines'][number]) => {
    const from = it.entitlements[l.entitlement_type];
    return `From ${fmt(from)} to ${fmt(from + l.quantity * l.unit_entitlement)}`;
};

// ======================= A: baseline =======================

function SectionA({ itemization: it, title, inDialog }: SectionProps) {
    return <Frame inDialog={inDialog}>
        {!inDialog && <Typography variant='h6'>{title}</Typography>}
        <Typography variant='body2' color='text.secondary'>{fmt(it.rollCount)} voters on your list</Typography>
        <Table size='small'>
            <TableHead><TableRow>
                <TableCell>Item</TableCell><TableCell align='right'>Quantity</TableCell><TableCell align='right'>Amount</TableCell>
            </TableRow></TableHead>
            <TableBody>
                <TableRow>
                    <TableCell>Free tier (first {fmt(FREE_TIER_LIMIT)} voters)</TableCell><TableCell /><TableCell align='right'>Free</TableCell>
                </TableRow>
                {alreadyPaid(it) > 0 && <TableRow>
                    <TableCell>Already paid ({fmt(alreadyPaid(it))} voters)</TableCell><TableCell /><TableCell align='right'>Paid</TableCell>
                </TableRow>}
                {it.lines.map(l => <TableRow key={l.entitlement_type}>
                    <TableCell>
                        {productFor(l).name}
                        <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
                            {change(it, l)} · {money(l.unit_amount)} per {fmt(l.unit_entitlement)}
                        </Typography>
                    </TableCell>
                    <TableCell align='right'>{fmt(l.quantity)}</TableCell>
                    <TableCell align='right'>{money(lineTotal(l))}</TableCell>
                </TableRow>)}
                <TableRow>
                    <TableCell colSpan={2}><b>Total</b></TableCell>
                    <TableCell align='right'><b>{money(it.total)}</b></TableCell>
                </TableRow>
            </TableBody>
        </Table>
        <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>{PAYMENT_DISCLAIMER}</Typography>
    </Frame>;
}

// ======================= B: shaded header, count on title line, footnote =======================

const headB = { bgcolor: 'action.hover', fontWeight: 'bold', textTransform: 'uppercase', fontSize: 12, letterSpacing: 0.5, color: 'text.secondary' };

function SectionB({ itemization: it, title, inDialog }: SectionProps) {
    return <Frame inDialog={inDialog}>
        <Box sx={{ display: 'flex', justifyContent: inDialog ? 'flex-end' : 'space-between', alignItems: 'baseline', mb: 1 }}>
            {!inDialog && <Typography variant='h6'>{title}</Typography>}
            <Typography variant='body2' color='text.secondary'>Based on <b>{fmt(it.rollCount)}</b> voters</Typography>
        </Box>
        <Table size='small'>
            <TableHead><TableRow>
                <TableCell sx={headB}>Item</TableCell><TableCell sx={headB} align='right'>Quantity</TableCell><TableCell sx={headB} align='right'>Amount</TableCell>
            </TableRow></TableHead>
            <TableBody>
                <TableRow>
                    <TableCell>Free tier (first {fmt(FREE_TIER_LIMIT)} voters)</TableCell><TableCell /><TableCell align='right'>Free</TableCell>
                </TableRow>
                {alreadyPaid(it) > 0 && <TableRow>
                    <TableCell>Already paid ({fmt(alreadyPaid(it))} voters)</TableCell><TableCell /><TableCell align='right'>Paid</TableCell>
                </TableRow>}
                {it.lines.map(l => <TableRow key={l.entitlement_type}>
                    <TableCell>
                        {productFor(l).name}
                        <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
                            {change(it, l)} · {money(l.unit_amount)} per {fmt(l.unit_entitlement)}
                        </Typography>
                    </TableCell>
                    <TableCell align='right'>{fmt(l.quantity)} × {money(l.unit_amount)}</TableCell>
                    <TableCell align='right'>{money(lineTotal(l))}</TableCell>
                </TableRow>)}
                <TableRow sx={{ '& td': { borderBottom: 0 } }}>
                    {/* No disclaimer here: Stripe's checkout page shows it (custom_text.after_submit) */}
                    <TableCell colSpan={2}><b>Total</b></TableCell>
                    <TableCell align='right'><b>{money(it.total)}</b></TableCell>
                </TableRow>
            </TableBody>
        </Table>
    </Frame>;
}

// ======================= C: context rows, underlined header, info-icon disclaimer =======================

const headC = { fontWeight: 'bold', borderBottom: 2, borderColor: 'primary.main' };
const contextRow = { '& td': { color: 'text.secondary', fontStyle: 'italic' } };

function SectionC({ itemization: it, title, inDialog }: SectionProps) {
    return <Frame inDialog={inDialog}>
        {!inDialog && <Typography variant='h6' sx={{ mb: 1 }}>{title}</Typography>}
        <Table size='small'>
            <TableHead><TableRow>
                <TableCell sx={headC}>Item</TableCell><TableCell sx={headC} align='right'>Quantity</TableCell><TableCell sx={headC} align='right'>Amount</TableCell>
            </TableRow></TableHead>
            <TableBody>
                <TableRow sx={contextRow}>
                    <TableCell>Voters on your list</TableCell><TableCell align='right'>{fmt(it.rollCount)}</TableCell><TableCell />
                </TableRow>
                <TableRow sx={contextRow}>
                    <TableCell>Free tier</TableCell><TableCell align='right'>−{fmt(FREE_TIER_LIMIT)}</TableCell><TableCell align='right'>Free</TableCell>
                </TableRow>
                {alreadyPaid(it) > 0 && <TableRow sx={contextRow}>
                    <TableCell>Already paid</TableCell><TableCell align='right'>−{fmt(alreadyPaid(it))}</TableCell><TableCell align='right'>Paid</TableCell>
                </TableRow>}
                {it.lines.map(l => <TableRow key={l.entitlement_type}>
                    <TableCell>
                        {productFor(l).name} ({money(l.unit_amount)} per {fmt(l.unit_entitlement)} voters)
                    </TableCell>
                    <TableCell align='right'>{fmt(l.quantity)}</TableCell>
                    <TableCell align='right'>{money(lineTotal(l))}</TableCell>
                </TableRow>)}
                <TableRow sx={{ '& td': { borderBottom: 0 } }}>
                    <TableCell colSpan={2}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <b>Total</b>
                            <Tooltip title={PAYMENT_DISCLAIMER}><InfoOutlinedIcon fontSize='small' color='action' /></Tooltip>
                        </Box>
                    </TableCell>
                    <TableCell align='right'><b>{money(it.total)}</b></TableCell>
                </TableRow>
            </TableBody>
        </Table>
    </Frame>;
}

// ======================= D: invoice =======================

const headD = { bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 'bold' };

function SectionD({ itemization: it, title, inDialog }: SectionProps) {
    return <Frame inDialog={inDialog}>
        {!inDialog && <Typography variant='h6' sx={{ mb: 1 }}>{title}</Typography>}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'action.hover', borderRadius: 1, px: 1.5, py: 0.75, mb: 1.5 }}>
            <InfoOutlinedIcon fontSize='small' color='action' />
            <Typography variant='body2'>
                Your list has <b>{fmt(it.rollCount)} voters</b>. Your voter limit is {fmt(it.entitlements.voter_limit)}.
            </Typography>
        </Box>
        <Table size='small' sx={{ '& thead th:first-of-type': { borderTopLeftRadius: 4 }, '& thead th:last-of-type': { borderTopRightRadius: 4 } }}>
            <TableHead><TableRow>
                <TableCell sx={headD}>Item</TableCell>
                <TableCell sx={headD} align='right'>Unit price</TableCell>
                <TableCell sx={headD} align='right'>Quantity</TableCell>
                <TableCell sx={headD} align='right'>Amount</TableCell>
            </TableRow></TableHead>
            <TableBody>
                <TableRow>
                    <TableCell>Free tier (first {fmt(FREE_TIER_LIMIT)} voters)</TableCell><TableCell /><TableCell /><TableCell align='right'>Free</TableCell>
                </TableRow>
                {alreadyPaid(it) > 0 && <TableRow>
                    <TableCell>Already paid ({fmt(alreadyPaid(it))} voters)</TableCell><TableCell /><TableCell /><TableCell align='right'>Paid</TableCell>
                </TableRow>}
                {it.lines.map(l => <TableRow key={l.entitlement_type}>
                    <TableCell>
                        {productFor(l).name}
                        <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>{change(it, l)}</Typography>
                    </TableCell>
                    <TableCell align='right'>{money(l.unit_amount)} / {fmt(l.unit_entitlement)} voters</TableCell>
                    <TableCell align='right'>{fmt(l.quantity)}</TableCell>
                    <TableCell align='right'>{money(lineTotal(l))}</TableCell>
                </TableRow>)}
            </TableBody>
        </Table>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', mt: 1.5 }}>
            <Box sx={{ display: 'flex', gap: 3, alignItems: 'baseline', bgcolor: 'action.selected', borderRadius: 1, px: 2, py: 1 }}>
                <Typography variant='body1'><b>Total</b></Typography>
                <Typography variant='h5'><b>{money(it.total)}</b></Typography>
            </Box>
            <Typography variant='caption' color='text.secondary' sx={{ mt: 0.5, textAlign: 'right' }}>{PAYMENT_DISCLAIMER}</Typography>
        </Box>
    </Frame>;
}

// ======================= registry =======================

export const VARIANTS = {
    A: 'Baseline table',
    B: 'Shaded header + footnote',
    C: 'Context rows + info icon',
    D: 'Invoice',
} as const;
export type VariantKey = keyof typeof VARIANTS;

export const variantComponents: Record<VariantKey, VariantImpl> = {
    A: { Section: SectionA },
    B: { Section: SectionB },
    C: { Section: SectionC },
    D: { Section: SectionD },
};
