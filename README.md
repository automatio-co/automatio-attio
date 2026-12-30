# Automatio for Attio

Ask an AI agent beside a company, a person or a deal in Attio. It opens real web pages, answers with links to its sources, and you keep the answer as a note on the record.

[![The answer beside a company in Attio](docs/answer.png)](https://automatio-co.github.io/automatio-attio/)

[Watch the walkthrough](https://automatio-co.github.io/automatio-attio/)

## Overview

- **Ask beside a record**: choose "Ask Automatio" in the actions of a record. The question starts with the company's name and domain, and you can write anything else.
- **Answers with sources**: the agent reads public web pages and links the page behind each fact. It says what it could not confirm.
- **Save as a note**: one click keeps the answer as a normal Attio note on the record.
- **It goes on without you**: an answer takes a few minutes. Close the window and open it again later, the answer waits for a week.

## How it works

Each question is one task of an Automatio agent. The agent searches and reads public pages, does not sign in anywhere and does not send anything. The window shows the credits a question used. Each member sees only the questions they asked themselves.

## Configure

1. Make an API key at [automatio.ai](https://automatio.ai/integrations?tab=api-keys): tick "Agent runs", limit it to "Web & SEO" and "Browser", and set a spend budget. An account is free to start with 1,000 credits, no card. Paid plans start at $18 a month ([prices](https://automatio.ai/pricing)).
2. In Attio open the settings of the app, go to its connections and add the key. One key serves the whole workspace.
3. Open a company, a person or a deal, choose **Ask Automatio** and ask.

## What is sent

Only the text in the question box goes to Automatio. The app puts the name and the domain of the company there, never a person's name, mail address or phone number, and you can change it before you ask. The key is kept by Attio and is used only on Attio's servers. See [privacy](https://automatio.ai/privacy).

The answer is written by an AI agent. Check it before you use it.

## What the app may do in Attio

| Permission                             | Why                                                                    |
| -------------------------------------- | ---------------------------------------------------------------------- |
| Notes: read and write                  | "Save as note" writes the answer to the record                         |
| Records and object configuration: read | finds the company of the record, and Attio needs both to attach a note |

## Remove

Uninstall the app in Attio's settings. Notes stay. Delete the key in Automatio if nothing else uses it.

## Work on it

```
npm install
npm test
npm run lint
npm run build
```

`npm test` runs the server functions as they are, with a stand-in for Attio and for the Automatio API. `npx attio dev` runs the app in your own Attio workspace.

Help: support@automatio.ai or an [issue](https://github.com/automatio-co/automatio-attio/issues). Licence: MIT. Automatio OÜ, Tallinn, Estonia.
