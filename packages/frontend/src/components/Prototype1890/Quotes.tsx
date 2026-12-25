// PROTOTYPE for issue #1890. Round 2 of /quotes, switchable via ?variant=
// A won round 1 (B "Photos lead" and C "By sector" are in this branch's history).
// A1-A3 split off A to feature the face, name, title and organization logo, after fleetdm.com.
// ?face=none shows what happens if a missing photo is simply left out instead of replaced by initials.
import { Box, Button, Typography } from '@mui/material';
import { useSearchParams } from 'react-router-dom';
import { Fields, useStore } from './store';
import { Byline, Face, Logo, Page, Switcher, useVariant } from './shared';

const useQuotes = () => useStore().items.filter(i => i.kind === 'quote' && i.published).map(i => ({ id: i.id, f: i.published }));
const useInitials = () => useSearchParams()[0].get('face') !== 'none';
const INTRO = 'What people say after running an election on BetterVoting.';
const COLORS = ['#355c7d', '#6c5b7b', '#2f6f62', '#8a4f3d'];

const FaceOrInitials = ({ f, size }: { f: Fields; size: number }) => {
    const initials = useInitials();
    if (f.photo) return <Face f={f} size={size} />;
    if (!initials) return null;
    return <Box aria-hidden sx={{ width: size, height: size, flexShrink: 0, borderRadius: '50%', bgcolor: COLORS[f.name.length % COLORS.length], color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.36, fontWeight: 700 }}>
        {f.name.split(' ').map(w => w[0]).slice(0, 2).join('')}
    </Box>;
};
const Text = ({ f, size }: { f: Fields; size: number }) => <Typography component='blockquote' sx={{ m: 0, fontSize: size, lineHeight: 1.5 }}>“{f.text}”</Typography>;
// The organization shows once: as its logo, or as text when there is no logo
const Person = ({ f, size = 17 }: { f: Fields; size?: number }) => <Box>
    <Typography sx={{ fontWeight: 700, fontSize: size }}>{f.name}</Typography>
    {f.title && <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{f.title}</Typography>}
    {!f.logo && f.org && <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{f.org}</Typography>}
    {f.sourceUrl && <a href={f.sourceUrl} style={{ fontSize: 14 }}>Source</a>}
</Box>;
const Wall = ({ children }: { children: React.ReactNode }) => <Box sx={{ columnCount: { xs: 1, sm: 2, md: 3 }, columnGap: '20px' }}>{children}</Box>;
const card = { breakInside: 'avoid', m: 0, mb: '20px', p: 3, border: '1px solid #ddd', borderRadius: 4 } as const;

const VariantA = () => <Page title='What people say' intro={INTRO}><Wall>
    {useQuotes().map(({ id, f }) => <Box key={id} component='figure' sx={{ breakInside: 'avoid', m: 0, mb: 2, p: 2.5, bgcolor: 'lightShade.main', borderRadius: 2 }}>
        <Typography component='blockquote' sx={{ m: 0, mb: 2, fontSize: 17 }}>“{f.text}”</Typography>
        <Box component='figcaption' sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}><Face f={f} /><Byline f={f} /></Box>
    </Box>)}
</Wall></Page>;

// A1: closest to Fleet's wall. Logo, quote, then the person
const VariantA1 = () => <Page title='What people say' intro={INTRO}><Wall>
    {useQuotes().map(({ id, f }) => <Box key={id} component='figure' sx={card}>
        {f.logo && <Box sx={{ mb: 2 }}><Logo f={f} h={40} /></Box>}
        <Text f={f} size={16} />
        <Box component='figcaption' sx={{ display: 'flex', gap: 2, alignItems: 'center', mt: 2.5 }}><FaceOrInitials f={f} size={72} /><Person f={f} /></Box>
    </Box>)}
</Wall></Page>;

// A2: the person comes first. A large face heads every card and the logo signs it off
const VariantA2 = () => <Page title='What people say' intro={INTRO}><Wall>
    {useQuotes().map(({ id, f }) => <Box key={id} component='figure' sx={{ ...card, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <FaceOrInitials f={f} size={128} />
        <Box component='figcaption' sx={{ mt: 1.5, mb: 2 }}><Person f={f} size={19} /></Box>
        <Text f={f} size={16} />
        {f.logo && <Box sx={{ mt: 2.5 }}><Logo f={f} h={40} /></Box>}
    </Box>)}
</Wall></Page>;

// A3: Fleet's single featured quote, repeated as a plain list. Every quote gets the featured treatment
const VariantA3 = () => <Page title='What people say' intro={INTRO} width={860}>
    {useQuotes().map(({ id, f }) => <Box key={id} component='figure' sx={{ m: 0, py: 4, borderTop: '1px solid #ddd', display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 2, sm: 5 }, alignItems: { xs: 'flex-start', sm: 'center' } }}>
        <FaceOrInitials f={f} size={134} />
        <Box>
            <Text f={f} size={20} />
            <Box component='figcaption' sx={{ mt: 2 }}><Person f={f} />{f.logo && <Box sx={{ mt: 1.5 }}><Logo f={f} h={36} /></Box>}</Box>
        </Box>
    </Box>)}
</Page>;

const PrototypeQuotes = () => {
    const v = useVariant();
    const [params, setParams] = useSearchParams();
    const initials = useInitials();
    return <>
        {v === 'A' && <VariantA />}{v === 'A1' && <VariantA1 />}{v === 'A2' && <VariantA2 />}{v === 'A3' && <VariantA3 />}
        <Switcher names={{ A: 'Card wall', A1: 'Logo, quote, person', A2: 'Face first', A3: 'Featured list' }} extra={v !== 'A' &&
            <Button size='small' sx={{ color: '#ffd54a', textTransform: 'none' }} onClick={() => { params.set('face', initials ? 'none' : 'initials'); setParams(params, { replace: true }); }}>No photo: {initials ? 'initials' : 'left out'}</Button>} />
    </>;
};
export default PrototypeQuotes;
