// PROTOTYPE #1888: a stand-in for /dataset so the form's example link goes somewhere. The real layout is described in issue #1891.
// #1889: now reads the dashboard's data, so turning off dataset consent or uploading ballots shows here.
import { Box, Link, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { inDataset, useStore } from '../Prototype1890/store';
import { Switcher } from '../Prototype1890/shared';

const PrototypeDataset = () => {
    const s = useStore();
    return <Box sx={{ maxWidth: 1000, mx: 'auto', px: 2, py: 5, overflowX: 'auto' }}>
        <Typography variant='h3' component='h1'>Dataset</Typography>
        <Typography sx={{ mt: 1, mb: 3, fontSize: 18 }}>Anonymized ballots from real elections, free for anyone to download and study.</Typography>
        <Table>
            <TableHead><TableRow>{['Election', 'Ended', 'Voters', 'Voting method', 'Download'].map(h => <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>)}</TableRow></TableHead>
            <TableBody>{s.replies.filter(r => inDataset(s, r)).map(r => <TableRow key={r.id}>
                <TableCell>{r.elsewhere && !r.sourceUrl ? r.election : <Link href={r.elsewhere ? r.sourceUrl : `/${r.id}/results`}>{r.election}</Link>}</TableCell>
                <TableCell>{r.ended}</TableCell><TableCell>{r.voters}</TableCell><TableCell>{r.methods}</TableCell><TableCell>CSV, JSON</TableCell>
            </TableRow>)}</TableBody>
        </Table>
        <Switcher names={{ A: 'Dataset stand-in' }} />
    </Box>;
};
export default PrototypeDataset;
