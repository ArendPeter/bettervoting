# What ballot data the Institute for Mathematics and Democracy needs, and whether it gets published

Research for [#1883](https://github.com/Equal-Vote/bettervoting/issues/1883), checked 2026-12-24. The institute (IMD) was not contacted. **Documented** means a cited source says or shows it. **Inference** is our reading.

## Answer

- **Assume ballots we share could become public.** IMD's public GitHub repository contains ballot-level files, including 1,916 polls from CIVS, a free polling site much like BetterVoting. We found no statement of what IMD would do with BetterVoting ballots.
- **IMD can keep data private when the owner requires it.** It withheld one partner's survey data because the partner owns it. So a no-publication agreement looks possible, but we found no sign that one exists with us.
- **Its work needs little:** one row per ballot with candidates in ranked order, plus candidate and seat counts. It doesn't need ballot IDs, voter details, or (for the CIVS polls) titles and candidate names.
- **Our "anonymized" export is not ready to publish for private elections.** It includes ballot IDs, precincts (now called voter groups), and write-in names. Small groups are a risk even without those.

**Consent text should say** that anonymized ballots may be shared with researchers and may be published, and that published data can't be reliably taken back. Don't promise "only researchers will see this" unless IMD agrees in writing. For example:

> Share this election's anonymized ballots for voting research. We remove voter names and emails. Researchers may publish the ballots, and once published they can't be fully withdrawn. In a small group, someone might still guess how a person voted.

That wording assumes the export is cleaned up as described below.

## Evidence

### What IMD uses (documented)

| Source | Published by IMD at ballot level? | Origin |
|---|---|---|
| US, 583 elections | [Yes](https://github.com/math-democracy/rcv_analysis/tree/main/raw_data/america/processed_data) | FairVote's public dataset |
| Australia, 330 | [Yes](https://github.com/math-democracy/rcv_analysis/tree/main/raw_data/australia/processed_data) | Provided by a Harvard Law professor |
| Scotland, 1,128 | [Yes](https://github.com/math-democracy/rcv_analysis/tree/main/raw_data/scotland/processed_data) | Collected by an IMD investigator |
| CIVS polls, 1,916 | [Yes](https://github.com/math-democracy/rcv_analysis/tree/main/raw_data/civs/processed_data) | Shared by the CIVS operator, who also has a public release |

Counts and origins are from section 3 of the [Phase 1 report](https://drive.google.com/file/d/123CQSeBL3DrFXV5GLsMVxbIt67nKC82e/view). The [Phase 2 report](https://drive.google.com/file/d/1dcJOZE36K5TudfLvaz2qlPpyJQjVRm6T/view) uses updated political datasets, and compares them with CIVS. IMD's [project page](https://mathematics-democracy-institute.org/empirical-analysis-of-ranked-choice-voting-methods/) describes the repository as having "datasets and code".

**Format.** CSV, one file per election and one row per ballot: `rank1`, `rank2`, and so on, holding a candidate name or number, or `skipped`. Seat and candidate counts are extra columns. A second copy is stored as [preference profiles](https://github.com/math-democracy/rcv_analysis/tree/main/raw_data/preference_profiles) (a count, then a ranking). Many US files keep the source's ballot ID and precinct, so IMD doesn't always strip such fields from official public records.

**Which elections.** From CIVS, IMD chose polls with 3 to 34 candidates, more than 30 voters, and at least five voters per candidate (Phase 1, section 3). One published CIVS file has only 11 ballots, so the filter isn't a privacy guarantee.

**Ranked, not scored.** Phase 1 says its analysis is "limited to ranked voting methods" and draws no conclusion about approval or STAR.

### License (documented)

The [repository](https://github.com/math-democracy/rcv_analysis) has no license file, and GitHub reports none (commit `1b49921`, 2025-10-15). It is readable by anyone, but reuse terms are unstated. CIVS says its own data is released ["for research purposes only"](https://civs1.civs.us/data-releases.html). We found no such notice in IMD's README.

### Privacy and contributed data

- **Documented:** in Phase 2, section VII, IMD says the Election Competition Center "owns the data for this collaboration, and thus IMD is not at liberty to share the underlying survey data."
- **Documented:** [starvoting.org/case_studies](https://www.starvoting.org/case_studies) says "we are collecting anonymized ballot data for use in research on voter behavior currently underway in partnership with the Institute for Math and Democracy." It doesn't say whether the ballots will be published.
- **Not found:** any privacy policy, data-contribution terms, or mention of BetterVoting on the IMD pages we read (home, project, services, research resources, do research with IMD). This wasn't a full crawl. Neither report mentions BetterVoting.
- **Inference:** IMD publishes by default when nothing prevents it. The evidence is one repository, not a stated policy.

### A useful comparison: how CIVS anonymizes

Before release, [CIVS](https://civs1.civs.us/data-releases.html) removes poll titles and choice names, replaces poll IDs, shuffles both ballots and choices, drops about 10% of ballots at random, and excludes polls with fewer than three voters. Its page doesn't say whether private polls are included.

### BetterVoting's export compared

Based on the [API controller](https://github.com/Equal-Vote/bettervoting/blob/4b2d4273/packages/backend/src/Controllers/Ballot/getAnonymizedBallotsByElectionIDController.ts) and [download component](https://github.com/Equal-Vote/bettervoting/blob/4b2d4273/packages/frontend/src/components/Election/Results/BallotDataExport.tsx).

_Correction, 2026-12-24: this section was first written against code from 2026-09-02. It has been rechecked against `main` at `4b2d4273`, which changed the `ballot_id` row._

**Already good (documented):** the API leaves out voter IDs, emails, IP hashes, timestamps and history, and returns ballots in random order.

**Fit (inference):** the data is sufficient, but the layout differs. We export one column per candidate holding a score or rank, and all races share one file. IMD would need one file per race with candidates in rank order. Scores also carry ties and strength of preference, which rankings can't. Whether IMD wants those is a question for them.

| Field | Risk | Suggested handling |
|---|---|---|
| `ballot_id` | Lets anyone who knows a ballot's ID find its row, so it can prove how someone voted. Current code limits this: only election staff can [look up a ballot by ID](https://github.com/Equal-Vote/bettervoting/blob/4b2d4273/packages/backend/src/Controllers/Ballot/getBallotByBallotIDController.ts), and receipts [no longer include the ballot link](https://github.com/Equal-Vote/bettervoting/blob/4b2d4273/packages/backend/src/Services/Email/EmailTemplates.ts). Receipts sent before that change may still contain it. | Remove, or replace with a row number |
| `election_id` | Links ballots back to the election page, its title and its admin | Replace for private elections |
| `precinct` (`voter_group` in the CSV) | A precinct with few voters can single people out | Remove, or merge small ones |
| `write_in_name` | Free text up to 100 characters. It could name the voter or a private person, or be a deliberate marker. It is in the API and JSON; the CSV has no write-in columns. The name is also embedded in the write-in's `candidate_id`. | Replace both with a generic label |
| JSON `Election` object | The full election record: title, description, `owner_id`, any admin IDs and `claim_key_hash`. Only `auth_key` is hidden, and only from non-editors. | Never share as is; list allowed fields |
| All votes on one row | In multi-race elections, an unusual combination can identify a ballot | Split by race |

**Small groups (inference):** with few voters, or a unanimous vote, results alone can reveal choices, and people who know the group can guess the rest. Removing fields doesn't fix this. A minimum ballot count would help; IMD's own filter of more than 30 voters is a natural starting point.

**Listing private elections (inference):** if `/dataset` names an election and its ballots are published, its results are effectively public, since anyone can count them. Even with titles removed, a listed voter count could help match the two.

## Couldn't verify

- The terms of the partnership mentioned on starvoting.org, or what has already been shared.
- The license on FairVote's Harvard Dataverse collection, which refused automated access.

## Questions for the institute (ready to send)

> Hello,
>
> BetterVoting plans to ask election admins whether we may share their anonymized ballots for research, including from elections whose results are private. We want the consent text to be accurate, so could you help us with these questions?
>
> 1. Would you publish the ballots we share, for example in your GitHub repository, or only publish findings and totals?
> 2. If you normally publish ballots, could you keep some or all of ours private? Would you put that in a written agreement?
> 3. Under what license or terms would published ballots be released?
> 4. Who would have access to unpublished ballots (students, outside collaborators, journals), and how long would you keep them?
> 5. If an admin withdraws consent, could you remove their election from your files and future releases?
> 6. Have you already received ballots from BetterVoting or the Equal Vote Coalition? If so, on what terms, and have any been published?
> 7. Which details do you need: election title, candidate names, date, type of organization, voting method, number of seats, number of eligible voters, precinct?
> 8. Do you want the original STAR scores and approval votes, or only rankings? How should ties, blanks and skipped ranks be recorded?
> 9. Is there a minimum number of voters or candidates for an election to be useful?
> 10. Would these privacy steps cause problems: removing ballot IDs, replacing write-in names, hiding titles and candidate names, splitting races into separate files, or randomly dropping some ballots?
> 11. Is there an ethics review or data policy we should mention to admins?
> 12. How would you like to be named and described in our consent text?
>
> Thank you!
