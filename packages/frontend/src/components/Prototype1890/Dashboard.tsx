// PROTOTYPE for issue #1890. Three variants of the staff /dashboard, switchable via ?variant=
import { useState } from 'react';
import { Alert, Badge, Box, Button, Chip, List, ListItemButton, ListItemText, Paper, Snackbar, Tab, Table, TableBody, TableCell, TableHead, TableRow, Tabs, TextField, Typography } from '@mui/material';
import { actions, downloadCsv, exportsFor, isWaiting, Item, Kind, KIND_LABEL, Reply, statusOf, useStore } from './store';
import { Byline, Contents, Face, Logo, Page, QuoteEditor, SectorSelect, StatusChip, Switcher, useVariant } from './shared';

const StaffFormLink = () => <Button variant='outlined' onClick={() => alert('Opens the staff form (separate ticket)')}>Open staff form</Button>;

const useActs = () => {
    const [msg, setMsg] = useState('');
    const act = (text: string, f: () => void) => { f(); setMsg(text); };
    const toast = <Snackbar open={!!msg} autoHideDuration={6000} onClose={(_, r) => r !== 'clickaway' && setMsg('')} message={msg} sx={{ mb: 7 }} action={<Button color='inherit' onClick={() => { actions.undo(); setMsg(''); }}>Undo</Button>} />;
    return { act, toast };
};
const Buttons = ({ item, act }: { item: Item; act: (t: string, f: () => void) => void }) => <Box sx={{ display: 'flex', gap: 1 }}>
    {item.pending && <Button size='small' variant='contained' onClick={() => act(`${KIND_LABEL[item.kind]} approved. It is public now.`, () => actions.approve([item.id]))}>Approve</Button>}
    {!item.denied && <Button size='small' variant='outlined' color='error' onClick={() => act('Denied. It is hidden, and kept here.', () => actions.deny(item.id))}>{item.pending ? 'Deny' : 'Take down'}</Button>}
</Box>;

// A: one table per kind of thing. Everything ever submitted is here; filters do the rest
const VariantA = () => {
    const s = useStore();
    const [kind, setKind] = useState<Kind>('quote');
    const [status, setStatus] = useState('Waiting');
    const [search, setSearch] = useState('');
    const { act, toast } = useActs();
    const rows = s.items.filter(i => i.kind === kind)
        .filter(i => status === 'All' || (status === 'Waiting' ? isWaiting(i) : statusOf(i) === status))
        .filter(i => JSON.stringify([i.pending, i.published, s.replies.find(r => r.id === i.replyId)?.email]).toLowerCase().includes(search.toLowerCase()))
        .sort((a, b) => b.days - a.days);
    return <Page title='Dashboard' width={1250}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mt: 2 }}>
            <Tabs value={kind} onChange={(_, k) => setKind(k)}>
                {(['quote', 'logo', 'election'] as Kind[]).map(k => <Tab key={k} value={k} label={`${{ quote: 'Quotes', logo: 'Logos', election: 'Elections' }[k]} (${s.items.filter(i => i.kind === k && isWaiting(i)).length})`} />)}
            </Tabs>
            <StaffFormLink />
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 2, alignItems: 'center' }}>
            {['Waiting', 'Public', 'Denied', 'All'].map(f => <Chip key={f} label={f} color={status === f ? 'primary' : 'default'} onClick={() => setStatus(f)} />)}
            <TextField size='small' label='Search' value={search} onChange={e => setSearch(e.target.value)} />
            <Button sx={{ ml: 'auto' }} onClick={() => downloadCsv(`${kind}s.csv`, rows.map(i => { const { photo, logo, ...f } = i.pending ?? i.published; return { status: statusOf(i), ...f, hasPhoto: !!photo, hasLogo: !!logo }; }))}>Download these rows</Button>
        </Box>
        <Box sx={{ overflowX: 'auto' }}><Table>
            <TableHead><TableRow><TableCell>Status</TableCell><TableCell sx={{ width: '42%' }}>{KIND_LABEL[kind]}</TableCell><TableCell>From</TableCell><TableCell>Actions</TableCell></TableRow></TableHead>
            <TableBody>{rows.map(i => { const reply = s.replies.find(r => r.id === i.replyId); return <TableRow key={i.id} sx={{ verticalAlign: 'top' }}>
                <TableCell><StatusChip item={i} /><Typography sx={{ fontSize: 13, mt: 1 }}>{i.days} days ago</Typography></TableCell>
                <TableCell><Contents f={i.pending ?? i.published} kind={i.kind} /><QuoteEditor item={i} />
                    {i.pending && i.published && <Box sx={{ mt: 1, p: 1, bgcolor: '#f3f3f3' }}><Typography sx={{ fontSize: 13, fontWeight: 700 }}>Public now</Typography><Contents f={i.published} kind={i.kind} /></Box>}
                    {i.kind === 'logo' && reply?.duplicateOf && <Alert severity='warning' sx={{ mt: 1 }}>Looks like {reply.duplicateOf}. Approve only one.</Alert>}</TableCell>
                <TableCell>{reply ? <><div>{reply.email}</div><div>{reply.election}, {reply.voters} voters</div>{reply.caseStudy && <Chip size='small' label='Open to a case study' sx={{ mt: 1 }} />}</> : i.by}</TableCell>
                <TableCell><Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>{i.kind === 'logo' && <SectorSelect reply={reply} />}<Buttons item={i} act={act} /></Box></TableCell>
            </TableRow>; })}</TableBody>
        </Table>{rows.length === 0 && <Typography sx={{ p: 3 }}>Nothing here.</Typography>}</Box>
        {toast}
    </Page>;
};

