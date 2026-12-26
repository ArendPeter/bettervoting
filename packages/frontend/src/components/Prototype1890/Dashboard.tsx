// PROTOTYPE for issue #1890. Round 3 of the staff /dashboard.
// Organizations expand in place, with elections beside quotes. Only the newest version of anything counts: if staff haven't published it, nothing is public. Earlier rounds are in git history.
import { Fragment, useState } from 'react';
import { Alert, Box, Button, Checkbox, Chip, ChipProps, Collapse, FormControlLabel, IconButton, Link, Menu, MenuItem, Snackbar, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import RemoveIcon from '@mui/icons-material/Remove';
import { SwitchSetting } from '../util';
import { actions, downloadCsv, exportsFor, isWaiting, Item, Kind, Reply, useStore } from './store';
import { Contents, Logo, Page, SectorSelect, Switcher } from './shared';

const LINE = '1px solid #ddd';
const LABEL: Record<Kind, string> = { logo: 'Organization', quote: 'Quote', election: 'Election' };
const ago = (d: number) => d === 1 ? '1 day ago' : `${d} days ago`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const fieldsOf = (i: Item) => i.pending ?? i.published;

type Act = (text: string, f?: () => void) => void; // shows a message, with Undo when something changed
type Store = ReturnType<typeof useStore>;
type Org = { id: string; name: string; named: boolean; first?: Reply; profile?: Item; replies: Reply[]; quotes: Item[]; items: Item[]; loose: boolean };
const UNLINKED = 'unlinked';
const unread = (r: Reply) => !!r.feedback && !r.read;
// Elections only record consent. Staff don't publish them, so they never wait for a decision
const needsDecision = (i: Item) => i.kind !== 'election' && isWaiting(i);
const updatesIn = (o: Org) => o.items.filter(needsDecision).length + o.replies.filter(unread).length;
const lastUpdate = (o: Org) => Math.min(...[...o.items, ...o.replies].map(x => x.days));

const inFilteredView = (r: Reply) => !r.state && !!r.ended && r.voters > 10; // no state means closed

// In the filtered view, other elections drop out along with their quotes, and so do organizations left with no elections
const buildOrgs = ({ items, replies }: Store, filteredView: boolean): Org[] => {
    const orgs = replies.filter(r => !r.account).map(first => {
        const all = replies.filter(r => r.id === first.id || r.account === first.id).sort((a, b) => a.days - b.days);
        const own = filteredView ? all.filter(inFilteredView) : all;
        const mine = items.filter(i => (i.kind === 'logo' ? all : own).some(r => r.id === i.replyId));
        const profile = mine.find(i => i.kind === 'logo');
        return { id: first.id, name: first.org ?? first.email, named: !!first.org, first, profile, replies: own, quotes: mine.filter(i => i.kind === 'quote').sort((a, b) => a.days - b.days), items: mine, loose: false };
    }).filter(o => o.replies.length > 0);
    const loose = items.filter(i => !i.replyId).sort((a, b) => a.days - b.days);
    return [...orgs, { id: UNLINKED, name: 'Quotes not linked to an organization', named: true, replies: [], quotes: loose, items: loose, loose: true }];
};

const Dot = ({ show, label = 'Has updates' }: { show: boolean; label?: string }) => <Box component='span' {...(show ? { role: 'img', 'aria-label': label, title: label } : {})} sx={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', flexShrink: 0, bgcolor: show ? '#d9480f' : 'transparent' }} />;

// Hover, tap or tab to a chip to see what it means
const HintChip = ({ hint, ...chip }: { hint: React.ReactNode } & ChipProps) => <Tooltip title={hint} describeChild enterTouchDelay={0} arrow><Chip size='small' tabIndex={0} {...chip} /></Tooltip>;
const NewChip = ({ hint = 'Waiting for you to publish or hide it. The public can\'t see it yet.' }: { hint?: string }) => <HintChip label='New' color='warning' hint={hint} />;

// Two buttons until staff decide, then a switch like the ones on the election settings page
const PublishControl = ({ item, act }: { item: Item; act: Act }) => {
    const publish = () => act(`${LABEL[item.kind]} published.`, () => actions.approve([item.id]));
    const hide = () => act(`${LABEL[item.kind]} hidden.`, () => actions.deny(item.id));
    return isWaiting(item)
        ? <Box><NewChip /><Box sx={{ display: 'flex', gap: 1, mt: 1 }}><Button size='small' variant='contained' onClick={publish}>Publish</Button><Button size='small' variant='outlined' onClick={hide}>Hide</Button></Box></Box>
        : <Box sx={{ '& .MuiFormControlLabel-root.MuiFormControlLabel-root': { width: 'auto', gap: 1 } }}><SwitchSetting label='Published' toggled={!!item.published} onToggle={on => on ? publish() : hide()} /></Box>;
};

// ---------- What an expanded organization holds ----------
type Consent = 'yes' | 'no' | 'unanswered';
const CONSENT = {
    yes: { color: 'success', icon: <CheckIcon />, says: 'They said yes.' },
    no: { color: 'error', icon: <CloseIcon />, says: 'They said no.' },
    unanswered: { color: 'default', icon: <RemoveIcon />, says: 'They haven\'t answered yet.' },
} as const;
// Placeholder wording until the form is designed (#1888). These should then match its questions
const ASKS = {
    'Organization name': 'Can we show their name and logo, and say they trust BetterVoting?',
    'Basic information': 'Can we publicly show this election\'s title, voter count and voting methods?',
    'Dataset': 'Can we share this election\'s anonymized ballots for research?',
    'Case study': 'Are they interested in a case study about this election?',
};
const ConsentChip = ({ ask, state }: { ask: keyof typeof ASKS; state: Consent }) => {
    const { color, icon, says } = CONSENT[state];
    const label = ask === 'Case study' && state === 'yes' ? 'Open to case study' : ask;
    return <HintChip variant='outlined' label={label} color={color} icon={icon} aria-label={`${label}: ${says}`} hint={<>{ASKS[ask]}<br /><b>{says}</b></>} />;
};

const Row = ({ children, item, act }: { children: React.ReactNode; item?: Item; act: Act }) => <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 2, py: 1.5 }}>
    <Box sx={{ flex: '1 1 230px', minWidth: 0 }}>{children}</Box>
    {item && <Box><PublishControl item={item} act={act} /></Box>}
