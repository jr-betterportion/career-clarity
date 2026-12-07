# Testing guide (in person, on your Mac)

Order of testers: you, then job holders and career counselors, then a few missionaries.

## Start the app

In Terminal:

```
cd /Users/jr/dev/career-clarity
npm ci                      # first time only, or after the code's dependencies change
npm run build
caffeinate -is npm run preview
```

Leave that window open. In Chrome, open **http://localhost:4173/?research=1**. Use a Chrome profile you do not use for anything else. Stop the app with Control-C. Nothing is sent over a network.

If you change wording or code between testers, stop the app, run the last two commands again and reload the page.

## What to say (about 30 seconds)

> "This is an early version of a tool for thinking about work. The stories are made up. I am testing the app, not you, and there are no right answers. Read the first screen: it says what gets recorded. You can skip anything, or stop and erase it. Please do not type names or private details. Think out loud if you like. When you are done, press Give feedback and finish."

Then stay quiet and take notes. If they decline on the first screen, they can still use the app and nothing is recorded. Afterwards, go to Settings, Delete everything. If you forget, the next person's first screen will not start until those answers are erased, or until you tick that they are yours.

## At the end of each tester

1. They answer the feedback questions (two or three minutes, all optional).
2. Ask whether to leave their assessment results or the faith reflection prompt out, and tick what they say. Their answer to "What will you do?" and their feedback answers are always saved.
3. Press **Save the session file**. A download starts, named like `career-clarity-research-R-XXXXXX-YYYY-MM-DD-save1.json`.
4. Look in Downloads for that exact name, then tick **I can see ... in the Downloads folder**. The app cannot check this for you.
5. Press **Clear and start the next person** and confirm. Every other open tab of the app reloads empty.

If a tester wants nothing kept, press **Stop and erase without saving**.

**Between people, empty Downloads of their files.** Clearing the app does not touch anything already downloaded: session files, earlier saves (`save1` when you kept `save2`, especially if they then left something out), and any backup or plan the tester downloaded. In Terminal:

```
mkdir -p ~/career-clarity-research
open ~/Downloads ~/career-clarity-research
```

Move the session file you are keeping into `career-clarity-research`. Delete everything else starting `career-clarity-` from Downloads, including `career-clarity-backup-` and `career-clarity-plan-` files (or give a tester their own copy first), then empty the Trash. If someone asks you to erase their data later, delete their files by the session code.

If the app says **A research session is still open**, the last one was not cleared (it also asks after 30 minutes without a tap or key). Do not let a new person continue it: save it first or erase it.

## Summarize

```
cd /Users/jr/dev/career-clarity
node scripts/research-summary.mjs
open ~/career-clarity-research
```

This writes `feedback.csv` (one row per session, including whether they named a next step, the step in their words, and the dislikes they ticked from past work) and `stories.csv` (one row per thing done on a story, with seconds on screen). Both carry the content version and the build (the code commit, marked `+changes` if it had uncommitted edits), so testers on different versions can be told apart. Each run rewrites both from all the session files there. If a code has more than one saved file, the highest save number counts and the script names the older ones to delete. A damaged file is skipped and named. The script will not write into a folder that is inside a git project.

Seconds stop counting 90 seconds after the last tap, key or scroll, and while the tab is hidden. Treat them as rough.

## Verbal feedback

Write it straight after, one note per tester, in `~/career-clarity-research/notes.md`:

```
Code:            (R-XXXXXX, shown on the first and last screens)
Date and type:
Where they slowed down or asked a question:
Their words, as close as you can:
Which story or screen:
What I changed on the spot (if anything):
Follow up:
```

Do not write their name next to the code.

## Keep the files private

They hold personal reflections, possibly including faith and past workplaces. **The code repository on GitHub is public**, so never copy tester files or notes into the project folder. Do not commit, email, upload or share them, and do not paste them into online tools. Check that `~/career-clarity-research` and Downloads are not synced to a cloud drive. Delete the files, and the copies in Trash, when the research is done.

## Something to check before publishing results

Collecting research data from people may need specific consent wording, an age rule or an ethics review (for example an IRB) if results are published or presented as research, or if a university or its students are involved. The consent screen here is a plain-language notice that has not been reviewed by anyone qualified. This is something to check, not legal advice.