// B: an inbox of replies. One reply holds everything a person sent, including "No" and private feedback
const VariantB = () => {
    const s = useStore();
    const [folder, setFolder] = useState('Needs review');
    const [selected, setSelected] = useState('r1');
    const { act, toast } = useActs();
    const waitingFor = (r: Reply) => s.items.filter(i => i.replyId === r.id && isWaiting(i));
    const folders: Record<string, (r: Reply) => boolean> = {
        'Needs review': r => waitingFor(r).length > 0 || (!r.read && !!r.feedback),
        'Case study interest': r => !!r.caseStudy,
        'Private feedback': r => !!r.feedback,
        'All replies': () => true,
    };
    const list = s.replies.filter(folders[folder]).sort((a, b) => b.days - a.days);
    const reply = list.find(r => r.id === selected) ?? list[0];
    const items = reply ? s.items.filter(i => i.replyId === reply.id) : [];
    return <Page title='Dashboard' width={1250}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 2 }}>
            {Object.keys(folders).map(f => <Chip key={f} label={`${f} (${s.replies.filter(folders[f]).length})`} color={folder === f ? 'primary' : 'default'} onClick={() => setFolder(f)} />)}
            <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}><Button onClick={() => downloadCsv('replies.csv', list.map(({ read: _read, ...r }) => r))}>Download this list</Button><StaffFormLink /></Box>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '340px 1fr' }, gap: 3 }}>
            <List sx={{ borderRight: { md: '1px solid #ddd' }, p: 0 }}>{list.map(r => <ListItemButton key={r.id} selected={r.id === reply?.id} onClick={() => setSelected(r.id)}>
                <ListItemText primary={r.org ?? r.email} secondary={`${r.election} · ${r.days} days ago`} />
                <Badge color='warning' badgeContent={waitingFor(r).length} sx={{ mr: 1 }} />
            </ListItemButton>)}</List>
            {reply ? <Box>
                <Typography variant='h5' component='h2' sx={{ mt: 0 }}>{reply.org ?? 'No organization given'}</Typography>
                <Typography>{reply.email} · {reply.election}, {reply.voters} voters, {reply.methods}, ended {reply.ended}</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 2, alignItems: 'center' }}>
                    <Chip color={reply.answer === 'yes' ? 'success' : 'default'} label={reply.answer === 'yes' ? 'Yes, say they trust BetterVoting' : 'No, do not name them'} />
                    {reply.caseStudy && <Chip label='Open to a case study' />}
                    {reply.org && <SectorSelect reply={reply} />}
                </Box>
                {reply.answer === 'yes' && !reply.org && <Alert severity='info' sx={{ mb: 2 }}>They said Yes but gave no organization name, so there is nothing to show on /logos.</Alert>}
                {reply.duplicateOf && <Alert severity='warning' sx={{ mb: 2 }}>Looks like {reply.duplicateOf}. Approve only one logo.</Alert>}
                {reply.feedback && <Alert severity='info' sx={{ mb: 2 }} action={!reply.read && <Button size='small' onClick={() => actions.markRead(reply.id)}>Mark read</Button>}><b>Private feedback, never published:</b> {reply.feedback}</Alert>}
                {items.map(i => <Paper key={i.id} variant='outlined' sx={{ p: 2, mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5, flexWrap: 'wrap', gap: 1 }}><Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}><b>{KIND_LABEL[i.kind]}</b><StatusChip item={i} /></Box><Buttons item={i} act={act} /></Box>
                    <Contents f={i.pending ?? i.published} kind={i.kind} /><QuoteEditor item={i} />
                    {i.pending && i.published && <Box sx={{ mt: 1, p: 1, bgcolor: '#f3f3f3' }}><Typography sx={{ fontSize: 13, fontWeight: 700 }}>Public now</Typography><Contents f={i.published} kind={i.kind} /></Box>}
                </Paper>)}
                {waitingFor(reply).length > 1 && <Button variant='contained' onClick={() => act('Everything in this reply is approved and public.', () => actions.approve(waitingFor(reply).map(i => i.id)))}>Approve all {waitingFor(reply).length}</Button>}
            </Box> : <Typography sx={{ p: 3 }}>Nothing here.</Typography>}
        </Box>
        {toast}
    </Page>;
};