</Box>;

const QuoteEntry = ({ item, act }: { item: Item; act: Act }) => {
    const [draft, setDraft] = useState<string | null>(null);
    const f = fieldsOf(item);
    const live = !item.pending;
    const save = () => { act(live ? 'Edit saved and published.' : 'Edit saved. It is not published yet.', () => actions.editText(item.id, draft)); setDraft(null); };
    return <Row item={item} act={act}>
        <Contents f={f} kind='quote' />
        {draft === null ? <Button size='small' sx={{ ml: -0.6 }} onClick={() => setDraft(f.text)}>Edit quote</Button> : <Box sx={{ mt: 1.5 }}>
            <TextField fullWidth multiline label='Quote' value={draft} onChange={e => setDraft(e.target.value)} />
            <Box sx={{ display: 'flex', gap: 1, mt: 1 }}><Button size='small' variant='contained' disabled={!draft.trim() || draft === f.text} onClick={save}>{live ? 'Save and publish' : 'Save'}</Button><Button size='small' onClick={() => setDraft(null)}>Cancel</Button></Box>
        </Box>}
        {item.original && item.original !== f.text && <Box sx={{ mt: 1.5, pl: 1.5, borderLeft: '3px solid #bbb' }}><Typography sx={{ fontSize: 13, fontWeight: 700 }}>Original, before staff edits</Typography><Typography>“{item.original}”</Typography></Box>}
    </Row>;
};

// Made-up address: the real path and token come with the email form (#1888)
const submissionLink = (r: Reply) => `${window.location.origin}/follow_up/sample-token-${r.id}`;
const copyLink = (r: Reply, act: Act) => navigator.clipboard.writeText(submissionLink(r)).then(() => act(`Submission link for ${r.election} copied.`), () => act(`Couldn't copy. The link is ${submissionLink(r)}`));

