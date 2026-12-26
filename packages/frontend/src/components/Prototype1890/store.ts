// PROTOTYPE for issue #1890. Throwaway: in-memory only, all people and organizations are made up.
import { useSyncExternalStore } from 'react';

export const svg = (w: number, h: number, body: string) =>
    `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Verdana,sans-serif" font-weight="bold">${body}</svg>`)}`;

// Deliberately awkward shapes: wide, tall, square, JPEG-style white box, and white-on-transparent
const LOGOS = {
    coop: svg(320, 90, '<circle cx="45" cy="45" r="36" fill="#3f7d3a"/><path d="M45 70V30M45 45l-16-14M45 45l16-14" stroke="#fff" stroke-width="6"/><text x="95" y="42" font-size="26" fill="#3f7d3a">Cedar Valley</text><text x="95" y="72" font-size="22" fill="#666">Food Co-op</text>'),
    union: svg(140, 200, '<path d="M10 10h120v110l-60 70-60-70z" fill="#1d3f72"/><text x="70" y="75" font-size="34" fill="#fff" text-anchor="middle">TWA</text><text x="70" y="110" font-size="18" fill="#f3c13a" text-anchor="middle">LOCAL 88</text>'),
    oss: svg(200, 200, '<rect width="200" height="200" rx="36" fill="#6a3fb5"/><path d="M60 60l-30 40 30 40M140 60l30 40-30 40M115 50L85 150" stroke="#fff" stroke-width="14" fill="none"/>'),
    chess: svg(780, 70, '<text x="0" y="50" font-size="44" fill="#111">NORTHSIDE CHESS LEAGUE</text>'),
    party: svg(260, 120, '<rect width="260" height="120" fill="#fff"/><path d="M40 20l10 26h28L56 62l8 28-24-17-24 17 8-28L2 46h28z" fill="#c8322b"/><text x="92" y="56" font-size="27" fill="#c8322b">Forward</text><text x="92" y="88" font-size="27" fill="#1d3f72">Lakeshore</text>'),
    white: svg(300, 90, '<text x="150" y="58" font-size="40" fill="#ffffff" text-anchor="middle">lumen lab</text>'),
    harbor: svg(320, 70, '<path d="M8 50q16-16 32 0t32 0" stroke="#0b7285" stroke-width="8" fill="none"/><path d="M40 8v30M24 24h32" stroke="#0b7285" stroke-width="7"/><text x="90" y="46" font-size="27" fill="#0b7285">Harbor Relief</text>'),
    teachers: svg(180, 120, '<rect width="180" height="120" rx="8" fill="#b3541e"/><text x="90" y="52" font-size="30" fill="#fff" text-anchor="middle">METRO</text><text x="90" y="88" font-size="19" fill="#ffe0b0" text-anchor="middle">Teachers Guild</text>'),
    school: svg(200, 200, '<circle cx="100" cy="100" r="92" fill="none" stroke="#8a1f3d" stroke-width="10"/><text x="100" y="95" font-size="30" fill="#8a1f3d" text-anchor="middle">Alder</text><text x="100" y="128" font-size="22" fill="#8a1f3d" text-anchor="middle">College</text>'),
};
export const photo = (bg: string, skin: string, hair: string) => svg(120, 120, `<rect width="120" height="120" fill="${bg}"/><circle cx="60" cy="44" r="27" fill="${hair}"/><circle cx="60" cy="52" r="21" fill="${skin}"/><path d="M16 120c0-32 20-42 44-42s44 10 44 42z" fill="${hair}"/>`);

export const SECTORS = ['Political', 'Union', 'Club', 'Open source']; // as settled in #1894

export type Kind = 'quote' | 'logo' | 'election';
export type Fields = {
    text?: string; name?: string; title?: string; org?: string; photo?: string; logo?: string; sourceUrl?: string;
    electionTitle?: string; voters?: number; methods?: string; research?: boolean;
};
// An item has one current version: `published` if staff approved it, otherwise `pending` (waiting, or hidden when `denied`).
export type Item = { id: string; kind: Kind; replyId?: string; published?: Fields; pending?: Fields; denied?: boolean; original?: string; by: string; days: number; note?: string }; // note: from the staff member who added it
// #1889: one line of "who entered what". Only the team sees these
export type LogEntry = { by: string; days: number; what: string[]; note?: string };
export type BallotFile = { name: string; ballots: number; maxBallots: number; races: number; title: string; methods: string; ended: string }; // maxBallots: in the race with the most
export type Consent = 'yes' | 'no' | 'unanswered';
export type Reply = { log?: LogEntry[]; elsewhere?: boolean; sourceUrl?: string; file?: BallotFile; privateResults?: boolean; orgByStaff?: boolean; id: string; email: string; answer: 'yes' | 'no' | 'none'; election: string; voters: number; methods: string; ended: string; org?: string; sector?: string; caseStudy?: boolean; feedback?: string; days: number; duplicateOf?: string; read?: boolean; account?: string; declinedFacts?: boolean; state?: 'draft' | 'finalized' | 'open' | 'archived' }; // no state means closed // account: id of the first reply from the same organization
export type State = { items: Item[]; replies: Reply[] };

const E = 'Email link';
const seed = (): State => ({
    replies: [
        { id: 'r1', email: 'maya@cedarvalley.example', answer: 'yes', election: 'Board of Directors 2026', voters: 412, methods: 'STAR-PR', ended: 'Dec 12', org: 'Cedar Valley Food Co-op', caseStudy: true, days: 9 },
        { id: 'r2', email: 'devon@twa88.example', answer: 'yes', election: 'Shop Steward Election', voters: 168, methods: 'STAR', ended: 'Dec 15', org: 'Transit Workers Local 88', caseStudy: true, feedback: 'Members on older phones had trouble finding the submit button.', days: 6 },
        { id: 'r3', email: 'jules@mail.example', answer: 'yes', election: 'Where should we go in July??', voters: 11, methods: 'STAR', ended: 'Dec 17', days: 5 },
        { id: 'r4', email: 'treasurer@cedarvalley.example', answer: 'yes', election: 'Bylaw changes', voters: 230, methods: 'Approval', ended: 'Dec 18', org: 'Cedar Valley Co-op', caseStudy: false, days: 4, duplicateOf: 'Cedar Valley Food Co-op' },
        { id: 'r5', email: 'sam@hoa.example', answer: 'no', election: 'HOA President', voters: 54, methods: 'Ranked Robin', ended: 'Dec 19', feedback: 'It worked well, but our board would rather not be named anywhere.', declinedFacts: true, caseStudy: false, privateResults: true, days: 3 },
        { id: 'r6', email: 'priya@quillkit.example', answer: 'yes', election: 'Steering Committee', voters: 77, methods: 'STAR, Approval', ended: 'Dec 20', org: 'QuillKit', sector: 'Open source', days: 1 },
        { id: 'p1', email: 'li@northsidechess.example', answer: 'yes', election: 'Club Officers', voters: 39, methods: 'STAR', ended: 'Oct 4', org: 'Northside Chess League', sector: 'Club', days: 70, read: true },
        { id: 'p2', email: 'info@forwardlakeshore.example', answer: 'yes', election: 'Endorsement Vote', voters: 1204, methods: 'STAR', ended: 'Oct 22', org: 'Forward Lakeshore', sector: 'Political', caseStudy: true, days: 55, read: true, log: [{ by: 'Ines', days: 31, what: ['Case study: yes'], note: 'Harriet said yes on our Nov 23 call.' }] },
        { id: 'p3', email: 'office@alder.example', answer: 'yes', election: 'Student Senate', voters: 860, methods: 'STAR-PR', ended: 'Nov 2', org: 'Alder College Student Government', days: 44, read: true, declinedFacts: true, caseStudy: false },
        { id: 'p4', email: 'hey@lumenlab.example', answer: 'yes', election: 'Team name', voters: 24, methods: 'Approval', ended: 'Nov 9', org: 'Lumen Lab', days: 39, read: true },
        { id: 'p5', email: 'kit@tenants.example', answer: 'yes', election: 'Organizing Committee', voters: 95, methods: 'STAR', ended: 'Nov 16', org: 'Eastgate Tenants Association', days: 33, read: true },
        // later elections from organizations that already replied once
        { id: 'x1', account: 'p1', email: 'li@northsidechess.example', answer: 'yes', election: 'Team Captains 2027', voters: 31, methods: 'STAR', ended: 'Dec 21', org: 'Northside Chess League', days: 2 },
        { id: 'x2', account: 'p1', email: 'li@northsidechess.example', answer: 'yes', election: 'Tournament Dates', voters: 26, methods: 'Approval', ended: 'Nov 28', org: 'Northside Chess League', days: 24, read: true },
        { id: 'x3', account: 'p2', email: 'info@forwardlakeshore.example', answer: 'yes', election: 'Platform Priorities', voters: 640, methods: 'STAR-PR', ended: 'Nov 30', org: 'Forward Lakeshore', days: 22, read: true },
        // ended elections with no reply. All we have is the owner's email from Keycloak and the election itself
        { id: 'n1', email: 'rowan@mapleridge.example', answer: 'none', election: 'Garden Plot Rules', voters: 34, methods: 'STAR', ended: 'Dec 19', days: 5 },
        { id: 'n2', account: 'n1', email: 'rowan@mapleridge.example', answer: 'none', election: 'Spring Workday', voters: 19, methods: 'Approval', ended: 'Oct 30', days: 55 },
        { id: 'n3', email: 'casey@mail.example', answer: 'none', election: 'Best Pizza in Town', voters: 12, methods: 'Ranked Robin', ended: 'Dec 8', days: 16 },
        { id: 'n4', account: 'p5', email: 'kit@tenants.example', answer: 'none', election: 'Rent Strike Demands', voters: 121, methods: 'STAR-PR', ended: 'Dec 14', org: 'Eastgate Tenants Association', days: 10 },
        // #1889: run somewhere other than BetterVoting, entered by staff
        { id: 'o1', elsewhere: true, email: '', answer: 'none', election: 'Harbor Relief Board 2025', voters: 63, methods: 'STAR', ended: 'Nov 20, 2025', sourceUrl: 'https://example.com/harbor-relief', days: 15, log: [{ by: 'Robin', days: 15, what: ['Basic information: yes', 'Dataset: yes'], note: 'Sofia agreed on Dec 9. She will send the ballots.' }] },
        // not prospects: too few voters, or no end date
        { id: 'n5', email: 'pat@mail.example', answer: 'none', election: 'Testing this out', voters: 3, methods: 'STAR', ended: 'Dec 22', days: 2 },
        { id: 'n6', account: 'n3', email: 'casey@mail.example', answer: 'none', election: 'Suggestion Box', voters: 28, methods: 'Approval', ended: '', state: 'open', days: 12 },
        { id: 'n7', account: 'n1', email: 'rowan@mapleridge.example', answer: 'none', election: 'Garden Committee 2027', voters: 0, methods: 'STAR-PR', ended: '', state: 'draft', days: 5 },
        { id: 'n8', account: 'p2', email: 'info@forwardlakeshore.example', answer: 'none', election: 'Winter Endorsements', voters: 318, methods: 'STAR', ended: 'Jan 9', org: 'Forward Lakeshore', state: 'open', days: 7 },
        { id: 'n9', account: 'p4', email: 'hey@lumenlab.example', answer: 'none', election: 'Offsite Location', voters: 0, methods: 'Approval', ended: 'Jan 20', org: 'Lumen Lab', state: 'finalized', days: 8 },
    ],
    items: [
        // waiting
        { id: 'l1', kind: 'logo', replyId: 'r1', by: E, days: 9, pending: { org: 'Cedar Valley Food Co-op', logo: LOGOS.coop } },
        { id: 'q1', kind: 'quote', replyId: 'r1', by: E, days: 9, pending: { text: 'We used to spend a whole evening counting paper. This year the results were on the screen before the coffee was ready, and nobody argued about them.', name: 'Maya Okafor', title: 'Board Secretary', org: 'Cedar Valley Food Co-op', logo: LOGOS.coop, photo: photo('#e3d4b8', '#8d5a3a', '#2c1c14') } },
        { id: 'q2', kind: 'quote', replyId: 'r1', by: E, days: 8, pending: { text: 'Easy to use, realy fair.', name: 'Tom', org: 'Cedar Valley Food Co-op', logo: LOGOS.coop } },
        { id: 'e1', kind: 'election', replyId: 'r1', by: E, days: 9, pending: { electionTitle: 'Board of Directors 2026', voters: 412, methods: 'STAR-PR', research: true } },
        { id: 'l2', kind: 'logo', replyId: 'r2', by: E, days: 6, pending: { org: 'Transit Workers Local 88', logo: LOGOS.union } },
        { id: 'q3', kind: 'quote', replyId: 'r2', by: E, days: 6, pending: { text: 'Members could say how they actually felt about each candidate instead of picking the least bad one.', name: 'Devon Reyes', title: 'Recording Secretary', org: 'Transit Workers Local 88', logo: LOGOS.union } },
        { id: 'e2', kind: 'election', replyId: 'r2', by: E, days: 6, pending: { electionTitle: 'Shop Steward Election', voters: 168, methods: 'STAR', research: false } },
        { id: 'e3', kind: 'election', replyId: 'r3', by: E, days: 5, pending: { electionTitle: 'Where should we go in July??', voters: 11, methods: 'STAR', research: true } },
        { id: 'l4', kind: 'logo', replyId: 'r4', by: E, days: 4, pending: { org: 'Cedar Valley Co-op' } },
        { id: 'e4', kind: 'election', replyId: 'r4', by: E, days: 4, pending: { electionTitle: 'Bylaw changes', voters: 230, methods: 'Approval', research: true } },
        // edits to something that was public: the newest version isn't approved, so nothing is public until staff publish it
        { id: 'l6', kind: 'logo', replyId: 'r6', by: E, days: 1, pending: { org: 'QuillKit Foundation', logo: LOGOS.oss } },
        { id: 'q6', kind: 'quote', replyId: 'r6', by: E, days: 1, pending: { text: 'Our steering committee election took ten minutes to set up, and turnout doubled.', name: 'Priya Nair', title: 'Maintainer', org: 'QuillKit', photo: photo('#cfe0ee', '#b67d55', '#1b1b22') } },
        // public already
        { id: 'pl1', kind: 'logo', replyId: 'p1', by: E, days: 70, published: { org: 'Northside Chess League', logo: LOGOS.chess } },
        { id: 'pl2', kind: 'logo', replyId: 'p2', by: E, days: 55, published: { org: 'Forward Lakeshore', logo: LOGOS.party } },
        { id: 'pl3', kind: 'logo', replyId: 'p3', by: E, days: 44, published: { org: 'Alder College Student Government', logo: LOGOS.school } },
        { id: 'pl4', kind: 'logo', replyId: 'p4', by: E, days: 39, published: { org: 'Lumen Lab', logo: LOGOS.white } },
        { id: 'pl5', kind: 'logo', replyId: 'p5', by: E, days: 33, published: { org: 'Eastgate Tenants Association' } },
        { id: 'pq1', kind: 'quote', replyId: 'p2', by: E, days: 55, published: { text: 'We had seven people seeking our endorsement. With choose-one voting the similar candidates would have split the room. With STAR we ended the night with one name and a room that stood behind it.', name: 'Harriet Blum', title: 'Endorsements Chair', org: 'Forward Lakeshore', logo: LOGOS.party, photo: photo('#f0cfc9', '#e9bd9c', '#a5512a') } },
        { id: 'pq2', kind: 'quote', replyId: 'p1', by: E, days: 70, original: 'Simple enuff that nobody asked me a single question, which never happens!!', published: { text: 'Simple enough that nobody asked me a single question.', name: 'Li Wen', org: 'Northside Chess League', logo: LOGOS.chess } },
        { id: 'pq3', kind: 'quote', replyId: 'p3', by: E, days: 44, published: { text: 'Every group on campus could see itself in the results.', name: 'Jordan Ellis', title: 'Student Senate President', org: 'Alder College Student Government', logo: LOGOS.school, photo: photo('#d9e6d2', '#6b4630', '#141414') } },
        { id: 'pq4', kind: 'quote', by: 'Staff: Robin', days: 20, published: { text: 'I ran a vote for movie night and now my friends want to use it for everything.', name: 'Alex' } },
        { id: 'pq5', kind: 'quote', by: 'Staff: Robin', days: 18, published: { text: 'The clearest election results page I have seen.', name: 'Dana Fox', title: 'Civic tech blogger', sourceUrl: 'https://example.com' } },
        { id: 'pq6', kind: 'quote', replyId: 'p5', by: E, days: 33, published: { text: 'We finally had a committee election where people talked about ideas instead of who could win.', name: 'Kit Marlowe', title: 'Organizer', org: 'Eastgate Tenants Association', photo: photo('#dcd3ea', '#d9a27c', '#5a3a22') } },
        { id: 'pq7', kind: 'quote', by: 'Staff: Robin', days: 15, published: { text: 'Three offices, two time zones, one link. Everyone voted.', name: 'Sofia Lindqvist', title: 'Director', org: 'Harbor Relief', logo: LOGOS.harbor, photo: photo('#cfe6e6', '#f0c9a8', '#c9a14a') } },
        { id: 'pq8', kind: 'quote', by: 'Staff: Robin', days: 12, published: { text: 'We compared four tools. This was the only one where our members understood both the ballot and the results.', name: 'Omar Haddad', title: 'Elections Coordinator', org: 'Metro Teachers Guild', logo: LOGOS.teachers, photo: photo('#f2e2b8', '#a8714a', '#222') } },
        { id: 'pe1', kind: 'election', replyId: 'p2', by: E, days: 55, published: { electionTitle: 'Endorsement Vote', voters: 1204, methods: 'STAR', research: true } },
        { id: 'xe1', kind: 'election', replyId: 'x1', by: E, days: 2, pending: { electionTitle: 'Team Captains 2027', voters: 31, methods: 'STAR', research: true } },
        { id: 'xq1', kind: 'quote', replyId: 'x1', by: E, days: 2, pending: { text: 'Second time around, nobody even needed the instructions.', name: 'Li Wen', org: 'Northside Chess League', logo: LOGOS.chess } },
        { id: 'xe2', kind: 'election', replyId: 'x2', by: E, days: 24, published: { electionTitle: 'Tournament Dates', voters: 26, methods: 'Approval', research: true } },
        { id: 'xe3', kind: 'election', replyId: 'x3', by: E, days: 22, published: { electionTitle: 'Platform Priorities', voters: 640, methods: 'STAR-PR', research: false } },
        { id: 'oe1', kind: 'election', replyId: 'o1', by: 'Staff: Robin', days: 15, published: { electionTitle: 'Harbor Relief Board 2025', voters: 63, methods: 'STAR', research: true } },
        { id: 'd1', kind: 'quote', by: E, days: 30, denied: true, pending: { text: 'Buy cheap watches at my site', name: 'Best Deals' } },
    ],
});

let state = seed();
let history: State[] = [];
const subs = new Set<() => void>();
const set = (next: State, track = true) => { if (track) history.push(state); state = next; subs.forEach(f => f()); };
const patch = (id: string, f: (i: Item) => Item) => set({ ...state, items: state.items.map(i => i.id === id ? f(i) : i) });

export const getState = () => state;
export const mutate = (f: (s: State) => State) => set(f(state));
// What is on record for one election, for the dashboard's chips and the staff form alike
export const consentsOf = (s: State, r: Reply): { basic: Consent; dataset: Consent; caseStudy: Consent } => {
    const item = s.items.find(i => i.kind === 'election' && i.replyId === r.id);
    const f = item && (item.pending ?? item.published);
    const missing: Consent = r.declinedFacts ? 'no' : 'unanswered';
    return { basic: f ? 'yes' : missing, dataset: !f ? missing : f.research === undefined ? 'unanswered' : f.research ? 'yes' : 'no', caseStudy: r.caseStudy === undefined ? 'unanswered' : r.caseStudy ? 'yes' : 'no' };
};
export const inDataset = (s: State, r: Reply) => consentsOf(s, r).dataset === 'yes' && (r.elsewhere ? (r.file?.maxBallots ?? 0) >= 10 : !r.state && !r.privateResults && r.voters >= 10);

export const actions = {
    approve: (ids: string[]) => set({ ...state, items: state.items.map(i => ids.includes(i.id) && i.pending ? { ...i, published: i.pending, pending: undefined, denied: false } : i) }),
    // Denying hides the item but keeps it, so it can be approved later
    deny: (id: string) => patch(id, i => ({ ...i, denied: true, pending: i.pending ?? i.published, published: undefined })),
    editText: (id: string, text: string) => patch(id, i => { const v = i.pending ? 'pending' : 'published'; return { ...i, original: i.original ?? i[v].text, [v]: { ...i[v], text } }; }),
    setSector: (replyId: string, sector: string) => set({ ...state, replies: state.replies.map(r => r.id === replyId ? { ...r, sector } : r) }),
    markRead: (replyId: string) => set({ ...state, replies: state.replies.map(r => r.id === replyId ? { ...r, read: true } : r) }),
    undo: () => { const last = history.pop(); if (last) set(last, false); },
    reset: () => { history = []; set(seed(), false); },
};

export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => state);
export const isWaiting = (i: Item) => !!i.pending && !i.denied;
export const statusOf = (i: Item) => i.denied ? 'Denied' : i.pending ? (i.published ? 'Edit waiting' : 'New') : 'Public';
export const KIND_LABEL: Record<Kind, string> = { quote: 'Quote', logo: 'Logo', election: 'Election facts' };

export const downloadCsv = (filename: string, rows: Record<string, unknown>[]) => {
    const cols = Object.keys(rows[0] ?? { empty: '' });
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([[cols.join(','), ...rows.map(r => cols.map(c => esc(r[c])).join(','))].join('\n')], { type: 'text/csv' }));
    a.download = filename; a.click();
};
export const exportsFor = (s: State) => {
    const pub = s.items.filter(i => i.published && i.kind === 'quote');
    return [
        { team: 'Comms', what: 'approved quotes', file: 'comms-quotes.csv', rows: pub.map(i => ({ quote: i.published.text, name: i.published.name, title: i.published.title, organization: i.published.org })) },
        { team: 'Case studies', what: 'people to contact', file: 'case-studies.csv', rows: s.replies.filter(r => r.caseStudy).map(r => ({ organization: r.org, email: r.email, election: r.election, voters: r.voters, sector: r.sector })) },
        { team: 'Web design', what: 'quotes with a photo or logo', file: 'web-design.csv', rows: pub.filter(i => i.published.photo || i.published.logo).map(i => ({ quote: i.published.text, name: i.published.name, organization: i.published.org, hasPhoto: !!i.published.photo, hasLogo: !!i.published.logo })) },
    ];
};
