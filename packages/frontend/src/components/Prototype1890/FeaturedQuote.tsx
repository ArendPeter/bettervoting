// PROTOTYPE for issue #1890.
// FeaturedQuote highlights one quote (round 2's variant A3). No page uses it yet: it is saved for
// featuring individual quotes elsewhere on the site. /quotes shares its person and photo parts.
import { Box, Typography } from '@mui/material';
import { Fields } from './store';
import { Face, Logo } from './shared';

const COLORS = ['#355c7d', '#6c5b7b', '#2f6f62', '#8a4f3d'];

export const FaceOrInitials = ({ f, size }: { f: Fields; size: number }) => f.photo ? <Face f={f} size={size} /> :
    <Box aria-hidden sx={{ width: size, height: size, flexShrink: 0, borderRadius: '50%', bgcolor: COLORS[f.name.length % COLORS.length], color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.36, fontWeight: 700 }}>
        {f.name.split(' ').map(w => w[0]).slice(0, 2).join('')}
    </Box>;

// The organization's name always shows, because some logos can't be read at this size
export const Person = ({ f }: { f: Fields }) => <Box>
    <Typography sx={{ fontWeight: 700, fontSize: 17 }}>{f.name}</Typography>
    {f.title && <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{f.title}</Typography>}
    {f.org && <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{f.org}</Typography>}
    {f.sourceUrl && <a href={f.sourceUrl} style={{ fontSize: 14 }}>Source</a>}
</Box>;

export const FeaturedQuote = ({ f }: { f: Fields }) => <Box component='figure' sx={{ m: 0, py: 4, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 2, sm: 5 }, alignItems: { xs: 'flex-start', sm: 'center' } }}>
    <FaceOrInitials f={f} size={134} />
    <Box>
        <Typography component='blockquote' sx={{ m: 0, fontSize: 20, lineHeight: 1.5 }}>“{f.text}”</Typography>
        <Box component='figcaption' sx={{ mt: 2 }}><Person f={f} />{f.logo && <Box sx={{ mt: 1.5 }}><Logo f={f} h={36} /></Box>}</Box>
    </Box>
</Box>;
