# Six more roles: jobs with the strongest published evidence of lasting

Research and selection, 27 November 2026. Status: **proposal, pending founder decision and human review.** Nothing in the app has changed. All sources were opened on 2026-11-27 unless section 6 says otherwise.

## 1. Summary in plain words

The founder asked for six more jobs that are "AI proof" and "will be around in 10-20 years". Nobody can know that, and this app's rules forbid promising it. What can be shown is which jobs have the **strongest published evidence of durability today**: the U.S. Bureau of Labor Statistics (BLS) projects them to grow over the next ten years, several independent studies find current AI tools do little of their core work, and the demand for them comes from something other than AI (old pipes, an aging population, emergencies, more machines to fix).

The six proposed roles:

| # | Role | O*NET-SOC | BLS projected change, 2025-35 | BLS relative AI exposure | Typical route |
|---|---|---|---|---|---|
| 1 | Plumber | 47-2152.00 | +6.8% (+34,500 jobs) | Moderate (second-lowest of four) | Paid apprenticeship, 4-5 years |
| 2 | Industrial machinery mechanic | 49-9041.00 | +17.8% (+79,700) | Moderate | High school plus more than a year of on-the-job training; some take a 2-year program |
| 3 | Dental hygienist | 29-1292.00 | +8.0% (+17,900) | Low | Associate's degree (about 3 years) and a state licence |
| 4 | Paramedic (EMT is the first step) | 29-2043.00 | +5.7% paramedics, +5.8% EMTs | Low | EMT course under a year; paramedic program after that |
| 5 | Firefighter | 33-2011.00 | +3.7% (+13,100) | Low | Fire academy, written and physical tests, usually EMT certification |
| 6 | Physician assistant (the role for a degree holder) | 29-1071.00 | +21.1% (+35,700) | Low | Bachelor's degree, then at least 2 years of graduate study and a licence |

For comparison, BLS projects all occupations together to grow 3.5% over the same period.

**The honest limit of the claim.** These are ten-year projections, not twenty, and BLS says its projections "are not intended to be a forecast of what the future will be" and are "not designed to capture extremely rapid technological change". The AI studies measure language-model tools (chat assistants), not robots. A big advance in robotics would change the picture for hands-on work. So the claim the app may make is narrow: "BLS projects growth, and current AI tools do little of this work". It may never say "AI proof", "future proof", "safe" or "guaranteed".

**Three things the founder should know before agreeing:**

1. **No bachelor's-entry job passes the test.** In the BLS file, 0 of 177 occupations whose typical entry is a bachelor's degree are in the "Low" AI exposure category, and only 11 are "Moderate" (mostly small: exercise physiologists, coaches, airline pilots). Degree-level desk work is where measured exposure is highest. The degree-holder slot therefore went to physician assistant, which needs a master's on top of the degree. If that is too long a road, see the alternatives in section 3.
2. **Two of the six (plumber, industrial machinery mechanic) are "Moderate", not "Low".** That is the same category as electricians, already in the catalog. "Moderate" is still the less-exposed half.
3. **Firefighter is the weakest on growth** (3.7%, about average) and the strongest on low exposure. It is in for kind-of-work variety and because few doubt the work will exist.

## 2. Method and sources

### How candidates were judged

Each of about 30 occupations was checked on four counts: (a) BLS 2025-35 projected growth and yearly openings; (b) measured AI exposure in several independent datasets; (c) whether it is reachable for an 18-26 year old and adds variety to the 18 roles already in the catalog; (d) whether O*NET 31.0 has usable task-mix data for it (how many of the 57 Work Context elements carry the "Recommend Suppress" flag, counted the same way as `scripts/fetch-onet.mjs`: an element counts if any of its rows is flagged).

### BLS Employment Projections (the outlook evidence)

- **Current set: 2025-35, released 27 August 2026.** News release: https://www.bls.gov/news.release/ecopro.nr0.htm. Total employment is projected to rise "from 170.3 million to 176.2 million", 3.5 percent. Healthcare and social assistance is "projected to add the most jobs of any sector, over 2.2 million", which BLS ties to "the aging population".
- **Occupation table with AI exposure categories** (the main data source here): https://www.bls.gov/emp/ind-occ-matrix/ai-exposure-categories.xlsx. One row per occupation: employment 2025 and 2035, numeric and percent change, annual openings, typical entry education, training, and a "Relative AI exposure" category. All BLS figures in this document are quoted from this file (employment in thousands, shown here as whole jobs). The full tables are also in https://www.bls.gov/emp/ind-occ-matrix/occupation.xlsx (Table 1.2, and Table 1.12 "Factors affecting occupational utilization").
- **Occupational Outlook Handbook (OOH) pages**, opened for each of the six (URLs in section 4), for training routes and working conditions. OOH rounds growth to whole percents (plumbers "7%", firefighters "4%").

### What BLS says about AI in its projections