const STATE = {
    draft: ['Draft', 'The owner is still setting this election up.'],
    finalized: ['Finalized', 'This election is set up, but voting hasn\'t started.'],
    open: ['Open', 'People can vote in this election now.'],
    archived: ['Archived', 'The owner archived this election.'],
} as const;

const ElectionEntry = ({ r, item, act }: { r: Reply; item?: Item; act: Act }) => {
    const missing: Consent = r.answer === 'no' || r.declinedFacts ? 'no' : 'unanswered';
    const f = item && fieldsOf(item);
    return <><Row act={act}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            {r.state === 'draft' ? <Typography sx={{ fontWeight: 700 }}>{r.election}</Typography> : <Link href={`/${r.id}/results`} target='_blank' rel='noreferrer' sx={{ fontWeight: 700 }} onClick={e => { e.preventDefault(); act(`This would open the results page for ${r.election}. Sample elections don't have one.`); }}>{r.election}</Link>}
            {r.state && <HintChip label={STATE[r.state][0]} hint={STATE[r.state][1]} />}
        </Box>
        <Typography sx={{ fontSize: 14 }}>{r.voters} voters, {r.methods}, {r.ended ? `${r.state === 'open' || r.state === 'finalized' ? 'ends' : 'ended'} ${r.ended}` : 'no end date'}</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
            <ConsentChip ask='Basic information' state={f ? 'yes' : missing} />
            <ConsentChip ask='Dataset' state={f ? (f.research ? 'yes' : 'no') : missing} />
            <ConsentChip ask='Case study' state={r.caseStudy === undefined ? missing : r.caseStudy ? 'yes' : 'no'} />
        </Box>
        {r.state !== 'draft' && <Button size='small' startIcon={<ContentCopyIcon />} sx={{ ml: -0.6, mt: 0.5 }} onClick={() => copyLink(r, act)}>Copy submission link</Button>}
    </Row>
    {r.feedback && <Alert severity='info' sx={{ mb: 1.5 }} action={unread(r) && <Button size='small' onClick={() => actions.markRead(r.id)}>Mark read</Button>}><b>Private feedback:</b> {r.feedback} {unread(r) && <NewChip hint='Nobody has marked this as read yet.' />}</Alert>}</>;
};

const Profile = ({ org, act }: { org: Org; act: Act }) => {
    const { first } = org;
    if (!first) return null;
    const hasLogo = !!org.profile && !!fieldsOf(org.profile).logo;
    return <Row item={org.profile} act={act}>
        {org.profile && <><Logo f={fieldsOf(org.profile)} h={56} nameFallback={false} /><Typography sx={{ fontWeight: 700, mt: hasLogo ? 1 : 0 }}>{fieldsOf(org.profile).org}</Typography></>}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.5 }}>
            {org.named && <Typography sx={{ fontSize: 14 }}>{first.email}</Typography>}
            {org.profile && <SectorSelect reply={first} />}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                <ConsentChip ask='Organization name' state={first.answer === 'none' ? 'unanswered' : first.answer} />
                {org.profile && !hasLogo && <HintChip variant='outlined' label='No logo' hint="They didn't upload a logo, so /logos shows their name as text." />}
            </Box>
        </Box>
    </Row>;
};

