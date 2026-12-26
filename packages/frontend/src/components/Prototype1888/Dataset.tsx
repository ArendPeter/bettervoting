// PROTOTYPE #1888: a stand-in for /dataset so the form's example link goes somewhere. Made-up data; the real layout is described in issue #1891.
import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';

const ROWS = [
    ['Regional Council', '2026-11-14', '146', 'STAR'], ['Tabletop Club game of the year', '2026-11-02', '38', 'Approval'],
    ['Local 212 steward election', '2026-10-21', '512', 'Ranked Robin'], ['Docs working group chairs', '2026-10-09', '27', 'STAR'],
];
const PrototypeDataset = () => <Box sx={{ maxWidth: 1000, mx: 'auto', px: 2, py: 5, overflowX: 'auto' }}>
    <Typography variant='h3' component='h1'>Dataset</Typography>
    <Typography sx={{ mt: 1, mb: 3, fontSize: 18 }}>Anonymized ballots from real elections, free for anyone to download and study.</Typography>
    <Table>
        <TableHead><TableRow>{['Election', 'Ended', 'Voters', 'Voting method', 'Download'].map(h => <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>)}</TableRow></TableHead>
        <TableBody>{ROWS.map(r => <TableRow key={r[0]}>{r.map(c => <TableCell key={c}>{c}</TableCell>)}<TableCell>CSV, JSON</TableCell></TableRow>)}</TableBody>
    </Table>
</Box>;
export default PrototypeDataset;
