# Company Tracker

A private operations dashboard for a solo founder-operator tracking cash position, client revenue, project delivery, and strategic goals — built for the hundredth daily glance, not for demos.

## Language

### Revenue

**Client**:
An organisation the operator bills for work; the atomic unit of revenue. Every project, timesheet, and budget belongs to a client.
_Avoid_: Customer, account, contract

**Flat-Fee Client**:
A client billed a fixed monthly subscription regardless of hours worked. The only client type that contributes to MRR.
_Avoid_: Retainer client, subscription client

**Hourly Client**:
A client billed per hour, up to a monthly budget cap. Does not contribute to MRR; revenue appears as uninvoiced work.
_Avoid_: Time-and-materials client, T&M client

**One-Off Client**:
A client engaged for a single project with no recurring billing. Excluded from MRR and budget tracking.
_Avoid_: Project client, single-engagement client

**Tier**:
The pricing bracket of a flat-fee client — either `ai_agent_50` ($50/mo) or `ecommerce_250` ($250/mo) or `custom`. The only input to MRR calculation.
_Avoid_: Plan, package, subscription level

**MRR (Monthly Recurring Revenue)**:
The sum of all active flat-fee clients' tier values. Hourly and one-off clients do not contribute.
_Avoid_: ARR divided by 12, monthly revenue

**Uninvoiced Work**:
Billable hours logged but not yet included in a sent invoice. Valued at the client's hourly rate; represents near-term cash inflow.
_Avoid_: Work in progress, unbilled hours, pending revenue

**Budget Cap**:
The maximum billable hours per calendar month for an hourly client. Reaching 90% triggers a capacity warning.
_Avoid_: Hour limit, monthly allocation, retainer hours

**Budget Utilisation**:
Percentage of a client's budget cap consumed this month by uninvoiced timesheets. The only metric that drives the capacity alert.
_Avoid_: Usage, burn rate (that term is reserved for the operator's own cash burn)

### Delivery

**Project**:
A discrete engagement or deliverable scoped to a single client, progressing through a fixed stage sequence.
_Avoid_: Engagement, task, work order

**Stage**:
The position of a project in the delivery funnel: `incoming` → `proposal` → `pipeline` → `completed`.
_Avoid_: Status, phase, state

**Incoming**:
A project stage. The lead or request exists but no quote has been sent.
_Avoid_: Lead, prospect, inquiry

**Proposal**:
A project stage. A quote or scope document has been sent to the client; awaiting approval.
_Avoid_: Quote, bid, estimate stage

**Pipeline**:
A project stage. The project is approved and in active delivery.
_Avoid_: Active, in-progress, work in progress (WIP)

**Completed**:
A project stage. Delivery is finished; the project is archived from the active delivery view.
_Avoid_: Done, closed, finished, archived

**Progress**:
An integer 0–100 representing how far through delivery a project is. Informs the AI brief's risk analysis; not shown in the delivery UI tabs.
_Avoid_: Completion percentage, percent done

**Expected Close Date**:
The target delivery or invoice date for a project. Absence means no committed timeline.
_Avoid_: Due date, deadline, delivery date

### Finance

**Cash Balance**:
The operator's current bank balance, entered manually. The numerator of the runway calculation.
_Avoid_: Cash on hand, bank balance, liquid assets

**Burn**:
The operator's fixed monthly operating expenditure. The denominator of the runway calculation.
_Avoid_: Operating costs, overhead, monthly expenses

**Runway**:
Months of cash remaining before depletion, assuming no new revenue: `cash balance ÷ burn`. A pure burn metric — does not account for MRR.
_Avoid_: Cash runway, months of cash, operating months

### Goals

**Plan**:
A forward-looking financial target of type `sales` or `fundraising`, tracked by quarter and named stage.
_Avoid_: Goal, OKR, target, milestone

**Sales Plan**:
A plan tracking revenue expansion targets (e.g. retainer growth).
_Avoid_: Revenue goal, sales target

**Fundraising Plan**:
A plan tracking capital raise progress (e.g. pre-seed round).
_Avoid_: Raise, funding goal, investment target

### Operations

**Timesheet**:
A single record of hours worked for a client on a given date, with an invoice status.
_Avoid_: Time entry, log entry, work log

**Invoice Status**:
The billing state of a timesheet: `uninvoiced` (logged, not billed), `invoiced` (included in a sent invoice), `paid` (client has paid).
_Avoid_: Payment status, billing status

**AI Brief**:
A generated three-point executive summary of operational risk, produced on demand by querying project and client data through an LLM. Advisory only; does not mutate data.
_Avoid_: AI report, analysis, summary

## Relationships

- A **Client** has zero or more **Projects** and zero or more **Timesheets**
- A **Project** belongs to exactly one **Client** and has exactly one **Stage**
- A **Timesheet** belongs to exactly one **Client** and carries exactly one **Invoice Status**
- A **Flat-Fee Client** has a **Tier** that determines its contribution to **MRR**
- An **Hourly Client** has a **Budget Cap** that defines its **Budget Utilisation**
- **Runway** is derived from **Cash Balance** and **Burn** only — **MRR** does not feed into it
- A **Plan** is independent of **Clients** and **Projects**; it is a strategic overlay, not a financial derivative

## Example dialogue

> **Dev:** "Should we surface the project's **progress** in the delivery tabs, or just the **stage**?"
> **Domain expert:** "The tabs are keyed on **stage** — that's the operator's navigation tool. **Progress** is input for the **AI brief** to detect stalled **pipeline** work; it doesn't belong in the tab list itself."

> **Dev:** "When a client churns, do we archive their **timesheets**?"
> **Domain expert:** "No. **Timesheets** stay. **Uninvoiced work** from a churned client still needs to be invoiced and paid. You filter by client status for display, but you never delete the records."

> **Dev:** "Is **runway** improved by winning a new flat-fee client?"
> **Domain expert:** "Not in this model. **Runway** is `cash balance ÷ burn` — a static burn metric. A new **MRR** client improves the business reality but not the dashboard **runway** number until the cash actually lands in the bank."

## Flagged ambiguities

- "pipeline" is used both as a **Stage** (`stage = 'pipeline'`) and informally to mean "all active work." In this codebase, **Pipeline** always refers to the specific stage value. The colloquial sense should be avoided.
- "status" appears on both **Client** (`active` / `churned`) and **Timesheet** (`uninvoiced` / `invoiced` / `paid`). Use **Client Status** and **Invoice Status** to disambiguate.
- "budget" is used for hourly clients' **Budget Cap** (hours) and informally for cash/financial budgets. In this codebase, **Budget** without qualification always means the hourly **Budget Cap** in hours, never a dollar budget.
