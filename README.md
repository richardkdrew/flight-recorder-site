# Flight Recorder's site

The public showcase of the AI software factory that built [Flight Recorder](https://github.com/richardkdrew/flight-recorder): how the factory works, its event log, the stories of it finding its own problems, the answers a model wrote from that log, and live questions a model answers from it.

Live at https://flight-recorder-site.richardkdrew.workers.dev

## Where the data comes from

The site is built from two files, each committed unchanged:

- `data/events.jsonl`: the event log of Flight Recorder's deliveries, written by Flight Recorder's `flight export`.
- `data/prepared-answers.json`: five answers and a retro that a model wrote from that log, with Flight Recorder's `flight prepare`.

The owner approves each file before it is published. No code here writes either file.
Live questions, on the site's `/live/` page, are answered by a model from `data/events.jsonl` alone, and the site spends at most 0.50 US dollars a day on them.

## Built by the factory

The factory built this site too, one change at a time. Each merged [pull request](https://github.com/richardkdrew/flight-recorder-site/pulls?q=is%3Apr+is%3Amerged) holds its change's spec, its acceptance tests and its code review.

## Run it

You need Node (the version `package.json` names), Python 3 and make.

```sh
make setup   # install the locked packages and generate the Worker's types
make check   # run every check CI runs
make dev     # serve the site and its Worker on http://localhost:8787, with live questions off
```