// C: one decision at a time, shown as it will look in public, with downloads per team underneath
const VariantC = () => {
    const s = useStore();
    const [skipped, setSkipped] = useState<string[]>([]);
    const { act, toast } = useActs();
    const queue = s.items.filter(isWaiting).sort((a, b) => Number(skipped.includes(a.id)) - Number(skipped.includes(b.id)) || b.days - a.days);
    const item = queue[0];
    const reply = s.replies.find(r => r.id === item?.replyId);
    const f = item?.pending;
    const look = (x: typeof f) => item.kind === 'quote' ? <><Typography sx={{ fontSize: 22, mb: 2 }}>“{x.text}”</Typography><Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}><Face f={x} /><Byline f={x} /></Box></>
        : item.kind === 'logo' ? <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>{['#fff', '#282828'].map(bg => <Box key={bg} sx={{ bgcolor: bg, color: bg === '#fff' ? '#000' : '#fff', border: '1px solid #ddd', p: 3, minWidth: 240, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Logo f={x} h={90} /></Box>)}</Box>
        : <Contents f={x} kind='election' />;
    return <Page title='Dashboard' width={900}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', my: 2 }}><Typography>{queue.length ? `${queue.length} waiting. The oldest came in ${Math.max(...queue.map(i => i.days))} days ago.` : 'All caught up.'}</Typography><StaffFormLink /></Box>
        {item && <Paper variant='outlined' sx={{ p: 3 }}>
            <Typography variant='h5' component='h2' sx={{ mt: 0 }}>{{ quote: 'Publish this quote on /quotes?', logo: 'Publish this organization on /logos?', election: 'List this election on /dataset?' }[item.kind]}</Typography>
            <Box sx={{ my: 3, minHeight: 130 }}>{look(f)}</Box>
            {item.published && <Box sx={{ mb: 2, p: 2, bgcolor: '#f3f3f3' }}><Typography sx={{ fontWeight: 700, mb: 1 }}>This replaces</Typography><Contents f={item.published} kind={item.kind} /></Box>}
            <QuoteEditor key={item.id} item={item} />
            {reply?.duplicateOf && item.kind === 'logo' && <Alert severity='warning' sx={{ my: 1 }}>Looks like {reply.duplicateOf}. Approve only one.</Alert>}
            {reply && <Typography sx={{ my: 2, color: 'text.secondary' }}>From {reply.email} about {reply.election} ({reply.voters} voters)</Typography>}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                {item.kind === 'logo' && <SectorSelect reply={reply} />}
                <Buttons item={item} act={act} />
                <Button size='small' onClick={() => setSkipped([...skipped.filter(x => x !== item.id), item.id])}>Skip for now</Button>
            </Box>
        </Paper>}
        <Typography variant='h5' component='h2' sx={{ mt: 5 }}>Downloads</Typography>
        {exportsFor(s).map(e => <Box key={e.team} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1, borderTop: '1px solid #ddd' }}><Typography><b>{e.team}:</b> {e.rows.length} {e.what}</Typography><Button onClick={() => downloadCsv(e.file, e.rows)}>Download</Button></Box>)}
        {toast}
    </Page>;
};

const PrototypeDashboard = () => {
    const v = useVariant();
    return <>{v === 'A' && <VariantA />}{v === 'B' && <VariantB />}{v === 'C' && <VariantC />}<Switcher names={{ A: 'Tables by type', B: 'Inbox of replies', C: 'One at a time' }} /></>;
};
export default PrototypeDashboard;
