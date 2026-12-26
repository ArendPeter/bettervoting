// PROTOTYPE for issue #1889. Checks a ballot file for an election run elsewhere, in the browser.
// The real checks have to run on the server too. The shape is what BallotDataExport.tsx downloads: { Election, Ballots }.
import { BallotFile } from '../Prototype1890/store';

export const MAX_MB = 50;
export const MIN_BALLOTS = 10;
const METHODS: Record<string, string> = { STAR: 'STAR', STAR_PR: 'STAR-PR', Approval: 'Approval', RankedRobin: 'Ranked Robin', IRV: 'IRV', STV: 'STV', Plurality: 'Plurality' };
export const METHOD_NAMES = Object.values(METHODS);
// Anything else on a ballot is refused, so a new kind of personal detail can't slip through unnoticed
const BALLOT_KEYS = ['ballot_id', 'election_id', 'votes', 'precinct'];
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;

type Vote = { race_id: string; scores: { candidate_id: string; score: number | null }[] };
type Parsed = { Election?: { title?: string; end_time?: string; races?: { race_id: string; voting_method: string; candidates?: { candidate_id: string }[] }[] }; Ballots?: ({ votes: Vote[] } & Record<string, unknown>)[] };
export type Checked = { file?: BallotFile; problems: string[]; warnings: string[] };

export const checkBallotFile = (name: string, bytes: number, text: string): Checked => {
    const fail = (...problems: string[]): Checked => ({ problems, warnings: [] });
    if (bytes > MAX_MB * 1024 * 1024) return fail(`This file is ${Math.round(bytes / 1024 / 1024)} MB. The limit is ${MAX_MB} MB.`);
    let d: Parsed;
    try { d = JSON.parse(text); } catch { return fail("This isn't a JSON file. Convert it to the same format as our JSON download first."); }
    const races = d?.Election?.races;
    if (!d?.Election?.title || !Array.isArray(races) || !Array.isArray(d.Ballots)) return fail('This isn\'t in the format of our JSON download. It needs an "Election" with a title and races, and a list of "Ballots".');
    const problems: string[] = [];
    const extra = [...new Set(d.Ballots.flatMap(b => Object.keys(b)))].filter(k => !BALLOT_KEYS.includes(k));
    if (extra.length) problems.push(`Ballots have details that could identify voters: ${extra.join(', ')}. Remove them and upload again.`);
    const withEmail = d.Ballots.filter(b => EMAIL.test(JSON.stringify(b))).length;
    if (withEmail) problems.push(`${withEmail} ballots contain an email address.`);
    const known = new Map(races.map(r => [r.race_id, new Set((r.candidates ?? []).map(c => c.candidate_id))]));
    const stray = d.Ballots.filter(b => !Array.isArray(b.votes) || b.votes.some(v => !known.has(v.race_id) || v.scores.some(s => s.candidate_id && !known.get(v.race_id).has(s.candidate_id)))).length;
    if (stray) problems.push(`${stray} ballots vote in a race or for a candidate that isn't in the file.`);
    const odd = races.filter(r => !METHODS[r.voting_method]).map(r => r.voting_method);
    if (odd.length) problems.push(`Unknown voting method: ${odd.join(', ')}.`);
    if (problems.length) return fail(...problems);
    const maxBallots = Math.max(0, ...races.map(r => d.Ballots.filter(b => b.votes.some(v => v.race_id === r.race_id)).length));
    return {
        problems, warnings: maxBallots < MIN_BALLOTS ? [`No race has ${MIN_BALLOTS} ballots, so it won't appear on /dataset.`] : [],
        file: { name, ballots: d.Ballots.length, maxBallots, races: races.length, title: d.Election.title, methods: [...new Set(races.map(r => METHODS[r.voting_method]))].join(', '), ended: d.Election.end_time?.slice(0, 10) ?? '' },
    };
};

const sample = (n: number, extra: (i: number) => object = () => ({})) => JSON.stringify({
    Election: { title: 'Ashford Library Trustees', end_time: '2026-10-06T20:00:00Z', races: [{ race_id: 'race-0', title: 'Trustee', voting_method: 'STAR', num_winners: 1, candidates: ['Ana', 'Ben', 'Cy'].map((candidate_name, i) => ({ candidate_id: `c-${i}`, candidate_name })) }] },
    Ballots: Array.from({ length: n }, (_, i) => ({ ballot_id: `b-${i}`, election_id: 'ashford', precinct: null, votes: [{ race_id: 'race-0', scores: [0, 1, 2].map(c => ({ candidate_id: `c-${c}`, score: (i * (c + 2)) % 6 })) }], ...extra(i) })),
}, null, 2);
// So every outcome can be seen without preparing files
export const SAMPLES: Record<string, () => Checked> = {
    'Good file': () => checkBallotFile('ashford.json', 1000, sample(240)),
    'Has voter emails': () => checkBallotFile('ashford-raw.json', 1000, sample(240, i => ({ voter_id: `V${i}`, email: `voter${i}@mail.example` }))),
    'Only 6 ballots': () => checkBallotFile('ashford-small.json', 1000, sample(6)),
    'Wrong format': () => checkBallotFile('ashford.csv', 1000, 'ballot,Ana,Ben,Cy\n1,5,0,3'),
    'Too big': () => checkBallotFile('statewide.json', 84 * 1024 * 1024, ''),
};