- **"AI exposure categories"** (last modified 27 August 2026): https://www.bls.gov/emp/publications/ai-exposure-categories.htm. BLS combined five outside datasets (three "theoretical": Felten, Raj and Seamans; Eloundou and others; Eisfeldt and others; two "observed": Anthropic's Claude usage, Microsoft's Copilot usage) into four relative categories: Low, Moderate, High, Very high (roughly a quarter of occupations each: 213 / 206 / 206 / 206 in the file). BLS's own warnings: "Exposure does not imply job loss, productivity gains, automation probability, or wage effects." "Low" does not mean an occupation is unaffected by AI or safe from technological change. Categories are relative, do not separate AI helping from AI replacing, mostly cover language models, and the theoretical sources reflect AI as of mid-2023 or earlier. 211 of 4,155 occupation-source values were filled in by estimate (75 occupations affected; the file does not say which).
- **Fact sheet "AI impacts in BLS employment projections"** (last modified 27 August 2026): https://www.bls.gov/emp/factsheets/ai-impacts.htm. BLS assumes "labor productivity and technological progress will be in line with the historical experience" and adjusts only "where there is convincing evidence for a change". AI-related changes are concentrated in computer and mathematical occupations, arts/design/media, business administration (SOC 13, 41, 43) and legal services. "Developments in AI are proceeding rapidly, and the uncertainty about potential impacts remains very high."
- **Monthly Labor Review, "Incorporating AI impacts in BLS employment projections: occupational case studies"** (Machovec, Rieley and Rolen, 10 February 2025, covering the 2023-33 cycle): https://www.bls.gov/opub/mlr/2025/article/incorporating-ai-impacts-in-bls-employment-projections.htm. "The timing and scale of many potential impacts of GenAI are too uncertain to be reflected in BLS projections." The case studies it names as weighed on by AI are desk occupations: customer service representatives, medical transcriptionists, claims adjusters, credit analysts, insurance appraisers, paralegals.
- **Table 1.12** in the 2025-35 file lists AI as a factor for about 40 occupations, nearly all office, sales, media or computer work (for example customer service representatives, graphic designers, computer user support specialists, wholesale sales representatives, paralegals, data entry keyers; radiologists are the one clinical exception). **None of the six proposed roles, and none of the hands-on long list, appears there.** Four roles already in the catalog do.

### AI exposure research (independent of BLS)

| Source | Date | What it measures | Caveat the source itself gives |
|---|---|---|---|
| Eloundou, Manning, Mishkin, Rock, "GPTs are GPTs", https://arxiv.org/abs/2303.10130 ; data: https://github.com/openai/GPTs-are-GPTs (`data/occ_level.csv`) | March 2023 (v5 August 2023) | Share of each occupation's tasks a language model could speed up, rated by humans and by GPT-4. "Around 80% of the U.S. workforce could have at least 10% of their work tasks affected." | Authors "do not make predictions about the development or adoption timeline". Capability as of early 2023. |
| Felten, Raj, Seamans, AI Occupational Exposure (AIOE), Strategic Management Journal 42(12), 2021; data: https://github.com/AIOE-Data/AIOE | 2021 | How closely the abilities an occupation needs match what AI applications can do. | Paper itself could not be opened (section 6). Measures relatedness, not replacement. Uses 2010 occupation codes. |
| Massenkoff and McCrory (Anthropic), "Labor market impacts of AI: A new measure and early evidence", https://www.anthropic.com/research/labor-market-impacts | 5 March 2026 | "Observed exposure": what people actually use Claude for at work, set against what is theoretically possible. About 30% of workers have zero coverage (examples: cooks, motorcycle mechanics, lifeguards). No systematic rise in unemployment for exposed workers since late 2022. | Usage of one product; "many judgment calls"; a later paper (https://arxiv.org/abs/2605.21743) argues chat-log measures are biased by who uses the tools. |
| Tomlinson, Jaffe, Wang, Counts, Suri (Microsoft), "Working with AI", https://arxiv.org/abs/2507.07935 ; data: https://github.com/microsoft/working-with-ai | July 2025 (v7 October 2026) | "AI applicability score" per occupation from 200k Bing Copilot conversations. "The most common and successful AI-assisted work activities involve information work." | One product; measures use, not job outcomes. |
| Pew Research Center, "Which U.S. Workers Are More Exposed to AI on Their Jobs?", https://www.pewresearch.org/social-trends/2023/07/26/which-u-s-workers-are-more-exposed-to-ai-on-their-jobs/ | 26 July 2023 | Rates 41 O*NET work activities. 19% of workers in the most exposed jobs, 23% in the least. Workers with a bachelor's or more: 27% in most-exposed jobs, against 12% of those with only high school. | Takes no position on job loss; excludes robots. |
| Brookings (Kinder, de Souza Briggs, Muro, Liu), "Generative AI, the American worker, and the future of work", https://www.brookings.edu/articles/generative-ai-the-american-worker-and-the-future-of-work/ | 10 October 2024 | Uses OpenAI task data. "More than 30% of all workers could see at least 50% of their occupation's tasks disrupted." Least exposed: manually intensive, blue-collar work; health and education in the middle. | Generative AI is unlikely to affect manual work much "without advances in robotics"; cannot predict specific impacts. |
| ILO Working Paper 140 (Gmyrek, Berg and others), "Generative AI and Jobs: A Refined Global Index of Occupational Exposure", https://www.ilo.org/publications/generative-ai-and-jobs-refined-global-index-occupational-exposure | 20 May 2025 | Global index by occupation group. "One in four workers are in an occupation with some GenAI exposure"; "clerical occupations continue to have the highest exposure levels". | "Transformation of jobs is the most likely impact." Only the summary page was read. |

