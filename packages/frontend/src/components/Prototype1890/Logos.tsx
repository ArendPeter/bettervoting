// PROTOTYPE for issue #1890. Three variants of /logos, switchable via ?variant=
import { Box, Typography } from '@mui/material';
import { useStore } from './store';
import { Logo, Page, Switcher, useVariant } from './shared';

const useLogos = () => {
    const s = useStore();
    return s.items.filter(i => i.kind === 'logo' && i.published).map(i => {
        const reply = s.replies.find(r => r.id === i.replyId);
        return { id: i.id, f: i.published, reply, quote: s.items.find(q => q.kind === 'quote' && q.published && q.replyId === i.replyId)?.published };
    });
};
const TITLE = 'Organizations that trust BetterVoting';

// A: one even wall. An organization with no logo gets a tile with its name in it
const VariantA = () => <Page title={TITLE}>
    <Box sx={{ mt: 4, display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2 }}>
        {useLogos().map(({ id, f }) => <Box key={id} sx={{ height: 130, p: 2, border: '1px solid #ddd', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}><Logo f={f} h={90} /></Box>)}
    </Box>
</Page>;

// B: logos on top with no boxes, then a plain list naming everyone who has no logo
const VariantB = () => {
    const logos = useLogos();
    return <Page title={TITLE}>
        <Box sx={{ my: 6, display: 'flex', flexWrap: 'wrap', gap: { xs: 4, sm: 7 }, alignItems: 'center', justifyContent: 'center' }}>
            {logos.filter(l => l.f.logo).map(({ id, f }) => <Box key={id} sx={{ maxWidth: 230 }}><Logo f={f} h={84} /></Box>)}
        </Box>
        <Typography variant='h5' component='h2' sx={{ mb: 2 }}>Also trusted by</Typography>
        <Box component='ul' sx={{ columnCount: { xs: 1, sm: 2, md: 3 }, pl: 3 }}>{logos.filter(l => !l.f.logo).map(({ id, f }) => <li key={id}>{f.org}</li>)}</Box>
    </Page>;
};

// C: a row per organization, with what they did and what they said. Doubles as a lighter /quotes
const VariantC = () => <Page title={TITLE} width={960}>
    <Box sx={{ mt: 3 }}>{useLogos().map(({ id, f, reply, quote }) => <Box key={id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '200px 1fr' }, gap: 3, alignItems: 'center', py: 3, borderTop: '1px solid #ddd' }}>
        <Box sx={{ display: 'flex', justifyContent: { sm: 'center' } }}><Logo f={f} h={80} nameFallback={false} /></Box>
        <Box>
            <Typography variant='h6' component='h2' sx={{ m: 0 }}>{f.org}</Typography>
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{[reply?.sector, reply && `${reply.voters} voters`, reply?.methods].filter(Boolean).join(' · ')}</Typography>
            {quote && <Typography sx={{ mt: 1 }}>“{quote.text}” <Box component='span' sx={{ color: 'text.secondary' }}>{quote.name}</Box></Typography>}
        </Box>
    </Box>)}</Box>
</Page>;

const PrototypeLogos = () => {
    const v = useVariant();
    return <>{v === 'A' && <VariantA />}{v === 'B' && <VariantB />}{v === 'C' && <VariantC />}<Switcher names={{ A: 'Even wall', B: 'Logos, then names', C: 'Row per organization' }} /></>;
};
export default PrototypeLogos;
