# Interview Prep Guide — Trade PnL Reconciliation Engine

This document serves as a comprehensive guide for explaining this project in technical and business interviews (e.g., for Product Control Analytics, Quant Development, or Finance Technology roles at investment banks like HSBC).

---

## 1. Project Pitch (The "Tell Me About This Project" Answer)

> **"I built a Trade PnL Reconciliation & Valuation Engine designed to automatically detect discrepancies—known as 'breaks'—between Front Office trading platforms (System A) and Product Control/Risk ledgers (System B). The tool ingests daily CSV feeds, validates rows against a Pydantic schema, stages valid records in a relational database, performs variance analysis using pandas, and outputs structured audit reports in Excel and the console. The core reconciliation code is covered by automated unit tests with 92% coverage."**

---

## 2. Key Accomplishments (What We Have Done)
*   **Structured Pipeline:** Scaffolding with configuration (`.env` & `docker-compose.yml` for Postgres) and a synthetic data generator that creates matching and mismatching trades, missing trades, and malformed rows.
*   **Robust Data Ingestion:** Developed a row-by-row parser using `csv.DictReader` and validated inputs using Pydantic schemas. Invalid rows (such as text values in numeric PnL fields or missing valuations) are logged using `loguru` and skipped, ensuring bad data does not corrupt the database staging tables.
*   **Idempotency & DB Design:** Staged data using SQLAlchemy models with a unique constraint on `(trade_id, valuation_date, source_system)`. Ingestion cleans up previous staging runs for the same date/system before writing to ensure idempotency.
*   **Pandas-Powered Reconciliation:** Performed outer-join merges in pandas on `trade_id` for a specific valuation date. Computed absolute and relative differences for PnL and Valuation amounts, flagged breaks based on configurable absolute and relative thresholds, and categorized breaks.
*   **Automated Excel & Console Auditing:** Designed formatted console tables via `rich` and generated multi-sheet Excel workbooks (`Summary`, `Reconciliation Breaks`, `All Merged Trades`) using `openpyxl` with styled headers, auto-adjusted column widths, currency formats, and color-coded status flags.
*   **TDD Test Coverage:** Wrote unit tests in `pytest` verifying boundary conditions for tolerances, missing trades, validation, and database ingestion, achieving **92% code coverage** on core business logic.

---

## 3. Technical Interview Questions & Answers

### Q1: Why did you use pandas for the reconciliation logic instead of doing it directly in SQL?
**Answer:**
*   **Memory vs. Scalability:** SQL is highly efficient for relational joins on massive tables. However, pandas is the industry standard for analytical transformations and complex business rules (like percentage variance calculations with division-by-zero checks) because it executes entirely in-memory and provides extremely rich matrix operations.
*   **Product Control Alignment:** Financial analysts and Product Controllers use pandas / Excel models for prototyping. Writing the core reconciliation in pandas makes it easy to share logic, write unit tests on dataframes without database dependencies, and export formatted worksheets directly.
*   **Best of Both:** In this engine, we use SQL to pull only the relevant subset of trades (filtered by date) and then perform the analytical comparison in pandas. This hybrid approach keeps database queries lightweight while retaining pandas' computational flexibility.

### Q2: How did your reconciliation code handle division-by-zero errors when calculating relative PnL and valuation variances?
**Answer:**
If System A has a PnL of `$0.00` and System B has a PnL of `$100.00`, a simple percentage change formula would crash or return `infinity`. To make the variance calculation robust in pandas, I used `numpy.where` to handle these division edge cases:
```python
df_merged["pnl_diff_pct"] = np.where(
    df_merged["pnl_amount_a"] != 0,
    df_merged["pnl_diff_abs"] / df_merged["pnl_amount_a"].abs(),
    np.where(df_merged["pnl_amount_b"] != 0, 1.0, 0.0)
)
```
*   If System A PnL is non-zero, it divides absolute difference by the absolute value of A.
*   If System A PnL is zero, but System B is non-zero, it returns `1.0` (representing a 100% relative difference).
*   If both are zero, it returns `0.0` (no difference).

### Q3: What is idempotency, and how did you guarantee it during database ingestion?
**Answer:**
Idempotency means that running an operation multiple times produces the same result as running it once. If a user runs the ingestion CLI for date `2026-08-01` twice, it should not double the rows or fail with unique constraint violations.
I achieved this by implementing a **delete-before-insert** routine inside `src/ingest.py`:
```python
for val_date in valuation_dates:
    stmt = delete(StagingTrade).where(
        StagingTrade.source_system == source_system,
        StagingTrade.valuation_date == val_date
    )
    session.execute(stmt)
session.bulk_save_objects(valid_trades)
```
Before inserting the validated CSV rows, we clean up any pre-existing rows matching that specific date and source system in the staging database. This guarantees a clean, idempotent slate on every run.

