// PROTOTYPE for issue #1889. The dashboard's search, filters and add button, with the filters as tabs on the table.
// Rejected arrangements are in this branch's history.
import { Box, Button, Checkbox, FormControlLabel, IconButton, InputAdornment, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import SearchIcon from '@mui/icons-material/Search';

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

export const Toolbar = ({ c, intro, children }: Props) => <>
    <Heading intro={intro}><Add c={c} /></Heading>
    <Box sx={{ display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, gap: 2, alignItems: 'center' }}><Search c={c} /><FilteredView c={c} /></Box>
    <Tabs value={c.filter} onChange={(_, f) => c.setFilter(f)} variant='scrollable' allowScrollButtonsMobile aria-label='Filter organizations' sx={{ mt: 1, borderBottom: '1px solid #ddd' }}>
        {c.filters.map(f => <Tab key={f.name} value={f.name} sx={{ textTransform: 'none', fontSize: 15 }} label={<span>{f.name} <Box component='span' sx={{ opacity: 0.7, fontWeight: 400 }}>{f.count}</Box></span>} />)}
    </Tabs>
    {children}
</>;
