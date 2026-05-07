# Metric reference — Ops Floor TV

Source SQL captured from existing Preset charts. Each metric will be rendered three times on the dashboard (Last Week, Month-to-Date, Target) by varying only the `WHERE DATE_VALUE/ACTIVITY_DATE` clause.

**Final metric list (5 panels):**
1. Emails per Hour — **CS** subset
2. Emails per Hour — **FS** subset
3. Occupancy
4. QAI
5. Single Unit Occupancy (Single Unit Email/Chat)

**Reference dashboards** (sources for the SQL above):
- `https://610430a5.eu5a.app.preset.io/superset/dashboard/233/?native_filters_key=m82ge8FAZcQ`
- `https://610430a5.eu5a.app.preset.io/superset/dashboard/296/?native_filters_key=vDN60Tqhz38`
- `https://610430a5.eu5a.app.preset.io/superset/dashboard/456/?native_filters_key=3pufrEVGIkQ`

**Open question:** team dimension — see [Open questions](#open-questions) below.

---

## 1 & 2. Emails per Hour — CS and FS variants

- **Source:** `prod.prs_ops.prs__all_agent_daily_productivity_metrics__ops` (Preset `dataset_id: 1265`)
- **Team-lead column:** `REPORTING_TO`
- **Reference chart (overall):** chart_id 7586 (`/superset/dashboard/p/bjpBR66dB3v/`)
- **Date column:** `DATE_VALUE`

```sql
SUM(INTERCOM_REPLIES_SENT) / NULLIF(SUM(TOTAL_EMAIL_TIME), 0) AS "Avg. Emails per Hour"
```

Filter skeleton (existing): `JOB_TITLE IN (<long ops-roles list>) AND DEPARTMENT IN ('Customer Operations UK', 'Customer Operations', 'Collections (Ops) UK') AND TOTAL_EMAIL_TIME >= 1`.

**CS/FS split** — TBC how this is sliced. Two candidate paths:

- **(a)** If `prs__all_agent_daily_productivity_metrics__ops` carries an `ASSEMBLED_TEAM_NAME` (or similar function/team column), filter `WHERE LEFT(ASSEMBLED_TEAM_NAME, 2) = 'CS'` for the CS chart and `'FS'` for the FS chart.
- **(b)** Use existing CS/FS charts in dashboards 233/296/456 if they already exist in that shape — preferred.

Need to confirm the existing chart's WHERE clause when split by CS vs FS.

---

## 3. Occupancy (CS vs FS rollup)

- **Source:** `prod.mrt_ops.mrt__assembled_daily_activity_10_min_schedule__ops` (Preset `dataset_id: 1575`)
- **Team column:** `ASSEMBLED_TEAM_GROUP_NAME` (values: `'CS'`, `'FS'` — the rollup of `ASSEMBLED_TEAM_NAME`)
- **Reference chart:** chart_id 7065 (dashboard 296)
- **Date column:** `ACTIVITY_DATE`

```sql
SUM(HAS_ACTIVITY_FLAG) / COUNT(HAS_ACTIVITY_FLAG) AS "occupancy%"
```

Filter skeleton: `IS_PRODUCTIVE = TRUE AND ASSEMBLED_TEAM_GROUP_NAME IN ('CS', 'FS')`.

Interpretation: share of 10-min slots that have any activity, among productive slots.

> 📌 **Useful discovery:** the column `ASSEMBLED_TEAM_GROUP_NAME` ('CS' / 'FS') is exactly the rollup needed for the Email/Hour CS/FS split too — no `LEFT(name, 2)` hack needed. The Assembled-team table joins agents → both `ASSEMBLED_TEAM_NAME` (specific) and `ASSEMBLED_TEAM_GROUP_NAME` (CS/FS rollup).

---

## 4. Single Unit Email/Chat (Single Unit Occupancy)

- **Source:** `prod.mrt_ops.mrt__assembled_daily_activity_10_min_schedule__ops` (Preset `dataset_id: 1575`)
- **Team column:** `ASSEMBLED_TEAM_NAME` (different from #1!)
- **Reference chart:** chart_id 11210
- **Date column:** `ACTIVITY_DATE`

```sql
SUM(
  CASE
    WHEN COALESCE(intercom_chat_replies, 0) + COALESCE(intercom_email_replies, 0) = 1
    THEN 1
    ELSE 0
  END
) / NULLIF(COUNT(has_activity_flag), 0) AS "Single Unit Email/Chat"
```

Filter skeleton:
```
ASSEMBLED_TEAM_NAME IN ('CS Autos', 'CS Cards', 'CS Loans',
                       'FS Autos', 'FS Autos, FS Loans', 'FS Cards', 'FS Loans')
AND IS_PRODUCTIVE = TRUE
AND ACTIVITY_DAY_OF_WEEK_NAME IN ('Mon','Tue','Wed','Thu','Fri')
AND ACTIVITY_NAME IN ('Email + Chat', 'Auto Emails',
                     'UK Fraud Emails', 'Fraud Tickets - Zable Email')
```

Interpretation: share of productive weekday 10-min activity slots where the agent sent **exactly one** reply (chat or email combined).

---

## 5. QAI (Pass Rate %)

- **Source:** `stg__qa_ai_results__ops` joined to `STG_BAMBOO.STG__EMPLOYEE__BAMBOO` on `agent_identity = work_email` (Preset `dataset_id: 2695`)
- **Team column:** `AGENT_DEPARTMENT` (different again from the others)
- **Reference chart:** chart_id 10266 (dashboard 456)
- **Date column:** `INTERACTION_DATE`

Pass rate metric (the QAI being shown on the TV):
```sql
1 - (
  COUNT(DISTINCT CASE WHEN FAIL_FLAG = 1 THEN INTERACTION_ID END)
  / NULLIF(COUNT(DISTINCT INTERACTION_ID), 0)
) AS "Pass Rate %"
```

`FAIL_FLAG = 1` if any of these are 'no': `did_agent_probe_financial_difficulty`, `did_agent_probe_vulnerability`, `did_agent_raise_complaint`, `were_answers_respectful`, `idv_protocol_followed`.

Subquery already pulls `b.reporting_to` from BambooHR — so a TL-grain version is doable by changing `GROUP BY AGENT_DEPARTMENT` to `GROUP BY reporting_to`.

---

## Team-dimension matrix (the design tension)

| Metric | Team column | Type |
|---|---|---|
| Email/Hour | `REPORTING_TO` | Team Lead name (BambooHR-derived) |
| Occupancy | `ASSEMBLED_TEAM_GROUP_NAME` | CS / FS rollup |
| Single Unit | `ASSEMBLED_TEAM_NAME` | Specific Assembled team (e.g. 'CS Cards') |
| QAI | `AGENT_DEPARTMENT` | Department (e.g. 'Customer Operations UK') |

This is the core blocker for a single rotating filter. Three resolutions, in order of effort:

1. **Don't unify — rotate the existing dashboards as separate views** (v0 / fastest). The TV cycles dashboard 233 → 296 → 456 every 5 min. Each dashboard already shows its metric in its native dimension. Zero new SQL. Ships today.
2. **Build new charts that all use a common dimension** (v1). Each metric's source query is rewritten to group by the same column — most likely `REPORTING_TO`, leveraging the BambooHR join already used in the QAI query. Need to confirm `REPORTING_TO` is available on every source dataset (or join it in). 1–2 days of dbt/SQL work.
3. **Two parallel rotations** — one for CS/FS rollup metrics (Occupancy), one for TL-grain (Email/Hour, QAI). Messier mental model.

---

## Open questions

### Team dimension mismatch

Email/Hour uses `REPORTING_TO` (team lead). Single Unit uses `ASSEMBLED_TEAM_NAME` (Assembled team like 'CS Cards'). For the Phase 2 rotation to work cleanly all charts must rotate on the **same dimension**.

Options:
1. **Use `REPORTING_TO` everywhere.** Requires `REPORTING_TO` to exist on `mrt__assembled_daily_activity_10_min_schedule__ops`. To verify, run:
   ```sql
   DESCRIBE TABLE prod.mrt_ops.mrt__assembled_daily_activity_10_min_schedule__ops;
   ```
   If yes — easy. Just swap `GROUP BY ASSEMBLED_TEAM_NAME` → `GROUP BY REPORTING_TO`.
2. **Use `ASSEMBLED_TEAM_NAME` everywhere.** Requires that column to exist on `prs__all_agent_daily_productivity_metrics__ops`. Likely also true.
3. **Two-axis rotation.** Build two separate dashboards, alternate them. Messier, more work.

Recommendation: pursue (1). It matches the user's stated mental model ("Eirini's team" = a TL name).

### Targets source

Three options for where target values come from:
- (a) A Snowflake targets table — cleanest, version-controlled
- (b) Hardcoded constants in each chart's SQL — fastest first iteration
- (c) Spreadsheet uploaded to Preset

To be decided.
