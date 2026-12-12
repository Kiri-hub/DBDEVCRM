# MICS Chess Management

Next.js starter application connected to the existing SQL Server database `MicsChess`.

## Database safety
This project expects the existing five tables: `Coach`, `Student`, `Subscription`, `StudentSubscription`, `Payment`.
It does not create, drop, truncate, or migrate database tables. Do not run `schema:fresh`, `schema:drop`, or `schema:update --run` against the live database.

## Setup
1. Copy `.env.example` to `.env.local` and enter your SQL Server credentials.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open http://localhost:3000.

## Pages
`/`, `/students`, `/coaches`, `/subscriptions`, `/student-subscriptions`, `/payments`.

## Notes
This is an integration starter, not yet a finished production admin system. The dashboard reads live counts. The entity list pages are read-only. Write workflows for assignments and payments are intentionally not enabled until the exact business rules and schema defaults are confirmed. Payment overdue calculations are not guessed.