const SubHead = ({ children }: { children: React.ReactNode }) => <Typography component='h2' sx={{ m: 0, fontSize: 16, fontWeight: 700 }}>{children}</Typography>;
const Detail = ({ org, act }: { org: Org; act: Act }) => <>
    <Profile org={org} act={act} />
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: org.loose ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))' }, gap: 4, mt: 1 }}>
        {!org.loose && <Box><SubHead>Elections ({org.replies.length})</SubHead>{org.replies.map(r => <Box key={r.id} sx={{ borderTop: LINE, mt: 1 }}><ElectionEntry r={r} item={org.items.find(i => i.kind === 'election' && i.replyId === r.id)} act={act} /></Box>)}</Box>}
        <Box><SubHead>Quotes ({org.quotes.length})</SubHead>{org.quotes.length === 0 && <Typography sx={{ py: 1.5, color: 'text.secondary' }}>No quotes yet.</Typography>}
            {org.quotes.map(q => { const r = org.replies.find(x => x.id === q.replyId); return <Box key={q.id} sx={{ borderTop: LINE, mt: 1 }}>{r && org.replies.length > 1 && <Typography sx={{ fontSize: 13, color: 'text.secondary', pt: 1 }}>From {r.election}</Typography>}<QuoteEntry item={q} act={act} /></Box>; })}</Box>
    </Box>
</>;

// ---------- Organizations ----------
const FILTERS: Record<string, (o: Org) => boolean> = {
    'All': () => true,
    'Has updates': o => updatesIn(o) > 0,
    'No reply yet': o => o.replies.some(r => r.answer === 'none'),
    'Open to case study': o => o.replies.some(r => r.caseStudy),
    'Has hidden items': o => o.items.some(i => i.denied),
};
const summary = (o: Org) => ({ organization: o.named ? o.name : '', email: o.replies[0]?.email, sector: o.first?.sector, elections: o.replies.length, replied: o.replies.filter(r => r.answer !== 'none').length, quotes: o.quotes.length, updates: updatesIn(o), caseStudy: o.replies.some(r => r.caseStudy) });

const Downloads = ({ shown }: { shown: Org[] }) => {
    const s = useStore();
    const [el, setEl] = useState<HTMLElement | null>(null);
    const options = [{ team: 'This list', what: 'organizations', file: 'organizations.csv', rows: shown.filter(o => !o.loose).map(summary) }, ...exportsFor(s)];
    return <><Button onClick={e => setEl(e.currentTarget)}>Download</Button>
        <Menu anchorEl={el} open={!!el} onClose={() => setEl(null)}>{options.map(o => <MenuItem key={o.file} onClick={() => { downloadCsv(o.file, o.rows); setEl(null); }}>{o.team}: {o.rows.length} {o.what}</MenuItem>)}</Menu></>;
};