**Where the percentiles below come from.** For three datasets (Eloundou, Felten, Microsoft) the raw occupation scores were downloaded and each candidate's rank computed: "p15" means 15% of occupations in that dataset score lower, so low numbers mean less exposed. These percentiles are **this document's own arithmetic on the published scores, not figures the authors published.**

**What all the sources agree on.** Exposure is highest in office, sales, computer and writing work and lowest in work done with the hands, on site, with people's bodies or with physical equipment. Every source also says the same thing about limits: exposure is not job loss, none of them measure robots, and demand can move for other reasons.

## 3. Long list, scored

BLS columns are from the 2025-35 file. "Exposure ranks" are Eloundou human rating / Felten AIOE / Microsoft score, as percentiles (lower = less exposed; n/a = not in that dataset). "Suppressed" is O*NET 31.0 Work Context elements flagged "Recommend Suppress", out of 57, with the survey source (Inc = workers surveyed, Exp = occupational experts).

| Occupation (O*NET-SOC) | Change 2025-35 | Openings / yr | Entry education | BLS exposure | Exposure ranks | Suppressed | Verdict |
|---|---|---|---|---|---|---|---|
| **Plumbers, pipefitters, steamfitters (47-2152.00)** | +6.8% | 42,000 | High school + apprenticeship | Moderate | p14 / p15 / p22 | 0 (Inc, N 43-45) | **Chosen** |
| Heating, air conditioning, refrigeration mechanics (49-9021.00) | +10.9% | 40,600 | Certificate + long training | Moderate | p30 / p26 / p40 | 8 (Inc, N 15-16) | First reserve |
| **Industrial machinery mechanics (49-9041.00)** | +17.8% | 44,400 | High school + long training | Moderate | p31 / p14 / p34 | 0 (Inc) | **Chosen** |
| Electrical power-line installers (49-9051.00) | +10.3% | 10,900 | High school + long training | Low | p0 / p16 / p37 | 6 (Inc) | Too close to electrician |
| Aircraft mechanics (49-3011.00) | +5.4% | 11,400 | Certificate | Low | p16 / p33 / p17 | 0 (Inc) | Good; third mechanic role would crowd the set |
| Wind turbine technicians (49-9081.00) | +29.5% | 1,500 | Certificate | Moderate | p13 / n/a / p43 | 2 (Inc) | Tiny occupation, tied to energy policy |
| Solar photovoltaic installers (47-2231.00) | +36.5% | 4,200 | High school | Moderate | p25 / n/a / p56 | 0 (Inc) | Small, policy-dependent |
| Carpenters (47-2031.00) | +3.9% | 62,800 | High school + apprenticeship | Low | p22 / p9 / p15 | 1 (Inc) | Growth near average |
| Welders (51-4121.00) | +2.4% | 40,300 | High school | Low | not ranked | 0 (Inc) | Below-average growth |
| **Dental hygienists (29-1292.00)** | +8.0% | 15,000 | Associate's | Low | p23 / p41 / p15 | 0 (Inc, N 16-17) | **Chosen** |
| Respiratory therapists (29-1126.00) | +8.5% | 8,600 | Associate's | Low | p36 / p47 / p14 | 25 (Inc, N 13-15) | Thin O*NET data; hospital setting overlaps registered nurse |
| Diagnostic medical sonographers (29-2032.00) | +13.9% | 6,000 | Associate's | Moderate | p48 / p44 / p22 | 19 (Inc) | Thin O*NET data; mid-range exposure |
| Radiologic technologists (29-2034.00) | +5.0% | 13,000 | Associate's | Moderate | p47 / p36 / p34 | 0 (Exp) | Mid-range exposure; AI in imaging is contested |
| Occupational therapy assistants (31-2011.00) | +21.5% | 8,100 | Associate's | Moderate | p41 / p43 / p28 | 26 (Inc) | Near-duplicate of physical therapist assistant |
| Veterinary technologists (29-2056.00) | +9.4% | 13,400 | Associate's | Moderate | p31 / p42 / p20 | 0 (Inc) | Good reserve (work with animals) |
| Licensed practical nurses (29-2061.00) | +3.0% | 51,800 | Certificate | Low | not ranked | 0 (Inc) | Below average; near registered nurse |
| Dental assistants (31-9091.00) | +7.4% | 53,000 | Certificate | Low | not ranked | 0 (Inc) | Same clinic as hygienist; hygienist has the stronger route |
| Home health and personal care aides (31-1120 in BLS; 31-1121.00, 31-1122.00) | +18.1% | 760,500 | High school | Moderate | p11 / n/a / n/a | 16 and 13 (Inc) | Huge demand, but very high turnover implied by openings; hard conditions |
| Emergency medical technicians (29-2042.00) | +5.8% | 13,800 | Certificate | Low | p38 / p32 / p24 | No Work Context data | Covered as the first step of role 4 |
| **Paramedics (29-2043.00)** | +5.7% | 4,300 | Certificate + EMT experience | Low | p37 / p32 / p24 | 0 (Exp, N 29-31) | **Chosen** |
| **Firefighters (33-2011.00)** | +3.7% | 26,800 | Certificate + academy | Low | p22 / p9 / p20 | 5 (Inc, N 27-28) | **Chosen** |
| Police and sheriff's patrol officers (33-3051.00) | +3.5% | 51,500 | High school + academy | High | not ranked | 0 (Inc) | High exposure category |
| **Physician assistants (29-1071.00)** | +21.1% | 11,500 | Master's | Low | p27 / p54 / p12 | 0 (Exp, N 34-37) | **Chosen**, with caveats |
| Construction managers (11-9021.00) | +9.1% | 49,700 | Bachelor's | High | p64 / p75 / p51 | 0 (Exp) | Fails low exposure |
| Coaches and scouts (27-2022.00) | +6.1% | 36,400 | Bachelor's | Moderate | p31 / p55 / p59 | 0 (Inc) | Often part-time and seasonal; overlaps teacher and youth minister |
| Speech-language pathologists (29-1127.00) | +16.6% | 12,500 | Master's | High | p63 / p80 / p47 | 0 (Inc) | High exposure category |
| Mental health counselors (21-1014.00; BLS 21-1018) | +18.4% | 50,500 | Master's | High | p45 / n/a / n/a | 0 (Exp) | High exposure; near existing counselor role |
| Preschool teachers (25-2011.00) | +4.5% | 66,700 | Associate's | Moderate | p51 / n/a / p55 | 0 (Inc, 2019) | Mid-range exposure; near teacher |
| Special education teachers, K-elementary (BLS 25-2052) | -0.4% | 16,400 | Bachelor's | High | not ranked | 6 (25-2056.00) | Projected flat, High |
| Civil engineers (17-2051.00) | +6.4% | 22,700 | Bachelor's | High | not ranked | 0 (Exp) | High exposure category |

