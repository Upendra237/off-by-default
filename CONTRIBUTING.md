# Help keep this list true

Every line here should be true today. If you find one that isn't, please tell us.

## No coding needed

[Open an issue](../../issues/new/choose) and say:

- which app and which switch
- what you see in your account, and your country
- a link to the company's help page, if you have one

Please don't post screenshots that show your name, email or other private details.

## Change the list yourself

Everything comes from one file: [`data/settings.json`](data/settings.json). The README, the pages in `list/`, the AI list and the score page are made from it, so don't edit those by hand.

1. Edit `data/settings.json`.
2. Run `node scripts/build.mjs`. It needs Node.js 18 or newer and nothing else.
3. Send a pull request with all the changed files.

### What each field means

| Field | Meaning |
|---|---|
| `kind` | `ai`, `ads`, `tracking` or `public` (seen by other people) |
| `name` | What the reader turns off, in plain words |
| `what` | One or two sentences on what it does |
| `label` | The words written next to the switch |
| `starts` | `on` if the company says so, `reported` if another source says so, `varies` if it depends on something, such as age or country, `unstated` if nobody says |
| `startsSource` | Where the answer in `starts` comes from |
| `who` | Which plans or countries it is for, if not everyone |
| `note` | Anything else the reader needs before they decide |
| `path` | The steps to reach it |
| `link` | A direct link to the setting, or empty |
| `byHand` | Why an AI in the browser should leave it to the person, if it should |
| `seenInAccount` | The day someone opened the link in a real account and saw the switch there, if anyone has. Never write whether it was on or off for them |
| `basis` | `company` if you read the company's own page, `news` if you didn't |
| `sources` | The pages you read |
| `checked` | The day you checked, as `YYYY-MM-DD` |

### Rules

- Use the company's own help page where you can.
- Never guess how a switch starts. Use `unstated`.
- Say what the switch does and leave out opinions about the company.
- If turning it off also removes something useful, say so.
- No referral links and no company logos.