const PrototypeDashboard = () => {
    const store = useStore();
    const [filteredView, setFilteredView] = useState(true);
    const orgs = buildOrgs(store, filteredView);
    // Filters match against the data as it was when a filter last changed, so a row never vanishes while someone works on it
    const [matchedAgainst, setMatchedAgainst] = useState(store);
    const [msg, setMsg] = useState({ text: '', undo: false });
    const closeMsg = () => setMsg({ text: '', undo: false });
    const [open, setOpen] = useState<string[]>([]);
    const [filter, setFilter] = useState('All');
    const [search, setSearch] = useState('');
    const act: Act = (text, f) => { f?.(); setMsg({ text, undo: !!f }); };
    const matches = buildOrgs(matchedAgainst, filteredView).filter(FILTERS[filter])
        .filter(o => JSON.stringify([o.name, o.replies.map(r => [r.email, r.election]), o.quotes.map(q => [fieldsOf(q).text, fieldsOf(q).name, fieldsOf(q).org])]).toLowerCase().includes(search.toLowerCase()))
        .map(o => o.id);
    const shown = orgs.filter(o => matches.includes(o.id))
        .sort((a, b) => Number(a.loose) - Number(b.loose) || lastUpdate(a) - lastUpdate(b));
    const toggle = (id: string) => setOpen(open.includes(id) ? open.filter(x => x !== id) : [...open, id]);
    const isWide = useMediaQuery(useTheme().breakpoints.up('md'));
    const wide = { display: { xs: 'none', md: 'table-cell' } };
    const updated = orgs.filter(o => updatesIn(o) > 0).length;
    return <Page title='Dashboard' width={1150}>
        <Typography sx={{ mt: 1 }}>Published information will automatically be displayed at <Link href='/prototype/logos'>/logos</Link> and <Link href='/prototype/quotes'>/quotes</Link> but could also be displayed elsewhere.</Typography>
        <Typography sx={{ mt: 2 }}>{updated ? `${updated} with updates to look at` : 'Nothing new to look at'}</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 2, alignItems: 'center' }}>
            {Object.keys(FILTERS).map(f => <Chip key={f} label={`${f} (${orgs.filter(FILTERS[f]).filter(o => !o.loose || f !== 'All').length})`} color={filter === f ? 'primary' : 'default'} onClick={() => { setFilter(f); setMatchedAgainst(store); }} />)}
            <TextField size='small' label='Search' value={search} onChange={e => { setSearch(e.target.value); setMatchedAgainst(store); }} />
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <FormControlLabel label='Filtered view' sx={{ mr: 0.5 }} control={<Checkbox checked={filteredView} onChange={(_, on) => { setFilteredView(on); setMatchedAgainst(store); }} />} />
                <Tooltip title='Only shows closed elections that had an end date and more than 10 voters.' enterTouchDelay={0}><IconButton size='small' aria-label='About the filtered view'><InfoOutlinedIcon fontSize='small' /></IconButton></Tooltip>
            </Box>
            <Box sx={{ ml: 'auto' }}><Downloads shown={shown} /></Box>
        </Box>
        <Table sx={{ tableLayout: 'fixed' }}>
            <TableHead><TableRow><TableCell>Organization</TableCell><TableCell sx={{ ...wide, width: 100 }}>Elections</TableCell><TableCell sx={{ ...wide, width: 90 }}>Quotes</TableCell><TableCell sx={{ width: { xs: 100, md: 130 } }}>Last update</TableCell></TableRow></TableHead>
            <TableBody>{shown.map(o => { const isOpen = open.includes(o.id); const n = updatesIn(o); return <Fragment key={o.id}>
                <TableRow hover onClick={() => toggle(o.id)} sx={{ cursor: 'pointer', '& > td': { borderBottom: isOpen ? 0 : undefined, bgcolor: isOpen ? '#f1f5f4' : undefined } }}>
                    <TableCell><Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <IconButton size='small' aria-expanded={isOpen} aria-label={`Show details for ${o.name}`} onClick={e => { e.stopPropagation(); toggle(o.id); }}><ExpandMoreIcon sx={{ transform: isOpen ? 'none' : 'rotate(-90deg)', transition: 'transform .2s' }} /></IconButton>
                        <Dot show={n > 0} label={plural(n, 'update')} />
                        <Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: n ? 700 : 400, overflowWrap: 'anywhere' }}>{o.name}</Typography>{!o.named && <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{o.replies.every(r => r.answer === 'none') ? 'No reply yet' : 'No organization given'}</Typography>}</Box>
                    </Box></TableCell>
                    <TableCell sx={wide}>{o.loose ? '' : o.replies.length}</TableCell>
                    <TableCell sx={wide}>{o.quotes.length}</TableCell>
                    <TableCell>{ago(lastUpdate(o))}</TableCell>
                </TableRow>
                <TableRow><TableCell colSpan={isWide ? 4 : 2} sx={{ p: 0, borderBottom: isOpen ? undefined : 0, bgcolor: '#f1f5f4' }}><Collapse in={isOpen} unmountOnExit><Box sx={{ pl: { xs: 2, md: 8 }, pr: 2, pb: 3 }}><Detail org={o} act={act} /></Box></Collapse></TableCell></TableRow>
            </Fragment>; })}</TableBody>
        </Table>
        {shown.length === 0 && <Typography sx={{ p: 3 }}>No organizations match.</Typography>}
        <Snackbar open={!!msg.text} autoHideDuration={6000} onClose={(_, r) => r !== 'clickaway' && closeMsg()} message={msg.text} sx={{ mb: 7 }} action={msg.undo && <Button color='inherit' onClick={() => { actions.undo(); closeMsg(); }}>Undo</Button>} />
        <Switcher names={{ B: 'Side by side' }} />
    </Page>;
};

export default PrototypeDashboard;