### Q4: How does your application validate data schemas, and how are malformed rows handled?
**Answer:**
I used **Pydantic v2** models to validate each incoming row. The `TradeIngestSchema` defines the expected data types (e.g. `pnl_amount` and `valuation_amount` as float, `valuation_date` as date) and validation rules (e.g. currency must be exactly 3 characters, source system must be 'A' or 'B'). 
During ingestion, we loop through the CSV rows and validate them one-by-one. If validation fails, we catch the `ValidationError`, log a warning containing the exact row index and raw values, increment a rejected row counter, and proceed to validate the next row. This prevents a single bad row from crashing the entire batch ingestion.

---

## 4. Finance & Domain Interview Questions & Answers

### Q5: What is a "reconciliation break," and why does it matter in Product Control?
**Answer:**
A reconciliation break occurs when the financial values (like daily PnL or balance-sheet valuation) for a specific trade or desk do not match between different core systems.
It is critical to identify breaks because:
1.  **P&L Accuracy:** Front Office PnL estimates must align with official Product Control accounting ledgers. Discrepancies could indicate mispriced trades, unrecognized trading losses, or rogue activity.
2.  **Valuation/Collateral Risk:** Discrepancies in `valuation_amount` affect the margining and collateral exchanged with counterparties. Under-valuation results in unhedged risk, while over-valuation ties up capital.
3.  **Audit & Compliance:** Regulators require banks to maintain tight financial controls. Unresolved breaks lead to audit failures and regulatory penalties.

### Q6: Why do we configure both absolute and relative tolerance thresholds?
**Answer:**
Using only an absolute or only a relative threshold leads to excessive noise or missed breaks:
*   **Case 1: Large Trade, Small % Difference.** A trade valued at `$100,000,000` with a `0.1%` relative difference has a `$100,000` absolute discrepancy. If we only checked relative tolerance (e.g. >1%), we would miss this massive `$100,000` break.
*   **Case 2: Small Trade, Large % Difference.** A trade with a PnL of `$2.00` in FO and `$4.00` in Risk represents a `100%` relative difference. However, investigation costs exceed the `$2.00` value. Under relative-only checks, this flags a break; under absolute-only checks (e.g. >$500), it is ignored.

By using both, or configuring them per instrument type (e.g. options allowed more percentage variance than bonds due to model volatility), Product Control teams can filter out insignificant noise and focus on material breaks.

### Q7: What are the common causes of breaks in a real banking environment?
**Answer:**
1.  **Market Data Timing:** System A (FO) may capture end-of-day curves at 4:00 PM local time, while System B (Risk) captures them at 6:00 PM. Price shifts in those 2 hours cause valuation differences.
2.  **Trade Booking Mismatches:** A trader might key in a trade with a coupon rate of `3.25%` in the front-end system, but it is uploaded into the ledger as `3.20%` due to a manual input error or reference data mismatch.
3.  **Model Differences:** The Front Office might use a complex, real-time pricing model (like a local volatility model) to value an option, while Product Control uses a standardized model (like Black-Scholes with simplified volatility grids) for official reporting.
4.  **Static Data Issues:** Discrepancies in counterparty identifiers, currency codes, or holiday calendars can cause systems to calculate cash flows differently.

---

## 5. System Design & Scaling Questions

### Q8: How would you scale this engine to handle 10 million trades per day?
**Answer:**
If we scale from a few dozen trades to 10 million trades daily, the current in-memory pandas approach and sequential row ingestion will bottleneck. I would propose the following architecture enhancements:
1.  **Parallel Ingestion (Elasitc IP):** Replace sequential CSV parsing with a distributed stream-processing framework like **Apache Spark** or a distributed task queue like **Celery**. Files can be split into chunks and parsed in parallel across worker nodes.
2.  **Database Partitioning:** Implement table partitioning in PostgreSQL on `valuation_date` and `source_system`. This ensures that indexes remain small and queries for a specific reconciliation run only scan the partition for that day.
3.  **Chunked / Distributed Merge:** For 10 million rows, in-memory pandas outer-merge on a single server might hit out-of-memory (OOM) errors. I would offload the outer join directly to the database using optimized **SQL joins** or use **Dask** / **PySpark** DataFrames to run the merge and variance calculations across a distributed cluster.
4.  **Bulk Writing:** Instead of ORM inserts, use PostgreSQL `COPY` command or SQLAlchemy's bulk `insert()` statement to stream data into the database at high velocity.
