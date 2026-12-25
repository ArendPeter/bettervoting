# Recording a Yes click without email scanners triggering it

Research for [issue 1882](https://github.com/Equal-Vote/bettervoting/issues/1882), December 2026. Sources are cited inline. Statements marked **Inference** are our reasoning, not something a source says.

## Recommendation

**Opening the link must save nothing. The page it opens saves the answer itself, by sending a POST from JavaScript.** The person clicks once and sees "Saved". A scanner that only fetches the link changes nothing.

This doesn't stop a scanner that runs a real browser, so add a fallback and keep the evidence:

1. **GET and HEAD never write.** The Yes and No links both open a normal page.
2. **The page POSTs the answer** once it is visible, with the token and answer in the request body. No login or cookie is needed.
3. **If the visit looks automated, don't auto-save.** Show one "Yes, you can show our logo" button instead. Suggested signals:
   - the visit comes within about 5 minutes of the email being sent
   - `navigator.webdriver` is true
   - the other answer's link was opened moments earlier
4. **Don't make the token single-use.** Repeating an answer is harmless, and the latest answer wins. A scanner then can't use up the link before the person gets to it.
5. **Store how each answer arrived:** time since sending, user agent, whether it was auto-saved or a button press, and whether the person did anything afterwards (pressed Next, uploaded a logo). Show staff this at approval, and have them check any Yes with no later activity before publishing.
6. **Turn click tracking off for the whole message** (see [SendGrid](#sendgrid-and-this-repo)).

The trade-off is that someone who clicks within the first few minutes needs a second click. The 5-minute window is a starting guess to tune against real data.

## What scanners do

| Scanner | Opens links by itself? | Runs JavaScript or submits forms? |
|---|---|---|
| Microsoft Defender / Safe Links | **Yes, documented.** URLs are [scanned before delivery](https://learn.microsoft.com/en-us/defender-office-365/safe-links-about) whether or not they are rewritten. Suspicious ones are [sandboxed at delivery](https://learn.microsoft.com/en-us/defender-office-365/protection-stack-microsoft-defender-for-office365), and clicked URLs without a valid reputation are detonated in the background. | Not stated in the Microsoft pages we read. |
| Proofpoint | **Sometimes, documented.** It can [hold suspicious messages and sandbox their URLs](https://www.proofpoint.com/us/blog/email-and-cloud-threats/malicious-links-stop-url-based-attacks-before-they-start) before delivery, and sandboxes rewritten URLs at click time. | Not stated in the Proofpoint page we read. |
| Barracuda Impersonation Protection | **Yes, documented.** Verifying links ["requires those links to be 'clicked'"](https://documentation.campus.barracuda.com/wiki/spaces/SEN/pages/7798841/Unwanted+Link+Clicks), and exempting its IP addresses no longer prevents it. | Not stated. |
| Mimecast | **Sometimes, documented.** [Pre-delivery scanning](https://community.mimecast.com/discussion/8622/url-pre-scanning-available-now) does "real-time page content analysis" on higher-risk URLs. | Not stated. |

Customers disagree about Proofpoint. [UC San Diego](https://blink.ucsd.edu/technology/email/security/url-defense.html) says it doesn't visit a link before the click. That describes their URL Defense setup, not the pre-delivery hold.

**Do any run JavaScript?** Assume some do. The evidence is indirect:

- [SpecterOps](https://specterops.io/blog/2024/07/02/like-shooting-phish-in-a-barrel/), a security testing firm, says simple scrapers that run no JavaScript are the most common kind, but some gateways script real browsers that do. It also saw a gateway open every link in every email, from changing IP addresses, and says such crawlers visit within "seconds to a couple minutes".
- A [EURECOM and Amadeus paper](https://www.eurecom.fr/publication/8200/download/sec-publi-8200.pdf) says some security crawlers simulate user interaction. Three of the eight crawlers it tested passed every bot check it tried, so a CAPTCHA-style check isn't a guarantee either.
- One developer using a page that submits itself [reported in 2024](https://github.com/supabase/auth/issues/1214#issuecomment-2326289847) that "none of the bots are running js". This is one person's experience.

**A close match to our case:** a user on [Microsoft's forum](https://techcommunity.microsoft.com/discussions/microsoftdefenderforoffice365/possible-major-problem-with-ms-defender-scanningclicking-links/3874918) had emails with Approve and Reject links. Requests were approved as soon as the email arrived. When they swapped the two links, requests were rejected instead. They blamed Defender based on IP logs. Microsoft didn't confirm it, and the post doesn't say whether a plain GET was enough to approve.

## What established flows do

- **Web standard:** GET and HEAD are defined as safe so that automated fetching works ["without fear of causing harm"](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.1). A link that saves on GET breaks that.
- **One-click unsubscribe:** [RFC 8058](https://www.rfc-editor.org/rfc/rfc8058.html) exists because anti-spam software fetches links, and says there is "no mechanical way" to tell those requests from a person's. Its answer is a POST sent by the mail app. That only covers the unsubscribe header, so we can't use it for a Yes button.
- **Confirmation page:** the same RFC describes this as the usual workaround, and notes it takes more than one click.
- **Sign-in links:** [Supabase](https://supabase.com/docs/guides/auth/auth-email-templates) documents scanners using up links and suggests a code instead. [Stytch](https://stytch.com/docs/multi-tenant-auth/authentication/magic-links/overview) ignores clicks it identifies as scanners. [Descope](https://docs.descope.com/flows/use-cases/email-scanner) lets people straight through and shows suspected scanners a button, which is the pattern recommended here.
- **Gmail's built-in button:** [ConfirmAction](https://developers.google.com/workspace/gmail/markup/reference/one-click-action) is a true one-click confirm inside Gmail. It needs [registration with Google](https://developers.google.com/workspace/gmail/markup/registering-with-google) and a history of hundreds of emails a day to Gmail, and other mail apps ignore it. Not worth it for a first version.

## SendGrid and this repo

**How click tracking works (documented)**

- It [rewrites links](https://www.twilio.com/docs/sendgrid/ui/account-and-settings/tracking) to go through SendGrid or our branded domain first.
- SendGrid [can't tell bots from people](https://support.sendgrid.com/hc/en-us/articles/4416801410459), so a click event is not proof of consent.
- Click events [include the clicked URL](https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event).
- Microsoft says wrapping links with another service first [might prevent Safe Links from processing them](https://learn.microsoft.com/en-us/defender-office-365/safe-links-about).

**What the repo does today**

- `makeButton` (`packages/shared/src/utils/formatMarkdown.ts`) and the ballot receipt links set `clicktracking="off"`, SendGrid's [documented per-link opt-out](https://www.twilio.com/docs/sendgrid/ui/analytics-and-reporting/click-tracking-html-best-practices). Links written in markdown don't set it.
- No email sets `tracking_settings`, so everything else follows the SendGrid account setting. **We couldn't check that setting**, because it is only visible in the dashboard.

**What to watch for when building this**

- **Plain-text links:** an HTML attribute can't cover the plain-text version of the email, and SendGrid has a separate option to track links there. Set `tracking_settings.click_tracking` to `{ enable: false, enable_text: false }` on this message ([API reference](https://www.twilio.com/docs/sendgrid/api-reference/mail-send/mail-send)). `Imsg` needs a new field for it.
- **Tokens in our database:** the webhook controller saves leftover event fields, including `url`, to `emailEventsDB`. A tracked link would store its token there.
- **Tokens in our logs:** `loggerMiddleware` logs the full URL of every request, so this route's token needs redacting. Also send `Referrer-Policy: no-referrer` on the page.
- **Link format:** `makeButton` adds `?` to the end of every link, so `...?answer=yes` would arrive as `yes?`. Put the answer in the path instead, such as `/follow_up/<token>/yes`.

## Remaining risk

- **A scanner with a real browser can still say Yes** if it visits after the 5-minute window and looks like a person. No source gives a rate, and nothing we found rules it out. Staff approval is what stops a false Yes from becoming public, but only if staff can see how the answer arrived.
- **A false No** is possible in the same way and nobody would review it. Treat No with the same checks, and let a later Yes replace it.
- **Forwarded emails:** anyone holding the link can answer. That comes with having no login.
- **No JavaScript:** the page needs a plain button that submits a form, or these people can't answer.
- **Click-time scans are less of a worry (inference):** a scan caused by a person clicking Yes opens the Yes link, so it repeats what they chose.

To remove nearly all of the risk, always require a button press on the page. That costs every person a second click.

## Not verified

- Whether Microsoft, Proofpoint, Barracuda or Mimecast run JavaScript or press buttons on a page.
- Our SendGrid account's click tracking setting.
- Any of this against real mailboxes. Before launch, send test emails to a Microsoft 365 mailbox with Defender and log every request to the page.
