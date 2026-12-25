// PROTOTYPE for issue #1890. Three variants of /quotes, switchable via ?variant=
import { Box, Button, Typography } from '@mui/material';
import { useStore } from './store';
import { Byline, Face, Logo, Page, Switcher, useVariant } from './shared';

const useQuotes = () => {
    const s = useStore();
    return s.items.filter(i => i.kind === 'quote' && i.published).map(i => ({ id: i.id, f: i.published, reply: s.replies.find(r => r.id === i.replyId) }));
};
const INTRO = 'What people say after running an election on BetterVoting.';

// A: masonry of cards, every quote equal, height follows the text
const VariantA = () => <Page title='What people say' intro={INTRO}>
    <Box sx={{ columnCount: { xs: 1, sm: 2, md: 3 }, columnGap: 2 }}>
        {useQuotes().map(({ id, f }) => <Box key={id} component='figure' sx={{ breakInside: 'avoid', m: 0, mb: 2, p: 2.5, bgcolor: 'lightShade.main', borderRadius: 2 }}>
            <Typography component='blockquote' sx={{ m: 0, mb: 2, fontSize: 17 }}>“{f.text}”</Typography>
            <Box component='figcaption' sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}><Face f={f} /><Byline f={f} /></Box>
        </Box>)}
    </Box>
</Page>;

// B: one column, big type. Quotes with a photo lead; the rest follow as a compact list
const VariantB = () => {
    const quotes = useQuotes();
    return <Page title='What people say' intro={INTRO} width={860}>
        {quotes.filter(q => q.f.photo).map(({ id, f }, n) => <Box key={id} component='figure' sx={{ m: 0, mb: 8, display: 'flex', gap: 4, alignItems: 'flex-start', flexDirection: { xs: 'column', sm: n % 2 ? 'row-reverse' : 'row' } }}>
            <Box component='img' src={f.photo} alt='' sx={{ width: { xs: 110, sm: 190 }, borderRadius: 2 }} />
            <Box>
                <Typography component='blockquote' sx={{ m: 0, mb: 2, fontSize: { xs: 21, sm: 27 }, lineHeight: 1.35 }}>“{f.text}”</Typography>
                <Byline f={f} />
            </Box>
        </Box>)}
        <Typography variant='h5' component='h2' sx={{ mb: 2 }}>More from election admins</Typography>
        {quotes.filter(q => !q.f.photo).map(({ id, f }) => <Box key={id} component='figure' sx={{ m: 0, py: 2, borderTop: '1px solid #ddd', display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' }, gap: 2 }}>
            <Typography component='blockquote' sx={{ m: 0, fontSize: 17 }}>“{f.text}”</Typography><Byline f={f} />
        </Box>)}
    </Page>;
};

// C: organized by who is speaking, for a customer looking for someone like them
const VariantC = () => {
    const quotes = useQuotes();
    const sectors = [...new Set(quotes.map(q => q.reply?.sector ?? 'Everyone else'))].sort((a, b) => a === 'Everyone else' ? 1 : b === 'Everyone else' ? -1 : a.localeCompare(b));
    return <Page title='What people say' intro='Find an organization like yours.'>
        <Box component='nav' aria-label='Sectors' sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 4 }}>
            {sectors.map(s => <Button key={s} variant='outlined' size='small' sx={{ textTransform: 'none' }} onClick={() => document.getElementById(`s-${s}`)?.scrollIntoView({ behavior: 'smooth' })}>{s}</Button>)}
        </Box>
        {sectors.map(s => <Box key={s} id={`s-${s}`} sx={{ mb: 5, scrollMarginTop: 80 }}>
            <Typography variant='h5' component='h2' sx={{ borderBottom: '2px solid', pb: 1 }}>{s}</Typography>
            {quotes.filter(q => (q.reply?.sector ?? 'Everyone else') === s).map(({ id, f, reply }) => <Box key={id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '220px 1fr' }, gap: 3, py: 3, borderBottom: '1px solid #ddd' }}>
                <Box><Logo f={f} h={70} />{reply && <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 1 }}>{reply.voters} voters, {reply.methods}</Typography>}</Box>
                <Box><Typography component='blockquote' sx={{ m: 0, mb: 1.5, fontSize: 19 }}>“{f.text}”</Typography><Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}><Face f={f} size={40} /><Byline f={f} /></Box></Box>
            </Box>)}
        </Box>)}
    </Page>;
};

const PrototypeQuotes = () => {
    const v = useVariant();
    return <>{v === 'A' && <VariantA />}{v === 'B' && <VariantB />}{v === 'C' && <VariantC />}<Switcher names={{ A: 'Card wall', B: 'Photos lead', C: 'By sector' }} /></>;
};
export default PrototypeQuotes;
