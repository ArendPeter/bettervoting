// PROTOTYPE for issue #1889. Gives the #1888 form sections a form state that reads and writes the #1890 dashboard's data.
// Differences from the person filling in their own form:
//  - Nothing is switched on to begin with. An untouched question stays "not answered", because staff must not record consent nobody gave.
//  - Only what staff touched is saved, with an optional note, such as how the person agreed.
//  - Staff entries skip approval, except that editing something still waiting leaves it waiting.
import { useState } from 'react';
import { F, Quote, blankQuote } from '../Prototype1888/store';
import { BallotFile, consentsOf, getState, Item, LogEntry, mutate, Reply, State, useStore } from '../Prototype1890/store';

export const ME = 'You';
export type Target = { mode: 'election' | 'elsewhere' | 'quote'; replyId?: string; title?: string; focus?: 'quotes' };
export type StaffQuote = Quote & { org?: string; sourceUrl?: string };
type Draft = { org: 'yes' | 'no' | null; orgName: string; logo: string; basic: boolean; dataset: boolean; caseStudy: 'yes' | 'no' | null; feedback: string; title: string; sourceUrl: string; ended: string; voters: string; methods: string; file?: BallotFile };
const LABELS: Record<keyof Draft, string> = { org: 'Organization name', orgName: 'Name', logo: 'Logo', basic: 'Basic information', dataset: 'Dataset', caseStudy: 'Case study', feedback: 'Private feedback', title: 'Title', sourceUrl: 'Source link', ended: 'End date', voters: 'Voters', methods: 'Voting methods', file: 'Ballot file' };

