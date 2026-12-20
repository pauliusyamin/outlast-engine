# Outlast workshop pilot

Run a 90-minute, facilitator-led workshop on one projected laptop. One to six teams share a shock sequence. The facilitator records each team's response privately on paper first, then enters all choices. Use the same computer throughout. This pilot supports an organisation booking a session and paying by invoice outside the software. There is no checkout or access control.

## Prepare

Run `npm ci --ignore-scripts` and `npm run build` on Node 24. Copy `dist/Outlast.html` to the presentation computer and open it in a current desktop browser. The app has no external runtime dependencies. If local files are restricted, run `python3 -m http.server 3000 --bind 127.0.0.1 --directory dist` from the repository and open http://127.0.0.1:3000/Outlast.html on that computer. Rehearse a full backup and restore with the actual browser and projector before accepting a booking.

Agree on a learning objective, scope, fee, tax treatment, cancellation terms and report recipient with the buyer. Ask the sponsor for one real dependency to discuss without disclosing sensitive data. Use fictional team names. Provide paper and a pen for each group.

## Run the room

- **0–10 minutes** — Read the customer brief. Assign an operations lead, finance lead and worker representative. Ask which outcome the team would sacrifice last.
- **10–20** — Choose a starting design, capacity and monthly price. Run the ordinary quarter. Compare setup costs with operating margin.
- **20–60** — Allow ten minutes for each crisis. Read the brief, start the five-minute discussion timer, then collect each team's option, optional investment and reasoning. Confirm choices aloud before locking. Review the previous round at the next screen. Download a backup after each round.
- **60–75** — Compare net cash, worker protection and fill rate against the common benchmark. Check the decision record for the final crisis. Which backup failed alongside its primary resource? Who bore the cost of continuity?
- **75–90** — Choose a transfer experiment with an owner and review date. Print the PDF and inspect it before sharing. Ask what decision the group would now change and why.

## Protect session data

One session is stored in this browser when storage is available. Unsubmitted forms and the timer are temporary. Local file storage varies by browser. Keep downloaded JSON backups private. Use Open backup on the setup screen to recover committed rounds in the same version. The backup replays model results for consistency and does not authenticate the facilitator. Clearing a session leaves downloads intact. Remove local copies according to the agreed retention period. Deliver only the agreed PDF to the sponsor.

## Constraints

A common case keeps comparisons interpretable. Teams start with 20 target customers, choose one of three designs, set a €400–1,200 fee and capacity of 6–30, and can add one component per round. The five-minute timer is advisory. No customer data, payment information or participant accounts are required. This is a decision exercise with illustrative parameters. Avoid presenting it as an assessment of an actual organisation's readiness.
