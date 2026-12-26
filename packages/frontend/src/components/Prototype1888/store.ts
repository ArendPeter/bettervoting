// PROTOTYPE for issue #1888. Throwaway: everything lives in memory, nothing is sent anywhere.
import { useState } from 'react';

export type Org = 'yes' | 'no' | null;
export type Quote = { id: number; text: string; name: string; title: string; photo: string };
export type Answers = {
    org: Org; orgName: string; logo: string; feedback: string;
    basic: boolean; dataset: boolean; caseStudy: 'yes' | 'no' | null;
};
export type Draft = Answers & { quote: Quote }; // quote = the one being typed; id 0 means new
export type Saved = Answers & { quotes: Quote[]; answered: string[] }; // answered = fields a Next press has saved

export const blankQuote: Quote = { id: 0, text: '', name: '', title: '', photo: '' };
const blank: Answers = { org: null, orgName: '', logo: '', feedback: '', basic: true, dataset: true, caseStudy: null };
const nothingSaved: Saved = { ...blank, quotes: [], answered: [] };
const answersOf = (s: Saved): Answers => ({ org: s.org, orgName: s.orgName, logo: s.logo, feedback: s.feedback, basic: s.basic, dataset: s.dataset, caseStudy: s.caseStudy });

export type EmailClick = 'yes' | 'no' | null;

export const useFollowup = () => {
    const [saved, setSaved] = useState<Saved>(nothingSaved);
    const [draft, setDraft] = useState<Draft>({ ...blank, org: 'yes', quote: blankQuote });
    const [emailClick, setEmailClick] = useState<EmailClick>('yes');
    const [visit, setVisit] = useState(1);
    const [resultsPublic, setResultsPublic] = useState(true);
    const [keepDrafts, setKeepDrafts] = useState(true);
    const [restored, setRestored] = useState(false);

    const set = (patch: Partial<Draft>) => setDraft(d => ({ ...d, ...patch }));
    const isAnswered = (k: string) => saved.answered.includes(k);
    const changed = (...keys: (keyof Answers)[]) => keys.some(k => draft[k] !== saved[k]);
    const quoteChanged = () => {
        const old = saved.quotes.find(q => q.id === draft.quote.id) ?? blankQuote;
        return (['text', 'name', 'title', 'photo'] as const).some(k => draft.quote[k] !== old[k]);
    };
    const anyUnsaved = changed('org', 'orgName', 'logo', 'feedback', 'basic', 'dataset', 'caseStudy') || quoteChanged();

    // What pressing Next does
    const save = (...keys: (keyof Answers | 'quote')[]) => {
        setSaved(s => {
            const next = { ...s, answered: [...new Set([...s.answered, ...keys])] };
            for (const k of keys) if (k !== 'quote') Object.assign(next, { [k]: draft[k] });
            if (keys.includes('quote') && draft.quote.text.trim()) {
                const q = { ...draft.quote, id: draft.quote.id || Date.now() };
                next.quotes = s.quotes.some(o => o.id === q.id) ? s.quotes.map(o => o.id === q.id ? q : o) : [...s.quotes, q];
            }
            return next;
        });
        if (keys.includes('quote') && draft.quote.text.trim()) set({ quote: blankQuote });
    };
    const deleteQuote = (id: number) => {
        setSaved(s => ({ ...s, quotes: s.quotes.filter(q => q.id !== id) }));
        if (draft.quote.id === id) set({ quote: blankQuote });
    };

    // Leaving, then opening the link again. The email's answer wins over what was saved, but only on screen.
    const open = (click: EmailClick) => {
        const kept = keepDrafts && anyUnsaved;
        const base: Draft = kept ? draft : { ...answersOf(saved), quote: blankQuote };
        setDraft(click ? { ...base, org: click } : base);
        setRestored(kept);
        setEmailClick(click);
        setVisit(v => v + 1);
    };
    const reset = (click: EmailClick) => {
        setSaved(nothingSaved); setDraft({ ...blank, org: click, quote: blankQuote });
        setRestored(false); setEmailClick(click); setVisit(v => v + 1);
    };

    return {
        staff: false as boolean, // #1889: the same sections, worded for staff filling them in for someone else
        action: 'Next', // what the save button is called, for the notices
        title: 'Riverside Co-op board election', saved, draft, set, save, deleteQuote, changed, quoteChanged, anyUnsaved, isAnswered,
        emailClick, visit, open, reset, resultsPublic, setResultsPublic, keepDrafts, setKeepDrafts, restored,
    };
};
export type F = ReturnType<typeof useFollowup>;