For reference, roles already in the catalog, same file: electricians +9.2% Moderate; physical therapist assistants +23.0% Low; registered nurses +5.6% High; customer service representatives -5.3% Very high; bookkeeping clerks -5.6% Very high; graphic designers -1.7% Very high; computer user support specialists -3.5% Very high.

**Why each choice beat its nearest alternative**

- **Plumber over heating and air conditioning mechanic.** Both work for the same contractors. The heating trade grows faster, but plumber has lower exposure in all three datasets and the best O*NET data on the whole list (no suppressed figures, 43-45 workers surveyed, against 8 suppressed and 15-16 surveyed). Heating and air conditioning is the first swap-in if the founder wants a shorter certificate route.
- **Industrial machinery mechanic over aircraft mechanic, wind and solar.** Largest numeric growth of any trade here, clean O*NET data, a different setting (a plant, not a customer's building), and its demand rises with automation rather than falling.
- **Dental hygienist over respiratory therapist and sonographer.** Similar growth; hygienist has clean O*NET data (0 suppressed against 25 and 19) and a setting unlike anything in the catalog.
- **Paramedic and firefighter over police.** Police patrol officers sit in BLS's "High" category (report writing and records are a large part of the job).
- **Physician assistant over construction manager.** The only sizeable degree-holder occupation in BLS's "Low" category. Construction manager is "High" and above the middle in all three datasets.

## 4. The six roles

Each role's stories, taster and sources would be written to the same standard as the existing 18 and marked pending human review. "O*NET figures" below are the share of respondents in the top two answer categories, computed from O*NET 31.0 `work_context.csv`; they show the kind of fact the app could display, in the app's existing format.

### 4.1 Plumber

- **O*NET-SOC:** 47-2152.00 Plumbers, Pipefitters, and Steamfitters. **Mapping:** `occupation` (add a note that the figures also cover pipefitters and steamfitters, who work more in industrial and commercial settings).
- **BLS 2025-35:** employment 510,600 to 545,200, +34,500, +6.8% (OOH: "7% (Much faster than average)"). "About 42,000 openings for plumbers, pipefitters, and steamfitters are projected each year, on average, over the decade." Typical entry: high school diploma, apprenticeship. https://www.bls.gov/ooh/construction-and-extraction/plumbers-pipefitters-and-steamfitters.htm
- **Exposure evidence:** BLS category Moderate. Eloundou p14 (human) and p19 (GPT-4); Felten p15; Microsoft p22. Not listed in BLS Table 1.12 for any technology factor.
- **Why the work is hard to automate:** every building is different; the work is in crawl spaces, walls and trenches; it needs hands, tools and judgment about what is behind a wall. Most states license plumbers, and someone is accountable for work that affects drinking water and gas. O*NET: 94.8% use their hands more than half the time; 0% sit more than half the time. Demand comes from new construction and from maintaining pipes in buildings that already exist.
- **Counter-case:** construction slows in downturns and with high interest rates. Prefabricated plumbing assemblies and push-fit systems reduce on-site hours. AI may take over estimating, scheduling and diagnosis support. Robots that work in unstructured buildings would change the picture; no source here measures that.
- **Training route (for the entry question):** "Most plumbers, pipefitters, and steamfitters learn their trade through a 4- or 5-year apprenticeship", paid, about 2,000 hours a year on the job. "Most states and some localities require plumbers to be licensed."
- **Conditions to show honestly:** "Plumbers are often on call for emergencies, so evening and weekend work is common." Cuts, burns, falls; cramped and dirty spaces. O*NET: 92.2% report time pressure at least weekly.
- **Two story settings:** (a) a residential service plumber on emergency calls, explaining cost to an upset homeowner; (b) a second-year apprentice on a new-build commercial site, working under a journeyman from drawings.
- **Taster idea:** "Two fixtures drain slowly, one does not." Read a simple drawing of a house's drain lines, pick which check to do first and why, then write a three-line message to the customer about what was found. Tests fault-finding logic and plain explanation; says clearly it does not test hand skill.
- **O*NET data quality:** 0 of 57 Work Context elements suppressed; 0 of 41 Work Activities; Incumbent; N 43-45; dated 08/2022.

### 4.2 Industrial machinery mechanic

- **O*NET-SOC:** 49-9041.00 Industrial Machinery Mechanics. **Mapping:** `occupation`.
- **BLS 2025-35:** employment 446,900 to 526,600, +79,700, +17.8%; 44,400 openings a year. Typical entry: high school diploma, long-term on-the-job training. The OOH page combines this occupation with machinery maintenance workers and millwrights (together "14% (Much faster than average)", "about 51,900 openings"). https://www.bls.gov/ooh/installation-maintenance-and-repair/industrial-machinery-mechanics-and-maintenance-workers-and-millwrights.htm
- **Exposure evidence:** BLS category Moderate. Eloundou p31 (human), p40 (GPT-4); Felten p14; Microsoft p34. The mid-range Eloundou scores reflect the reading-manuals and diagnosing part of the job, which AI can assist.
- **Why the work is hard to automate:** these are the people who repair the automation. OOH: "The continued adoption of automated manufacturing machinery is expected to create jobs for these workers." BLS Table 1.12 gives the same reason for dozens of manufacturing industries: "share increases as automation in manufacturing will increase demand for these workers." The work is physical, on varied machines, often under pressure while a line is stopped. O*NET: 87.3% use their hands more than half the time.
- **Counter-case:** jobs follow factories; a plant closing or moving removes them locally. Sensors and predictive maintenance reduce breakdowns and may mean fewer mechanics per machine. Machines designed with swap-out modules need less skilled repair. Manufacturing employment is cyclical and exposed to trade policy.
- **Training route:** "typically need a high school diploma"; "typically receive more than a year of on-the-job training"; some take a "2-year associate's degree program in industrial maintenance".
- **Conditions to show honestly:** "Working with industrial machinery can be dangerous." "Mechanics may be on call and work night or weekend shifts." "Overtime is common." Noise, heat, grease. O*NET: 13.3% say dealing with the public is very or extremely important, so this suits people drained by customer contact.
- **Two story settings:** (a) night shift at a food-processing plant when a packaging line stops and the supervisor wants a restart time; (b) planned maintenance week at an automated distribution warehouse, working through a checklist with a senior mechanic.
- **Taster idea:** "The conveyor stops about twice a shift." Read a short maintenance log and a fault-code table, choose the first two things to check, then write the handover note for the next shift.
- **O*NET data quality:** 0 of 57 Work Context suppressed; 2 of 41 Work Activities; Incumbent; N 24-25; dated 08/2021.

### 4.3 Dental hygienist

- **O*NET-SOC:** 29-1292.00 Dental Hygienists. **Mapping:** `occupation`.
- **BLS 2025-35:** employment 225,300 to 243,200, +17,900, +8.0% (OOH: "8% (Much faster than average)"). "About 15,000 openings for dental hygienists are projected each year, on average, over the decade." Typical entry: associate's degree. https://www.bls.gov/ooh/healthcare/dental-hygienists.htm
- **Exposure evidence:** BLS category Low. Eloundou p23 (human), p30 (GPT-4); Felten p41 (under its older code 29-2021); Microsoft p15.
- **Why the work is hard to automate:** it is fine hand work inside a living person's mouth, on someone who may be anxious. O*NET: 100% use their hands more than half the time; 100% are exposed to disease or infection at least weekly. "Every state requires dental hygienists to be licensed." Demand follows an aging population keeping more of its own teeth; BLS Table 1.12 also notes "the expanding scope of practice of hygienists allows them to take on tasks previously performed by dentists" (in government settings).
- **Counter-case:** AI already reads dental X-rays and writes chart notes, which may trim the non-hands part of the job. Demand depends on dental insurance and household budgets. Employers are mostly small private practices. Felten's index puts the occupation near the middle, not the bottom.
- **Training route:** "Dental hygienists typically need an associate's degree in dental hygiene." "Programs usually take 3 years to complete." State licence required.
- **Conditions to show honestly:** "Many dental hygienists work part time", sometimes for more than one dentist. The work is repetitive and seated in one posture (O*NET: 72.7% sit more than half the time); the OOH page says nothing on physical strain, so a human should check that before a story implies it. 60.4% report time pressure at least weekly.
- **Two story settings:** (a) a busy private family practice with back-to-back appointments and a dentist who runs late; (b) a community health clinic or school-based program seeing children who have never had a cleaning.
- **Taster idea:** Read a day's schedule of eight patients with one-line notes, decide where the day will run late and what to raise with the dentist, then write how you would explain a gum-care routine to a nervous patient in plain words.
- **O*NET data quality:** 0 of 57 Work Context suppressed; 1 of 41 Work Activities; Incumbent; **small sample, N 16-17**; dated 08/2021.

### 4.4 Paramedic (emergency medical technician is the first step)

- **O*NET-SOC:** 29-2043.00 Paramedics. **Mapping:** `occupation`, with a required note: O*NET 31.0 lists 29-2042.00 Emergency Medical Technicians but has **no Work Context or Work Activities data for it**, so every job fact describes paramedics. If the role is titled "EMT or paramedic", use `broader_occupation` and say so.
- **BLS 2025-35:** paramedics 102,200 to 108,000, +5,800, +5.7%, 4,300 openings a year; emergency medical technicians 181,900 to 192,500, +10,600, +5.8%, 13,800 openings a year. OOH (both together): "6%" ("Faster than average"); "About 18,200 openings for EMTs and paramedics are projected each year, on average, over the decade." https://www.bls.gov/ooh/healthcare/emts-and-paramedics.htm
- **Exposure evidence:** BLS category Low for both. Paramedics: Eloundou p37 (human), p26 (GPT-4); Microsoft p24. Felten p32 (older combined code 29-2041).
- **Why the work is hard to automate:** it happens in homes, roadsides and stairwells, with hands on a patient, in minutes. O*NET: 100% work at arm's length or closer to other people; 93.6% are outdoors at least weekly. "All states require EMTs and paramedics to be licensed." Demand follows an aging population and emergencies, not technology.
- **Counter-case:** patient reports and dispatch are the paperwork side and are being automated (public safety telecommunicators are "Very high" in the BLS file). Ambulance services depend on public budgets and insurance reimbursement. Turnover is a known feature of the field: many use it as a stepping stone.
- **Training route:** EMT programs "typically take less than 1 year"; paramedic programs "require applicants to have EMT-Intermediate certification" (the page gives no length; BLS lists paramedics as needing less than 5 years of related work experience). State licence.
- **Conditions to show honestly (this is the role with the hardest conditions of the six):** "EMTs and paramedics have one of the highest rates of injuries and illnesses of all occupations." "Some EMTs and paramedics work extended shifts, such as ones lasting 12, 18, or 24 hours", including "nights, weekends, and holidays". "Their work also may be stressful, especially when it involves life-or-death situations." The app shows no wages; a reviewer should decide whether to say plainly that many people do not stay long.
- **Two story settings:** (a) a private ambulance crew in a city, call after call, with a hospital handoff that goes badly; (b) a rural county service with long transport times and one partner for the whole shift.
- **Taster idea:** Read four short dispatch notes that arrive in ten minutes, put them in order and say what you would ask the caller, then turn a messy set of observations into a clear 30-second spoken handoff. States clearly it makes no clinical decisions.
- **O*NET data quality:** 0 of 57 Work Context suppressed; 0 of 41 Work Activities; **Occupational Expert** (so facts read "of occupational experts surveyed"); N 29-31; dated 08/2026.

### 4.5 Firefighter

- **O*NET-SOC:** 33-2011.00 Firefighters. **Mapping:** `occupation` (municipal firefighters; wildland crews differ, say so in the note).
- **BLS 2025-35:** employment 355,300 to 368,400, +13,100, +3.7%. OOH: "Employment of firefighters is projected to grow 4 percent from 2025 to 2035, about as fast as the average for all occupations." "About 26,800 openings for firefighters are projected each year, on average, over the decade." Typical entry: postsecondary nondegree award, long-term on-the-job training. https://www.bls.gov/ooh/protective-service/firefighters.htm
- **Exposure evidence (the strongest of the six):** BLS category Low. Eloundou p22 (human), p24 (GPT-4); Felten p9; Microsoft p20.
- **Why the work is hard to automate:** physical rescue and fire suppression in unpredictable, dangerous places, as a crew, with public trust and public accountability. O*NET: 100% work at arm's length or closer to other people; 1.8% sit more than half the time. Communities fund fire protection whatever happens in technology. BLS Table 1.12 (forestry): "more frequent and severe wildfires will increase the demand for fire suppression."
- **Counter-case:** this is the weakest growth of the six; most openings come from replacing people who leave or retire. Numbers depend on local tax budgets. Drones, sensors and better building codes change tactics and reduce fires. Whether paid jobs are hard to get in a given area was not verified here.
- **Training route:** "Prospective firefighters must pass written and physical tests, complete interviews, and train at a fire academy." "Firefighters may need certain credentials, such as emergency medical technician (EMT) and paramedic certifications." At least 18 with a driver's licence. "Working as a volunteer firefighter may be helpful in getting a job as a career firefighter."
- **Conditions to show honestly:** "firefighters may work 24-hour shifts on duty, followed by 48 or 72 hours off duty"; living with the same crew; "most calls to firefighters are for medical emergencies, not fires".
- **Two story settings:** (a) a probationary firefighter's 24-hour shift at a suburban station: equipment checks, drills, three medical calls, a captain who corrects in front of the crew; (b) a seasonal wildland crew on a multi-day assignment away from home.
- **Taster idea:** Plan a station morning: order the equipment checks, read a simple floor plan of a local building and mark what the crew should know before a call there, and decide how to raise a concern with a senior crew member. No pretend firefighting.
- **O*NET data quality:** 5 of 57 Work Context suppressed (Deal With External Customers or the Public; Coordinate or Lead Others; Conflict Situations; Exposed to Contaminants; Exposed to High Places); 0 of 41 Work Activities; Incumbent; N 27-28; dated 08/2026. Three of the five suppressed elements are people-related, so dislike matching on those says nothing for this role.

### 4.6 Physician assistant (the role for a degree holder)

- **O*NET-SOC:** 29-1071.00 Physician Assistants. **Mapping:** `occupation`.
- **BLS 2025-35:** employment 168,900 to 204,600, +35,700, +21.1% (OOH: "21% (Much faster than average)"). "About 11,500 openings for physician assistants are projected each year, on average, over the decade." Typical entry: master's degree. https://www.bls.gov/ooh/healthcare/physician-assistants.htm
- **Exposure evidence (mixed; read this before agreeing):** BLS category Low. Microsoft p12 and Eloundou human rating p27 are low. But Eloundou's GPT-4 rating is p51 and Felten is p54, the middle of the range, about the same as registered nurses (p46, p57). Nurse practitioners, who do similar work, are "High" in the same BLS file. So "Low" here rests mainly on the observed-usage measures. Diagnosis and documentation are the kind of thinking work AI assists.
- **Why the work is hard to automate:** examining patients in person, doing procedures, and carrying legal responsibility for decisions under a licence. O*NET: 88.9% work at arm's length or closer to other people; 88.9% are exposed to disease or infection at least weekly. "All states and the District of Columbia require physician assistants to be licensed." Demand follows the aging population and a shortage of physicians' time.
- **Counter-case:** AI diagnostic and note-taking tools could let each clinician see more patients, which cuts either way for jobs. Nurse practitioners compete for the same positions (BLS projects them at +41.0%). State scope-of-practice rules and insurance payment policy drive demand.
- **Training route:** "Applicants to these programs typically have a bachelor's degree and experience caring directly for patients." "Physician assistant education programs usually take at least 2 years of postbaccalaureate study." Patient-care experience is often gained as an EMT or medical assistant, which links to role 4.4. **This is a longer road than the brief's 0-4 years for anyone without a degree**, and admission requirements were not checked beyond the OOH page.
- **Conditions to show honestly:** "Work schedules vary and may include nights, weekends, or holidays." "Physician assistants also may be on call." O*NET: 81.1% report time pressure at least weekly.
- **Two story settings:** (a) a rural family-medicine clinic where the physician assistant is the only clinician on site two days a week; (b) an orthopedic surgery team: clinic in the morning, assisting in the operating room in the afternoon, with a surgeon who gives little feedback.
- **Taster idea:** Read three short intake summaries, write the next three questions you would ask each patient, mark which one you would take to the supervising physician and why, then explain one plan to the patient in plain words. No diagnosis is asked for or scored.
- **O*NET data quality:** 0 of 57 Work Context suppressed; 0 of 41 Work Activities; **Occupational Expert**; N 34-37; dated 08/2021.

## 5. Proposed in-app "outlook" wording

Two sentences at most: one published fact, one limit. Suggested label: "Outlook (BLS projection, not a promise)". Each note links to its source. Percentages are the OOH's rounded figures so a user who follows the link sees the same number.

| Role | Proposed note | Source |
|---|---|---|
| Plumber | "BLS projects employment of plumbers, pipefitters and steamfitters to grow 7% from 2025 to 2035. The work is done by hand in buildings that are all different, which current AI tools do little of; no one can promise how any job will change." | https://www.bls.gov/ooh/construction-and-extraction/plumbers-pipefitters-and-steamfitters.htm |
| Industrial machinery mechanic | "BLS projects employment of industrial machinery mechanics to grow 17.8% from 2025 to 2035, partly because more automated machinery needs repair. Jobs depend on where factories are, and projections are not promises." | https://www.bls.gov/emp/ind-occ-matrix/ai-exposure-categories.xlsx (also the OOH page in 4.2) |
| Dental hygienist | "BLS projects employment of dental hygienists to grow 8% from 2025 to 2035. Most of the work is hands-on care of a patient, which current AI tools do little of; software may change the record-keeping side, and no projection is a promise." | https://www.bls.gov/ooh/healthcare/dental-hygienists.htm |
| Paramedic | "BLS projects employment of EMTs and paramedics to grow 6% from 2025 to 2035. The work is in-person emergency care, which current AI tools do little of; the conditions are demanding, and no one can promise how any job will change." | https://www.bls.gov/ooh/healthcare/emts-and-paramedics.htm |
| Firefighter | "BLS projects employment of firefighters to grow 4% from 2025 to 2035, about as fast as the average for all jobs. The work is physical and on scene, which current AI tools do little of; hiring depends on local budgets." | https://www.bls.gov/ooh/protective-service/firefighters.htm |
| Physician assistant | "BLS projects employment of physician assistants to grow 21% from 2025 to 2035. The role combines hands-on care with diagnosis and records, and AI tools are already used for some of that thinking work, so how the job changes is uncertain." | https://www.bls.gov/ooh/healthcare/physician-assistants.htm |

Optional second source line for any note: "BLS places this occupation in its [Low / Moderate] relative AI exposure group. BLS says exposure does not imply job loss, and Low does not mean unaffected." Source: https://www.bls.gov/emp/publications/ai-exposure-categories.htm

Words never to use in the app for these roles: AI proof, future proof, safe, secure, guaranteed, recession proof, "will always be needed".

**A fairness point for the founder.** If outlook notes appear only on these six, the other 18 roles look unexamined. The same BLS file projects declines for several of them (customer service representatives -5.3%, bookkeeping clerks -5.6%, shipping and inventory clerks -7.6%, computer user support specialists -3.5%, graphic designers -1.7%). Showing the note on all 24, including the unwelcome ones, would be more honest; that is a product decision, not made here.

## 6. Not verified, could not open, and what a human should check

**Sources that could not be opened (403 or timeout), so nothing here relies on them:**
- OECD Employment Outlook 2023 (https://www.oecd.org/en/publications/oecd-employment-outlook-2023_08785bba-en.html)
- Goldman Sachs, "The Potentially Large Effects of Artificial Intelligence on Economic Growth", 2023 (gspublishing.com)
- McKinsey Global Institute, "Generative AI and the future of work in America", 2023 (timed out twice)
- Felten, Raj and Seamans paper text (Wiley). Their data file and its readme were opened; the paper's own caveats were not read.
- BLS spreadsheets could not be downloaded directly with `curl` (403); they were retrieved through the web fetch tool and parsed locally. The O*NET files were downloaded directly.
- Eisfeldt and others (one of BLS's five inputs) was not looked at separately.

**Read only as an abstract or summary page:** Eloundou and others (abstract; data file used directly); Microsoft "Working with AI" (abstract; data file used directly); ILO Working Paper 140 (summary page, which does not show scores for trades, health or protective occupations); the critique at arXiv 2605.21743 (seen only through a search summary).

**Weak points in the evidence:**
1. **The horizon.** BLS projects ten years. Nothing here supports a 20-year claim.
2. **Robots are not measured.** Every exposure source covers language-model tools. Hands-on work scores low partly because the studies do not look at physical automation.
3. **BLS warns against this use.** Its categories are relative rankings of exposure, not predictions, and BLS states that Low does not mean safe.
4. **Physician assistant is contested** (section 4.6), and BLS does not say which 75 occupations had estimated values.
5. **Percentile ranks are this document's arithmetic**, not published figures; Eloundou ranks are among 923 O*NET occupations, Felten among 774, Microsoft among 785. Someone should recompute before any rank is shown to users (recommended: do not show ranks at all).
6. **OOH text was read through a summarising tool.** Quoted sentences should be checked against the live pages before use, especially: the industrial machinery mechanic growth figure (17.8% in the table; the OOH text reportedly says 18%), and whether each OOH page still shows 2025-35 figures at the time of release.
7. **O*NET samples are small** (dental hygienists N 16-17). Paramedic and physician assistant figures come from occupational experts, not workers. The O*NET shares quoted in section 4 were computed for this document and are not yet in `data/onet_task_mix.json`.
8. **Conditions not verified here:** how hard paid firefighter jobs and physician assistant program places are to get; physical strain for dental hygienists; how long EMTs typically stay. The app shows no wages, and pay matters most for the paramedic role; a reviewer should decide how to describe that without figures.

**Open decisions for the founder:**
- Keep physician assistant as the degree-holder role, or swap it for heating and air conditioning mechanic (stronger on route length, no degree needed) or construction manager (bachelor's entry, but "High" exposure).
- Whether one emergency role is enough (drop firefighter for heating and air conditioning mechanic or veterinary technologist).
- Whether outlook notes go on all 24 roles or none.

## 7. As built (2026-11-27)

The director chose the six roles in section 1 and outlook notes on all 24 roles. Before anything was stored, the BLS figures were read again from the BLS table itself (`ai-exposure-categories.xlsx`, fetched from bls.gov on 2026-11-27) and the pages named below were reopened.

**Figures: no number in this document had to be corrected.** Percent change, numeric change, openings, entry education and exposure category for the six roles, and the comparison figures quoted for existing roles, all match the table. The 3.5% all-occupations figure and the 27 August 2026 release date match the news release.

**Corrections and differences found:**

- **Industrial machinery mechanic.** The app shows 17.8% (the table's figure for 49-9041 alone) and cites the table. The OOH page is for three occupations together and says 14%; its own table lists 18 for industrial machinery mechanics. Section 5's proposal to use OOH-rounded figures was not followed: every role uses the table's one-decimal figure so all 24 come from one source.
- **Declining roles.** Section 5 lists five existing roles projected to decline. There are seven: also wholesale sales representatives (-0.9%) and secondary school teachers (-0.2%).
- **A quotation not found.** Section 1 says BLS calls its projections "not designed to capture extremely rapid technological change". The fact sheet has "The projections are not intended to be a forecast of what the future will be" but that second phrase was not on the page when reopened, so the app does not use it.
- **Quotations that read differently on the live pages:** dental hygienists, "All states require dental hygienists to be licensed; requirements vary by state" (not "Every state requires"); firefighters, "fire departments may require firefighters to have other credentials, such as emergency medical technician (EMT) certification"; EMT programs "typically take less than 1 year for EMT-Basic certification". The 2-year industrial maintenance degree quoted in 4.2 was not returned when the page was reopened, so the entry question does not mention it.
- **Outlook wording.** The per-role "why" sentences proposed in section 5 ("which current AI tools do little of") were not used: they are this document's reading of the studies, not a published figure. The app shows the projection, the BLS exposure group with BLS's caveat, and one fixed limit sentence.
- **Firefighter** was excluded from dislike matching (see `CONTENT_REVIEW.md`); section 4.5 had only noted the suppressed people figures.
- **Story settings** follow section 4, except the plumber service story has no upset homeowner (the O*NET figures would contradict it) and the people moments were chosen from the app's existing themes.

Not rechecked: the exposure percentiles, the outside studies in section 2, and BLS Table 1.12. None of them is used in the app.