const fieldsOf = (i?: Item) => i?.pending ?? i?.published;
const accountOf = (r?: Reply) => r?.account ?? r?.id;
const answer = (c: string) => c === 'unanswered' ? null : c as 'yes' | 'no';
const ownItems = (s: State, account: string) => s.items.filter(i => i.replyId && accountOf(s.replies.find(r => r.id === i.replyId)) === account);
export const prettyDate = (iso: string) => /^\d{4}-\d\d-\d\d$/.test(iso) ? new Date(`${iso}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : iso;

const savedFor = (s: State, r?: Reply): Draft => {
    const c = r ? consentsOf(s, r) : { basic: 'unanswered', dataset: 'unanswered', caseStudy: 'unanswered' };
    const first = r && s.replies.find(x => x.id === accountOf(r));
    const logo = first && ownItems(s, first.id).find(i => i.kind === 'logo');
    return {
        org: !first || first.answer === 'none' ? null : first.answer, orgName: first?.org ?? '', logo: fieldsOf(logo)?.logo ?? '',
        basic: c.basic === 'yes', dataset: c.dataset === 'yes', caseStudy: answer(c.caseStudy), feedback: r?.feedback ?? '',
        title: r?.election ?? '', sourceUrl: r?.sourceUrl ?? '', ended: r?.ended ?? '', voters: r ? String(r.voters) : '', methods: r?.methods ?? '', file: r?.file,
    };
};

export const useStaffForm = (target: Target) => {
    const store = useStore();
    const [newId, setNewId] = useState<string>(); // set once an election run elsewhere has been saved
    const replyId = target.replyId ?? newId;
    const reply = store.replies.find(r => r.id === replyId);
    const elsewhere = target.mode === 'elsewhere' || !!reply?.elsewhere;
    const saved = savedFor(store, reply);
    const consents = reply && consentsOf(store, reply);
    const [touched, setTouched] = useState<Partial<Draft>>(target.title ? { title: target.title } : {});
    const [quotes, setQuotes] = useState<StaffQuote[]>(target.mode === 'quote' || target.focus === 'quotes' ? [blankQuote] : []);
    const [note, setNote] = useState('');
    const [tried, setTried] = useState(false);
    const draft: Draft = { ...saved, ...touched };

    const isAnswered = (k: string) => k in touched || (k === 'org' ? saved.org !== null : k === 'basic' || k === 'dataset' || k === 'caseStudy' ? !!consents && consents[k] !== 'unanswered' : !!saved[k as keyof Draft]);
    const wasAnswered = (k: keyof Draft) => k === 'org' ? saved.org !== null : !!consents && consents[k as 'basic'] !== 'unanswered';
    const set = (p: Partial<Draft>) => setTouched(t => {
        const now = { ...saved, ...t };
        return { ...t, ...Object.fromEntries(Object.entries(p).filter(([k, v]) => v !== now[k as keyof Draft])) };
    });
    const show = (k: keyof Draft, v: unknown) => typeof v === 'boolean' ? (v ? 'yes' : 'no') : k === 'logo' ? (v ? 'added' : 'removed') : k === 'file' ? (v as BallotFile)?.name ?? 'removed' : k === 'ended' ? prettyDate(String(v)) : k === 'feedback' ? 'updated' : String(v || 'removed');
    const keys = (Object.keys(touched) as (keyof Draft)[]).filter(k => touched[k] !== saved[k] || ((k === 'basic' || k === 'dataset') && !wasAnswered(k)));
    const newQuotes = quotes.filter(q => q.text.trim());
    const changes = [
        ...keys.map(k => ({ key: k as string, text: `${LABELS[k]}: ${show(k, draft[k])}`, before: (k === 'org' || k === 'basic' || k === 'dataset' || k === 'caseStudy') ? (wasAnswered(k) ? show(k, saved[k]) : 'not answered') : undefined })),
        ...newQuotes.map((q, i) => ({ key: `quote${i}`, text: `Quote from ${q.name || 'someone unnamed'}`, before: undefined as string })),
    ];
    const errors = [
        draft.org === 'yes' && keys.includes('org') && !draft.orgName.trim() && "Add the organization's name.",
        elsewhere && !draft.title.trim() && "Add the election's title.",
        elsewhere && !Number(draft.voters) && 'Add the number of voters, or a ballot file.',
        elsewhere && !draft.methods && 'Choose a voting method, or add a ballot file.',
    ].filter(Boolean) as string[];

    // Returns what was saved, or null if something is missing
    const save = (): string | null => {
        setTried(true);
        if (errors.length || !changes.length) return null;
        const id = replyId ?? (elsewhere ? `o${Date.now()}` : undefined);
        const entry: LogEntry = { by: ME, days: 0, what: changes.filter(c => !c.key.startsWith('quote')).map(c => c.text), note: note.trim() || undefined };
        mutate(s => {
            let { replies, items } = s;
            if (id && !reply) replies = [...replies, { id, elsewhere: true, email: '', answer: 'none', election: '', voters: 0, methods: '', ended: '', days: 0 }];
            const account = accountOf(replies.find(r => r.id === id));
            const has = (...ks: (keyof Draft)[]) => ks.some(k => keys.includes(k));
            const put = (i: Item, p: object): Item => ({ ...i, [i.pending ? 'pending' : 'published']: { ...fieldsOf(i), ...p } });
            if (id) replies = replies.map(r => r.id !== id ? r : {
                ...r, log: entry.what.length ? [entry, ...(r.log ?? [])] : r.log, // a quote carries its own note instead
                ...(has('caseStudy') && { caseStudy: draft.caseStudy === 'yes' }), ...(has('feedback') && { feedback: draft.feedback, read: true }),
                ...(has('basic') && { declinedFacts: !draft.basic }),
                ...(elsewhere && { election: draft.title.trim(), sourceUrl: draft.sourceUrl.trim(), ended: prettyDate(draft.ended), voters: Number(draft.voters), methods: draft.methods, file: draft.file }),
            });
            if (id && !elsewhere && has('org', 'orgName', 'logo')) {
                const org = draft.orgName.trim(), logo = draft.logo || undefined, yes = draft.org === 'yes';
                replies = replies.map(r => r.id === account ? { ...r, org: org || undefined, answer: draft.org ?? 'none', orgByStaff: r.orgByStaff || r.answer === 'none' } : r.account === account ? { ...r, org: org || undefined } : r);
                const mine = ownItems({ replies, items }, account).map(i => i.id);
                items = items.filter(i => yes || !(mine.includes(i.id) && i.kind === 'logo')).map(i => !mine.includes(i.id) || i.kind === 'election' ? i : put(i, yes ? { org, logo } : { org: undefined, logo: undefined }));
                if (yes && !items.some(i => mine.includes(i.id) && i.kind === 'logo')) items = [...items, { id: `l${Date.now()}`, kind: 'logo', replyId: account, by: ME, days: 0, published: { org, logo } }];
            }
            if (id && (has('basic', 'dataset') || (elsewhere && draft.basic))) {
                const facts = replies.find(r => r.id === id);
                const old = items.find(i => i.kind === 'election' && i.replyId === id);
                items = items.filter(i => i !== old);
                if (draft.basic) items = [...items, { ...(old ?? { id: `e${Date.now()}`, kind: 'election', replyId: id, by: ME, days: 0 }), pending: undefined, published: { electionTitle: facts.election, voters: facts.voters, methods: facts.methods, research: has('dataset') ? draft.dataset : fieldsOf(old)?.research } }];
            }
            const profile = id && fieldsOf(ownItems({ replies, items }, account).find(i => i.kind === 'logo'));
            items = [...items, ...newQuotes.map((q, n): Item => ({ id: `q${Date.now()}-${n}`, kind: 'quote', replyId: elsewhere ? undefined : id, by: ME, days: 0, note: note.trim() || undefined,
                published: { text: q.text.trim(), name: q.name.trim() || 'Anonymous', title: q.title.trim() || undefined, photo: q.photo || undefined, org: q.org?.trim() || profile?.org, logo: q.org ? undefined : profile?.logo, sourceUrl: q.sourceUrl?.trim() || undefined } }))];
            return { replies, items };
        });
        if (!replyId) setNewId(id);
        setTouched({}); setQuotes([]); setNote(''); setTried(false);
        return changes.map(c => c.text).join(', ');
    };

    const f = {
        staff: true, action: 'Save', title: draft.title, saved: { ...saved, quotes: reply ? ownItems(getState(), accountOf(reply)).filter(i => i.kind === 'quote') : [], answered: [] }, draft, set, isAnswered,
        resultsPublic: !reply?.privateResults, restored: false, anyUnsaved: changes.length > 0,
    } as unknown as F;
    return { f, draft, set, reply, elsewhere, quotes, setQuotes, note, setNote, changes, errors: tried ? errors : [], save, dirty: changes.length > 0 };
};
export type StaffForm = ReturnType<typeof useStaffForm>;
