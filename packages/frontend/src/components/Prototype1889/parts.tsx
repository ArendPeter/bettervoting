// PROTOTYPE for issue #1889. What the staff form needs on top of the user form's sections. Rejected variants are in this branch's history.
import { createContext, useContext, useState } from 'react';
import { Alert, Autocomplete, Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import { Note, Stack } from '../Prototype1888/parts';
import { QuoteFields, Title } from '../Prototype1888/VariantD';
import { Item, Reply, useStore } from '../Prototype1890/store';
import { Checked, checkBallotFile, MAX_MB, METHOD_NAMES, SAMPLES } from './ballotFile';
import { ME, StaffForm, StaffQuote, Target } from './useStaffForm';

// How the dashboard's rows open an editor. `editing` is the one that's open
export const StaffContext = createContext<{ open: (t: Target) => void; editing: string; setEditing: (key: string) => void; done: (text: string) => void }>(null);
export const useStaff = () => useContext(StaffContext);

const LINK = /^(?:https?:\/\/)?(?:www\.)?(?:bettervoting\.com|localhost(?::\d+)?)\/(?:election\/)?([\w-]+)/i;
export const idFromLink = (s: string) => s.trim().match(LINK)?.[1];
const daysAgo = (d: number) => d === 0 ? 'today' : d === 1 ? '1 day ago' : `${d} days ago`;

// The same in every editor, whatever is being changed
export const Notes = ({ form }: { form: StaffForm }) => <Stack gap={1}>
    <Title>Notes</Title>
    <TextField multiline minRows={2} fullWidth value={form.note} onChange={e => form.setNote(e.target.value)} slotProps={{ htmlInput: { 'aria-label': 'Notes' } }} />
    <Note>Who agreed and when, or a link to where they said it. Only the team sees this.</Note>
</Stack>;

export const Errors = ({ form }: { form: StaffForm }) => form.errors.length > 0 ? <Alert severity='error'>{form.errors.map(e => <div key={e}>{e}</div>)}</Alert> : null;

const StaffLine = ({ by, days, what, note }: { by: string; days: number; what: string; note?: string }) => <Box sx={{ mt: 1, fontSize: 14, color: 'text.secondary', py: 0.5 }}>
    <b>{by}</b>, {daysAgo(days)}: {what}{note && <Box sx={{ pl: 1.5, borderLeft: '3px solid #ccc' }}>{note}</Box>}
</Box>;

// Only the latest staff edit. Nothing shows when only the owner has answered
export const History = ({ reply }: { reply?: Reply }) => {
    const e = reply?.log?.[0];
    return e ? <StaffLine by={e.by} days={e.days} what={e.what.join(', ')} note={e.note} /> : null;
};

export const QuoteSource = ({ item }: { item: Item }) => item.by === ME || item.by.startsWith('Staff: ') ? <StaffLine by={item.by.replace('Staff: ', '')} days={item.days} what='Added this quote' note={item.note} /> : null;

// One at a time: to add another, staff save this one and choose Add quote again
export const Quotes = ({ form, linked, heading = true }: { form: StaffForm; linked: boolean; heading?: boolean }) => {
    const edit = (i: number, p: Partial<StaffQuote>) => form.setQuotes(form.quotes.map((q, n) => n === i ? { ...q, ...p } : q));
    return <Stack gap={1.5}>
        {heading && <Box><Title>Quote</Title><Note>We may publish it with a name, title and photo on our websites, social media, presentations and case studies.</Note></Box>}
        {form.quotes.map((q, i) => <Box key={i}>
            <QuoteFields staff q={q} onChange={p => edit(i, p)}>
                {!linked && <TextField size='small' label='Their organization' value={q.org ?? ''} onChange={e => edit(i, { org: e.target.value })} />}
                {!linked && <TextField size='small' label='Link to where they said it' value={q.sourceUrl ?? ''} onChange={e => edit(i, { sourceUrl: e.target.value })} />}
            </QuoteFields>
        </Box>)}
    </Stack>;
};

const BallotUpload = ({ form }: { form: StaffForm }) => {
    const [result, setResult] = useState<Checked>();
    const take = (c: Checked) => {
        setResult(c);
        if (!c.file) return;
        const { title, ended, methods, ballots } = c.file;
        // The file fills in blanks but never overwrites what staff typed, except the voter count and methods, which it knows best
        form.set({ file: c.file, voters: String(ballots), methods, ...(!form.draft.title && { title }), ...(!form.draft.ended && { ended }) });
    };
    const { file } = form.draft;
    return <Stack gap={1}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
            <Button component='label' size='small' variant='outlined'>{file ? 'Replace ballot file' : 'Upload ballot file'}
                <input hidden type='file' accept='.json,application/json' onChange={async e => { const x = e.target.files?.[0]; e.target.value = ''; if (x) take(checkBallotFile(x.name, x.size, x.size > MAX_MB * 1024 * 1024 ? '' : await x.text())); }} /></Button>
            {file && <Typography sx={{ fontSize: 15 }}><b>{file.name}</b>: {file.ballots} ballots, {file.races} {file.races === 1 ? 'race' : 'races'}</Typography>}
        </Box>
        <Note>One JSON file in the same format as our JSON download, up to {MAX_MB} MB, with no voter names, emails or IDs. It can be added later.</Note>
        {result?.problems.length > 0 && <Alert severity='error'><b>Not uploaded.</b>{result.problems.map(p => <div key={p}>{p}</div>)}</Alert>}
        {result?.warnings.length > 0 && <Alert severity='warning'>{result.warnings.join(' ')}</Alert>}
        <Box sx={{ border: '1px dashed #999', p: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center', bgcolor: '#fffbe6' }}>
            <Typography sx={{ fontSize: 13 }}>Prototype only, try a file:</Typography>
            {Object.keys(SAMPLES).map(k => <Button key={k} size='small' sx={{ textTransform: 'none', py: 0 }} onClick={() => take(SAMPLES[k]())}>{k}</Button>)}
        </Box>
    </Stack>;
};

// Facts we'd otherwise read from the election itself
export const ElsewhereFacts = ({ form }: { form: StaffForm }) => {
    const { draft, set, reply } = form;
    const { open } = useStaff();
    const others = useStore().replies.filter(r => r.elsewhere && r.id !== reply?.id);
    const same = others.find(r => r.election.toLowerCase() === draft.title.trim().toLowerCase());
    return <Stack gap={1.5}>
        <Title>The election</Title>
        <BallotUpload form={form} />
        <Autocomplete freeSolo options={others.map(r => r.election)} inputValue={draft.title} onInputChange={(_, v, reason) => reason !== 'reset' && set({ title: v })} onChange={(_, v) => v && set({ title: String(v) })} renderInput={p => <TextField {...p} size='small' label='Title' />} />
        {same && <Alert severity='warning' action={<Button size='small' onClick={() => open({ mode: 'elsewhere', replyId: same.id })}>Edit that one</Button>}>“{same.election}” is already recorded.</Alert>}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
            <TextField size='small' type={/^[A-Z]/.test(draft.ended) ? 'text' : 'date'} label='End date' value={draft.ended} onChange={e => set({ ended: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField size='small' type='number' label='Number of voters' value={draft.voters} onChange={e => set({ voters: e.target.value })} disabled={!!draft.file} helperText={draft.file && 'From the ballot file'} />
            <TextField select size='small' label='Voting methods' value={draft.methods ? draft.methods.split(', ') : []} disabled={!!draft.file} helperText={draft.file && 'From the ballot file'} slotProps={{ select: { multiple: true } }} onChange={e => set({ methods: (e.target.value as unknown as string[]).join(', ') })}>{METHOD_NAMES.map(m => <MenuItem key={m} value={m}>{m}</MenuItem>)}</TextField>
            <TextField size='small' label='Source link (optional)' value={draft.sourceUrl} onChange={e => set({ sourceUrl: e.target.value })} helperText='Its title on /dataset links here' />
        </Box>
    </Stack>;
};

