# Scene catalogue (engine/scenes.js)

Every narration sentence gets one `visual` — or `visuals: [a, b]` to split a long sentence (each part ≥ 2 s of speech).
Pick the scene that **acts out** what the sentence says. Optional on every visual: `"kick"` — a short yellow tag at the top
(≤ 30 chars, e.g. "₹10,000 CRORE PLAN"). Text inside scenes is English. Numbers are plain numbers (no commas in JSON).

| scene | use it for | params |
|---|---|---|
| `map_zoom` | where it happened (first sentence of a state story) | `state` (ap tg ka tn kl mh dl up wb …), `label`, `sublabel` |
| `parliament` | bills, Lok Sabha/Rajya Sabha, seats, assemblies | `from`, `to` (seat counts, ≤ 1200), `label` |
| `speaker` | "X said / urged / announced" | `who` (e.g. "CM Naidu", ≤ 18 chars), `quote` (≤ 60 chars, paraphrase) |
| `debate` | government vs opposition, two sides | `left`, `left_quote`, `right`, `right_quote` (≤ 40 chars each) |
| `money` | budgets, schemes, funds, investments | `amount`, `prefix` (default ₹), `suffix` (" cr", " lakh cr"), `label`, `backdrop`: dry / village / city |
| `drought` | heat, drought, water scarcity | `temp` (e.g. "42°C") |
| `water_works` | tanks, irrigation, groundwater, rain recharge | `amount`, `prefix`, `suffix`, `label`, `place` |
| `calendar` | dates, deadlines, festivals, "from January" | `month`, `day`, `event`, `decor`: kites / lamps / none, `months` (bar of N), `per`, `bar_label` |
| `warship` | navy, defence, coast | `big` (e.g. "7/7"), `label`, `pennant` |
| `trophy` | wins, titles, awards, medals | `big` (e.g. "4th", "GOLD"), `label`, `stars` |
| `sport` | match action | `sport`: cricket / hockey / football / badminton / chess / kabaddi, `score` (e.g. "IND 2–1 CHN") |
| `market` | Sensex, Nifty, rupee, prices, economy up/down | `direction`: up / down, `index`, `value` (text), `change` (text) |
| `stat` | any other number | `value`, `from`, `prefix`, `suffix`, `label`, `icon` (rupee up down chip globe people bolt health plane home water car), `bars` [..], or `text` |
| `rocket` | ISRO, space launches, missiles tests | — |
| `court` | Supreme Court / High Court orders | `verdict` (≤ 50 chars) |
| `transport` | railways, airports, highways, metro | `mode`: train / plane / road / metro |
| `city` | urban development, infrastructure, housing | — |
| `farm` | farmers, crops, MSP, harvest | `mood`: harvest / green |
| `weather` | rain, cyclone, cold wave, floods, heatwave | `kind`: rain / cyclone / cold / flood / heat |
| `election` | polls, turnout, results | `value`, `suffix` (default %), `label` |
| `temple` | Tirumala, festivals at temples, devotees | — |
| `handshake` | agreements, MoUs, diplomacy, alliances | `left`, `right` |
| `factory` | industry, jobs, manufacturing, investment | `value`, `prefix`, `suffix`, `label` |
| `health` | hospitals, health schemes, disease news | — |
| `tech` | apps, AI, startups, telecom, digital | — |
| `education` | schools, exams, results, universities | — |

The intro (`title_intro`) and outro (`outro_subscribe`) are added automatically.
People are always generic cartoon figures — never try to draw a real person's face; name them only in `who`/labels.
