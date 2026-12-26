// PROTOTYPE for issue #1890. The chosen /quotes layout: round 2's variant A1, after fleetdm.com.
// Earlier variants are in this branch's history.
import { Box, Typography } from '@mui/material';
import { useStore } from './store';
import { Logo, Page, Switcher, useVariant } from './shared';
import { FaceOrInitials, FeaturedQuote, Person } from './FeaturedQuote';

// Newest first. The real page should sort by when a quote was first approved, so an edit doesn't move it.
const useQuotes = () => useStore().items.filter(i => i.kind === 'quote' && i.published).sort((a, b) => a.days - b.days).map(i => ({ id: i.id, f: i.published }));

const QuotesPage = () => <Page title='What people say' intro='What people say after running an election on BetterVoting.'>
    <Box sx={{ columnCount: { xs: 1, sm: 2, md: 3 }, columnGap: '20px' }}>
        {useQuotes().map(({ id, f }) => <Box key={id} component='figure' sx={{ breakInside: 'avoid', m: 0, mb: '20px', p: 3, border: '1px solid #ddd', borderRadius: 4 }}>
            {f.logo && <Box sx={{ mb: 2 }}><Logo f={f} h={40} /></Box>}
            <Typography component='blockquote' sx={{ m: 0, fontSize: 16, lineHeight: 1.5 }}>“{f.text}”</Typography>
            <Box component='figcaption' sx={{ display: 'flex', gap: 2, alignItems: 'center', mt: 2.5 }}><FaceOrInitials f={f} size={72} /><Person f={f} /></Box>
        </Box>)}
    </Box>
</Page>;

const FeaturedPreview = () => <Page title='FeaturedQuote component' width={860}><FeaturedQuote f={useQuotes().find(q => q.id === 'pq1').f} /></Page>;

const PrototypeQuotes = () => {
    const featured = useVariant() === 'featured';
    return <>{featured ? <FeaturedPreview /> : <QuotesPage />}<Switcher names={{ A: 'Chosen page', featured: 'FeaturedQuote component' }} /></>;
};
export default PrototypeQuotes;
