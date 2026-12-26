// PROTOTYPE for issue #1889. Three arrangements of the dashboard's search, filters and add button, via ?variant=.
// A: tabs attached to the table. B: one line, with every filter in a menu. C: filters down the side.
import { useState } from 'react';
import { Box, Button, Checkbox, Chip, FormControlLabel, IconButton, InputAdornment, List, ListItemButton, Popover, Radio, RadioGroup, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import FilterListIcon from '@mui/icons-material/FilterList';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import SearchIcon from '@mui/icons-material/Search';

export const TOOLBARS = { A: 'Tabs on the table', B: 'One line, filter menu', C: 'Filters down the side' };
export type Controls = {
    filters: { name: string; count: number }[]; filter: string; setFilter: (f: string) => void;
    search: string; setSearch: (s: string) => void; filteredView: boolean; setFilteredView: (on: boolean) => void; add: () => void;
};
type Props = { c: Controls; intro: React.ReactNode; children: React.ReactNode };
const MEANS = 'Only shows closed elections that had an end date and more than 10 voters.';
const SEARCH = 'Search, or paste an election link';

const Search = ({ c }: { c: Controls }) => <TextField size='small' fullWidth placeholder={SEARCH} value={c.search} onChange={e => c.setSearch(e.target.value)}
    slotProps={{ htmlInput: { 'aria-label': SEARCH }, input: { startAdornment: <InputAdornment position='start'><SearchIcon /></InputAdornment> } }} />;
const Add = ({ c }: { c: Controls }) => <Button variant='contained' startIcon={<AddIcon />} sx={{ flexShrink: 0 }} onClick={c.add}>Add election run elsewhere</Button>;
const FilteredView = ({ c }: { c: Controls }) => <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
    <FormControlLabel label='Filtered view' sx={{ mr: 0.5 }} control={<Checkbox checked={c.filteredView} onChange={(_, on) => c.setFilteredView(on)} />} />
    <Tooltip title={MEANS} enterTouchDelay={0}><IconButton size='small' aria-label='About the filtered view'><InfoOutlinedIcon fontSize='small' /></IconButton></Tooltip>
</Box>;
const Heading = ({ intro, children }: { intro: React.ReactNode; children?: React.ReactNode }) => <Box sx={{ mb: 3 }}>
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}><Typography variant='h3' component='h1' sx={{ m: 0 }}>Dashboard</Typography>{children}</Box>
    <Box sx={{ mt: 1 }}>{intro}</Box>
</Box>;

const VariantA = ({ c, intro, children }: Props) => <>
    <Heading intro={intro}><Add c={c} /></Heading>
    <Box sx={{ display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, gap: 2, alignItems: 'center' }}><Search c={c} /><FilteredView c={c} /></Box>
    <Tabs value={c.filter} onChange={(_, f) => c.setFilter(f)} variant='scrollable' allowScrollButtonsMobile aria-label='Filter organizations' sx={{ mt: 1, borderBottom: '1px solid #ddd' }}>
        {c.filters.map(f => <Tab key={f.name} value={f.name} sx={{ textTransform: 'none', fontSize: 15 }} label={<span>{f.name} <Box component='span' sx={{ opacity: 0.7, fontWeight: 400 }}>{f.count}</Box></span>} />)}
    </Tabs>
    {children}
</>;

const VariantB = ({ c, intro, children }: Props) => {
    const [at, setAt] = useState<HTMLElement | null>(null);
    const active = c.filter !== 'All';
    return <>
        <Heading intro={intro} />
        <Box sx={{ display: 'flex', flexWrap: { xs: 'wrap', md: 'nowrap' }, gap: 1.5, alignItems: 'center' }}>
            <Search c={c} />
            <Button variant='outlined' startIcon={<FilterListIcon />} sx={{ flexShrink: 0 }} aria-haspopup='dialog' onClick={e => setAt(e.currentTarget)}>Filter</Button>
            <Add c={c} />
        </Box>
        {/* What the menu is hiding, so nobody wonders where a row went */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 1.5, minHeight: 32, alignItems: 'center' }}>
            {active && <Chip label={`${c.filter} (${c.filters.find(f => f.name === c.filter).count})`} onDelete={() => c.setFilter('All')} />}
            {c.filteredView && <Chip label='Closed, more than 10 voters' onDelete={() => c.setFilteredView(false)} />}
            {!active && !c.filteredView && <Typography sx={{ color: 'text.secondary' }}>Showing everything</Typography>}
        </Box>
        <Popover open={!!at} anchorEl={at} onClose={() => setAt(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
            <Box role='dialog' aria-label='Filters' sx={{ p: 2.5, width: 330 }}>
                <Typography sx={{ fontWeight: 700 }}>Organizations</Typography>
                <RadioGroup aria-label='Organizations' value={c.filter} onChange={e => c.setFilter(e.target.value)}>{c.filters.map(f => <FormControlLabel key={f.name} value={f.name} control={<Radio size='small' />} label={`${f.name} (${f.count})`} />)}</RadioGroup>
                <Typography sx={{ fontWeight: 700, mt: 2 }}>Elections</Typography>
                <FormControlLabel label='Only closed ones with an end date and more than 10 voters' control={<Checkbox checked={c.filteredView} onChange={(_, on) => c.setFilteredView(on)} />} />
            </Box>
        </Popover>
        {children}
    </>;
};

const VariantC = ({ c, intro, children }: Props) => <>
    <Heading intro={intro} />
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '230px minmax(0, 1fr)' }, gap: { xs: 2, md: 4 }, alignItems: 'start' }}>
        <Box sx={{ position: { md: 'sticky' }, top: 90 }}>
            <List aria-label='Filter organizations' sx={{ p: 0, display: { xs: 'flex', md: 'block' }, flexWrap: 'wrap' }}>
                {c.filters.map(f => <ListItemButton key={f.name} selected={c.filter === f.name} aria-current={c.filter === f.name || undefined} onClick={() => c.setFilter(f.name)} sx={{ borderRadius: 1, py: 0.75, gap: 2, justifyContent: 'space-between', flexGrow: 0, width: { xs: 'auto', md: '100%' }, fontWeight: c.filter === f.name ? 700 : 400 }}><span>{f.name}</span><Box component='span' sx={{ color: 'text.secondary' }}>{f.count}</Box></ListItemButton>)}
            </List>
            <Box sx={{ borderTop: { md: '1px solid #ddd' }, mt: 1, pt: 1, pl: 1 }}><FilteredView c={c} /></Box>
        </Box>
        <Box>
            <Box sx={{ display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, gap: 1.5, mb: 1.5 }}><Search c={c} /><Add c={c} /></Box>
            {children}
        </Box>
    </Box>
</>;

export const Toolbar = ({ variant, ...p }: Props & { variant: string }) => variant === 'B' ? <VariantB {...p} /> : variant === 'C' ? <VariantC {...p} /> : <VariantA {...p} />;
