# PETs Transformer: a privacy release gate

**Protect the data. Prove it still works.**

Tell it who will receive a dataset. It protects the data, proves the data is still useful for that recipient, and blocks any release that fails.

Recognised as the best solution for the TrustED PETs Transformer challenge at Since AI Hackathon 2026.

### [Try the demo →](https://abdul1452.github.io/pets-transformer/) · [See the pitch deck →](https://claude.ai/artifact/HZc1WT16T13Zq2gxrXscEK)

> [!NOTE]
> **The online demo is for display only.** It runs in your browser and replays four runs recorded with the real engine, so you can
> click through a release and read its evidence, but it can't protect new data. To use the full application on your own data,
> [run it locally](#run-it-locally).

In the demo you can:

- Pick a challenge dataset and a recipient, check the columns Detect labelled, and run the gate. The run replays its recorded stages, then shows the decision.
- Open a release and read its evidence: every question asked of the original and the protected data, the attacks, every column's technique, and all 18 gate checks.
- See the gate say no: `EDU-S1` is a public release with no question list, so it is blocked before any row could leave.

The demo publishes no data rows, so its Records tab, the before-and-after preview, uploads, written scenarios and downloads are only in the full app.

Every dataset used is synthetic and comes from the challenge package. This project isn't produced or endorsed by the TrustED consortium or the European Union.

## The problem

Hospitals and companies need to share data with researchers, vendors and partners. Remove too little and people can be singled out.
Remove too much and the data no longer answers the questions it was shared for. PETs Transformer makes that trade-off for one
recipient at a time, and shows its working.

## How it works

1. **Detect** labels every column from its values and name, and every piece of personal data in free text. A column it is unsure about counts as private until a person decides.
2. **Select** keeps only what the recipient's required questions need, found by re-running those questions with columns removed. Readable rules in [rules.yaml](engine/src/pets_engine/data/rules.yaml) choose a technique for each kept column.
3. **Tune** searches settings such as age bands and time detail against the real question scores, and brings a safe column back if a question breaks.
4. **Transform** applies keyed pseudonyms, generalisation, code shortening and layered text redaction (`Call [PERSON_1] on [PHONE_1]`), then shuffles rows so their order reveals nothing.
5. **Verify** compares the output with the originals, runs the attacks, and returns release, review or block. If rows still stand out, they
   lose one clue value at a time, such as the age band, in the order that keeps the questions best answered. A row is removed only if
   blanking every clue isn't enough.
   A public recipient gets no rows at all: the engine answers its question list with differential privacy instead, with each person's
   contribution bounded, and states the mechanism, ε, δ and unit of privacy.
6. **Report** writes a dashboard, a field-by-field record and a plain-language summary.

No large language model or outside service sees the data.

## The studio

A local web app over the same engine, in four steps:

1. **Data:** a challenge dataset, or your own CSV files.
2. **Recipient:** one of the 27 challenge scenarios, or a recipient and questions you describe.
3. **Columns:** what Detect labelled each column, with the unsure ones to confirm.
4. **Run:** the gate works through its stages, then decides.

Every release has its own page: the verdict and headline numbers, then tabs for usefulness, privacy, columns, the gate checks and the
released records. Only the protected data and its evidence can be downloaded. Run from the studio and from the command line,
`HEALTH-S1` gives identical results.

## Results

Self-assessment with the challenge's `pets-eval` toolkit, against its public attackers. These are not official judging scores.

| Scenario | Recipient | Gate | Privacy | Usefulness | Rows kept |
|---|---|---|---|---|---|
| `HEALTH-S1` | University research group | Released on attempt 2 | 1.00 | 0.99 | 100% |
| `CS-S1` | AI vendor, contact-centre chats | Released | 1.00 | 0.97 | 100% |
| `CYBER-S1` | Managed security provider | Released | 0.32 | 0.99 | 100% |
| `HEALTH-S2` | Public dashboard | Released as 254 noisy answers, no rows | ε 1 | 0.74 | Answers only |
| `unseen`, with a written scenario | Labour-market researchers | Released on attempt 2, after a person's review | – | 0.98 | 100% |

On `HEALTH-S1`, 13 of 53 columns leave and all 176,739 rows are kept. The first attempt was blocked because some visits still stood
out, so the gate blanked one clue in those rows, the age in 1,111 visits and the arrival time in 250, and released on the second attempt.

For comparison, the challenge's classic baseline (B2) reaches usefulness 0.79, 0.75 and 0.81 on the three row-level scenarios.
On the public dashboard, its differential privacy baseline (B3) scores 0.24, 0.50, 0.69 and 0.80 at ε 0.25, 0.5, 1 and 2. Ours averages
0.40, 0.60, 0.74 and 0.83 over 10 runs each, because the budget follows the size of each group of questions.
The `unseen` file has meaningless column names and no answers in the package. Its scenario and questions were written by us, in
[engine/examples/unseen_scenario.yaml](engine/examples/unseen_scenario.yaml), so it shows the engine on data it has never seen.

- **Detect:** macro-F1 0.86, and 96% of sensitive columns treated as sensitive, on datasets the model never trained on. The name lexicon was written after reading the public catalogue, so treat this as optimistic. Values alone, as in the unnamed `unseen` file, reach macro-F1 0.65.
  Value checks back the model up: birth dates are recognised in any common format from the spread of their years, trade-union codes
  count as GDPR special-category data, and every hash column is tested against the other columns on this machine. In `unseen`, that
  shows `c20` is an unkeyed SHA-256 of the national ID.
- **Text redaction:** 0.17% of identifying values survive in held-out chats, and 0.00–1.19% in three kinds of text the rules were never tuned on.

## What the gate taught us

A gate that can say no caught our own mistakes:

- **A question broke silently.** The gate blocked a release because the revisit question had stopped working. That became the repair step that brings a safe column back.
- **A join key was left raw.** It was pseudonymised in one table and raw in another. The gate caught it before anything left.
- **Row order leaked dates.** Rows kept in arrival order gave away each visit's date even with the date removed. Rows are now shuffled with a key, and a gate check proves the order reveals nothing.
- **The scorer missed a column.** The challenge scorer's look-alike check ignores derived columns such as age band, so the engine runs its own, stricter check.

## Risks that remain

- **Our stronger attacker.** The organisers' hidden attackers weren't available, so the engine runs its own. On the health release, knowing a patient's clue columns singles out nobody. Adding the diagnosis singles out about a quarter of visits, and adding every kept fact singles out 98%.
- **Repeat visits.** 75% of patients with more than one visit have a unique pattern across them, which a row-level look-alike check can't see.
- **Cyber logs.** Privacy is 0.32 because detection rules need minute-level timestamps, and the scenario sets no look-alike bar.
- **Public answers.** The budget is per release, so weekly releases about the same people add up. The noise comes from NumPy's Laplace
  sampler, which isn't hardened against floating-point attacks. Two of HEALTH-S2's questions, H-U1 and H-U8, need rows, so they aren't answered.
  A public scenario with no question list is still blocked.

## Run it locally

The full application runs on your own machine, so uploads, keys and row maps never leave it. It needs the challenge package
(`TRUSTED_PETS_PROVING_GROUND_2026`), which sits next to this folder and isn't part of this repository. First create `.env`, which says
where the package is and holds the secret behind every pseudonym. It's excluded from git and must never be shared:

```bash
printf 'PETS_ROOT=../TRUSTED_PETS_PROVING_GROUND_2026\nPETS_ENGINE_KEY=%s\n' "$(openssl rand -hex 24)" > .env
```

### With Docker

Needs Docker with Compose 2.17 or newer, and nothing else: Python, Node and every library are inside the images.

```bash
docker compose up --build
```

Then open http://localhost:8080 for the studio. The command line runs in the same image, with this folder mounted at `/work` and
the challenge package at `/data/challenge`:

```bash
docker compose run --rm engine run /data/challenge/data/health --scenario HEALTH-S1 --out runs/health-s1
open runs/health-s1/evidence/dashboard.html
```

### Without Docker

Needs Python 3.10 to 3.12. The pinned library versions don't install on Python 3.13 or newer.

```bash
python3 -m venv .venv
.venv/bin/pip install -e ../TRUSTED_PETS_PROVING_GROUND_2026/toolkit -e engine
set -a; . ./.env; set +a
.venv/bin/pets-engine run $PETS_ROOT/data/health --scenario HEALTH-S1 --out runs/health-s1
open runs/health-s1/evidence/dashboard.html
```

### Your own data

Write a scenario file with the recipient, trust level, look-alike bar and the questions they need answered. With Docker, put the data
folder inside this one and use `docker compose run --rm engine` in place of `.venv/bin/pets-engine`:

```bash
.venv/bin/pets-engine init-scenario ./my_data --out scenario.yaml
.venv/bin/pets-engine run ./my_data --scenario-file scenario.yaml --out runs/mine
```

See [engine/README.md](engine/README.md) for every command, the scenario format, the review flow and the output folders, and
[web/README.md](web/README.md) for working on the studio's code.

### The online demo

[.github/workflows/pages.yml](.github/workflows/pages.yml) builds the studio with `VITE_DEMO=1` and publishes it to GitHub Pages on every
push to `main` that touches `web/frontend`. In that build, [src/demo](web/frontend/src/demo) answers the app's API calls in the browser from
runs recorded with the real engine. To record new ones, start the app and run
`python web/frontend/scripts/record_demo.py <run id> …`. It saves evidence only, never data rows.

## Built with

Engine: Python, pandas, NumPy, scikit-learn and PyYAML, with the challenge's `pets-eval` toolkit (MIT, © Since AI ry) for scoring.
Web app: FastAPI, React, TypeScript, Chakra UI and TanStack Query, scaffolded with blacksmith-cli.
Packaging: Docker Compose, with nginx serving the web app. The demo is hosted on GitHub Pages.
The challenge data is CC BY 4.0, © Since AI ry, with postcode centroids from GeoNames (CC BY 4.0).

## Team

Oluwatobi Sholanke, Abdullahi Abdulwasiu, Emmanuel Ebere, Ali Ahmad and Ngum Claudia.

## AI tools

The team built this with Claude Code (Anthropic) as an AI coding assistant. The team reviewed the design decisions and checked every result reported here. The tool itself uses no generative AI model or API.

## What was built at the event

Everything in this repository was written during Since AI Hackathon 2026, 6–8 November, except the web app's skeleton. That was
generated at the event with blacksmith-cli, a pre-existing open-source tool, then stripped and rebuilt (details in [web/README.md](web/README.md)).
The hash check, the birth-date and trade-union rules, differentially private answers, and blanking one clue instead of deleting a row
follow ideas from ProofPET, a teammate's prototype built at the same event.
The engine depends on the challenge's `pets-eval` toolkit, which isn't part of this repository.
The online demo was added after the event.

## Presentation

The pitch deck from the event: [PETs Transformer: Hackathon pitch](https://claude.ai/artifact/HZc1WT16T13Zq2gxrXscEK).
