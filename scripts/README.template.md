# off-by-default

**Your apps use what you do for ads, tracking and AI training. Most of them let you say no. Here is where to find each switch.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/cover-dark.svg">
  <img alt="Five settings, such as ChatGPT learning from your chats, shown on before and off after." src="docs/cover-light.svg" width="800">
</picture>

{{TOTAL}} switches in {{SERVICES}} apps and services. Free, with nothing to install.

1. **Find your app** in [the list](#every-app).
2. **Press "Open it"**, or follow the steps, and turn the switch off.
3. **Count your score.** How many were on? The [score page](#get-your-score) counts for you.

Don't want to do it by hand? [Let an AI do it for you](#let-an-ai-do-it-for-you).

## Start with these {{FIRST_COUNT}}

Only have ten minutes? Do these ten.

{{FIRST}}

## Let an AI do it for you

Some AI apps can click for you in your own browser, such as [Claude in Chrome](https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome) and [Gemini in Chrome](https://support.google.com/chrome/answer/16821166?hl=en). Both need a paid plan, and Gemini's works only in some countries.

1. Sign in to your apps in that browser.
2. Copy this prompt and write your apps on the "My apps" line.
3. Read the table it shows you, then say which switches to turn off.

```text
{{PROMPT}}
```

The AI reads [AI-LIST.md](AI-LIST.md), a short version of the list on this page. {{BY_AI}} of the {{TOTAL}} switches can be done this way. The others are in phone or desktop apps, in money apps, or shared with your team, so do those by hand.

**Before you start:** an AI in your browser can reach every site you are signed in to, and it can make mistakes. Close your bank and other private tabs first, and watch while it works.

## Get your score

The score page asks you about each switch and gives you a result to share, like "12 of 20 were on".

It is one file: [`docs/index.html`](docs/index.html). Press the download button there, then open the file in your browser. Your answers stay on your device.

<img alt="An example result picture: 16 of 24 switches for ads, tracking and AI training were on in my apps." src="docs/example-score.png" width="480">

*An example result.*

## Every app

{{JUMP}}

**How to read the tables**

- **On** means the company says the switch starts on.
- **On, says…** means a news site, a study or a guide reported it. The link shows which one. Some are a few years old, so check yours.
- **It depends** means the company asks you first, or it changes with your age, country or older settings.
- **Company doesn’t say** means we found no clear answer. Look at yours.
- **✓** means we opened it in a real account and saw the switch.
- **†** means we could not read the company's own help page. The steps come from the source shown.

{{SECTIONS}}

## No switch for these

{{NO_SWITCH}}

## What changed lately

[CHANGES.md](CHANGES.md) lists the times a company added, moved or removed one of these switches.

## How we check

- We read the company's own help page for each switch, and we link to it. That worked for {{COMPANY}} of the {{TOTAL}}. The other {{NEWS}} are marked †.
- We only write that a switch starts on if a source says so. For {{UNSTATED}} of the {{TOTAL}}, the company does not say.
- We last checked the whole list on {{UPDATED}}. For some pages we read a saved copy that was up to two months old.
- **For {{SEEN}} of the {{TOTAL}}, we opened the link in a real account on 26 December 2026 and saw the switch there.** They are marked ✓. We have not seen the others in an account yet. Companies move their settings, and yours may look different.

These are ordinary choices, not a list of wrongdoing. Some of these switches also power things you may like, such as suggested replies. Where we know that, we say so.

## Fix something

Did a switch move, or is one missing? [Open an issue](../../issues/new/choose) or read [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE). Made by [Upendra237](https://github.com/Upendra237). Not connected to any company listed here. Company names belong to their owners.
