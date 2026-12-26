// PROTOTYPE for issue #1890. Extra made-up organizations so the logo wall has a realistic number of rows.
// Kept out of store.ts so the quotes and dashboard prototypes don't change.
import { Fields, photo, svg } from './store';

export type Org = { id: string; org: string; logo?: string; sector?: string; quotes: Fields[]; elections: Fields[] };

const q = (text: string, name: string, title?: string, face?: string): Fields => ({ text, name, title, photo: face });
const e = (electionTitle: string, voters: number, methods: string): Fields => ({ electionTitle, voters, methods });
const word = (w: number, text: string, color: string, extra = '') => svg(w, 70, `${extra}<text x="${extra ? 78 : 4}" y="48" font-size="36" fill="${color}">${text}</text>`);

export const EXTRA: Org[] = [
    { id: 'x1', org: 'Harbor Relief', sector: 'Nonprofit', logo: svg(320, 70, '<path d="M8 50q16-16 32 0t32 0" stroke="#0b7285" stroke-width="8" fill="none"/><path d="M40 8v30M24 24h32" stroke="#0b7285" stroke-width="7"/><text x="90" y="46" font-size="27" fill="#0b7285">Harbor Relief</text>'),
        quotes: [q('Three offices, two time zones, one link. Everyone voted.', 'Sofia Lindqvist', 'Director', photo('#cfe6e6', '#f0c9a8', '#c9a14a'))], elections: [e('Regional Council', 146, 'STAR')] },
    { id: 'x2', org: 'Metro Teachers Guild', sector: 'Union', logo: svg(180, 120, '<rect width="180" height="120" rx="8" fill="#b3541e"/><text x="90" y="52" font-size="30" fill="#fff" text-anchor="middle">METRO</text><text x="90" y="88" font-size="19" fill="#ffe0b0" text-anchor="middle">Teachers Guild</text>'),
        quotes: [
            q('We compared four tools. This was the only one where our members understood both the ballot and the results.', 'Omar Haddad', 'Elections Coordinator', photo('#f2e2b8', '#a8714a', '#222')),
            q('Turnout went up and the phone calls to my office went down.', 'Renee Castillo', 'Guild President'),
        ], elections: [e('Executive Board', 2310, 'STAR-PR'), e('Contract Priorities', 1874, 'STAR'), e('Building Reps', 960, 'Approval')] },
    { id: 'x3', org: 'Tidepool', sector: 'Open source and tech', logo: word(270, 'tidepool', '#12609c', '<circle cx="36" cy="35" r="28" fill="#12609c"/><path d="M14 38q11-12 22 0t22 0" stroke="#fff" stroke-width="7" fill="none"/>'),
        quotes: [q('We rank feature requests with it every quarter.', 'Ines Duarte', 'Community Lead', photo('#d5e6f5', '#c68b62', '#3b2417'))], elections: [e('Roadmap Q3', 412, 'STAR'), e('Roadmap Q4', 538, 'STAR')] },
    { id: 'x4', org: 'Riverbend Library', sector: 'Government', logo: svg(150, 160, '<path d="M15 20q30-14 60 6q30-20 60-6v80q-30-14-60 6q-30-20-60-6z" fill="#7a2e55"/><path d="M75 26v80" stroke="#fff" stroke-width="5"/><text x="75" y="145" font-size="22" fill="#7a2e55" text-anchor="middle">Riverbend</text>'),
        quotes: [], elections: [e('Pick the Summer Read', 684, 'Ranked Robin')] },
    { id: 'x5', org: 'Kestrel Cycles', sector: 'Business', logo: word(330, 'KESTREL', '#d9480f', '<path d="M4 54L34 12l34 42-34-16z" fill="#d9480f"/>'), quotes: [], elections: [] },
    { id: 'x6', org: 'Greenline Party of Marlow', sector: 'Political', logo: svg(230, 110, '<rect y="78" width="230" height="12" fill="#2b8a3e"/><text x="115" y="60" font-size="42" fill="#2b8a3e" text-anchor="middle">Greenline</text>'),
        quotes: [q('Nobody had to vote against their favorite to stop someone else.', 'Peter Vance', 'County Chair')], elections: [e('Primary Straw Poll', 3120, 'STAR')] },
    { id: 'x7', org: 'Saltmarsh Brewing', sector: 'Business', logo: svg(160, 160, '<circle cx="80" cy="80" r="76" fill="#22333b"/><path d="M58 40h36v70H58zM94 54h18v36H94" fill="none" stroke="#eab464" stroke-width="8"/><text x="80" y="136" font-size="16" fill="#eab464" text-anchor="middle">SALTMARSH</text>'),
        quotes: [q('Our regulars picked the winter beer. It sold out in a week.', 'Cass Morgan', 'Head Brewer', photo('#ead9bf', '#e4b48f', '#7a3b1d'))], elections: [e('Name the Winter Ale', 291, 'Approval')] },
    { id: 'x8', org: 'Pinecrest Homeowners', sector: 'Club or community', logo: svg(250, 100, '<path d="M50 8L16 52h18L10 84h80L66 52h18z" fill="#2f5d50"/><text x="106" y="50" font-size="26" fill="#2f5d50">Pinecrest</text><text x="106" y="78" font-size="16" fill="#777">Homeowners</text>'),
        quotes: [], elections: [e('Board Election', 88, 'STAR-PR'), e('Pool Hours', 61, 'STAR')] },
    { id: 'x9', org: 'Orbit Makerspace', sector: 'Club or community', logo: word(230, 'ORBIT', '#5f3dc4', '<circle cx="36" cy="35" r="13" fill="#5f3dc4"/><ellipse cx="36" cy="35" rx="32" ry="13" fill="none" stroke="#5f3dc4" stroke-width="5" transform="rotate(-25 36 35)"/>'),
        quotes: [q('Setting it up took less time than the argument about whether to vote.', 'Theo Park', 'Keyholder')], elections: [] },
    { id: 'x10', org: 'Wexford Graduate Union', sector: 'Union', logo: svg(300, 90, '<rect width="90" height="90" fill="#0c2340"/><text x="45" y="62" font-size="48" fill="#ffb81c" text-anchor="middle">W</text><text x="104" y="42" font-size="24" fill="#0c2340">Wexford</text><text x="104" y="72" font-size="20" fill="#0c2340">Grad Union</text>'),
        quotes: [q('The results page settled every question before the meeting did.', 'Amara Singh', 'Bargaining Chair', photo('#dfe3ee', '#9a6340', '#17131a'))], elections: [e('Bargaining Committee', 1450, 'STAR-PR')] },
    { id: 'x11', org: 'Lantern Theatre', sector: 'Nonprofit', logo: svg(120, 190, '<path d="M40 30q20-30 40 0" stroke="#a61e4d" stroke-width="7" fill="none"/><path d="M30 34h60l12 90H18z" fill="#a61e4d"/><circle cx="60" cy="82" r="18" fill="#ffe066"/><text x="60" y="158" font-size="22" fill="#a61e4d" text-anchor="middle">Lantern</text><text x="60" y="182" font-size="17" fill="#a61e4d" text-anchor="middle">Theatre</text>'),
        quotes: [q('We chose the whole season in one evening.', 'Noor Aziz', 'Artistic Director', photo('#f3d6e0', '#bf8660', '#20140f'))], elections: [e('Season Selection', 47, 'STAR')] },
    { id: 'x12', org: 'Brightwater Schools', sector: 'Education', logo: word(390, 'Brightwater', '#e67700', '<circle cx="36" cy="35" r="16" fill="#e67700"/><path d="M36 4v10M36 56v10M5 35h10M57 35h10" stroke="#e67700" stroke-width="6"/>'),
        quotes: [], elections: [e('Mascot Vote', 2745, 'STAR')] },
    { id: 'x13', org: 'Cobalt Data', sector: 'Open source and tech', logo: word(290, 'cobalt/db', '#1c3faa'), quotes: [], elections: [] },
    { id: 'x14', org: 'Fernhill Community Garden', sector: 'Club or community', quotes: [q('Even the people whose plan lost said it was fair.', 'Gil Santos', 'Plot Coordinator')], elections: [e('New Plot Layout', 33, 'STAR')] },
];
