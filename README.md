# RecallDesk

RecallDesk is a customer support workspace with Supabase email/password authentication, owner-scoped customer and conversation records, and Hindsight Cloud as its persistent long-term memory service.

## Local configuration

Copy `.env.example` to `.env.local` in the project root and configure the Supabase URL and anon/publishable key plus the Hindsight API key and bank ID. Keep the Hindsight key server-side; never put a service-role key or Hindsight key in a `NEXT_PUBLIC_` variable. Configure email confirmation and redirect URLs in Supabase for `http://localhost:3000`.

## Database setup

The additive schema is in `supabase/migrations/20261217000100_recalldesk_core.sql`. It creates `rd_customers`, `rd_conversations`, and `rd_messages`, with owner foreign keys, composite relationship constraints, indexes, timestamps, and Row Level Security policies. The migration has not been applied automatically. Review the SQL, confirm the `rd_*` names do not conflict with existing objects, then apply it in the Supabase SQL Editor or through your normal migration workflow. It does not drop or alter existing app tables.

Until the migration is applied, the authenticated dashboard reports that persistent workspace data is unavailable. Afterward, Supabase stores customer profiles, conversation status, and operational message history. RLS limits reads and writes to the signed-in user and checks message ownership through the parent conversation.

## Memory behavior

`/api/chat` validates the Supabase session on the server. It verifies the owned conversation, retrieves customer-tagged memories from Hindsight, asks Hindsight to reflect using the retrieved context, retains the exchange with customer and conversation metadata, and saves the resulting conversation messages to Supabase. Separate conversations for the same customer use the same Hindsight customer tag. Supabase chat history is operational transcript storage, not a substitute for Hindsight memory.

The Memory Center displays records returned by Hindsight and supports text search through the installed Hindsight SDK. Empty, loading, and error states are distinct; it does not invent memory records. No unsupported memory deletion control is exposed.

## Public judge demo

`/demo` is a separate, read-only fictional workspace. Its customer/conversation/analytics fixtures do not query Supabase and cannot access authenticated customer records. The Maya Rao follow-up and Memory view call the server-only `/api/demo` route, which uses only `HINDSIGHT_DEMO_BANK_ID`; it refuses to run if that setting is missing or matches `HINDSIGHT_BANK_ID`. The Hindsight API key remains server-side. The demo makes no visitor-controlled memory writes.

Set `HINDSIGHT_DEMO_BANK_ID=recalldesk-judges-demo` in the server environment. The seed script uses the official List Banks API and creates that dedicated bank only if it is absent and not the private bank, then retains Maya Rao's fictional first conversation. It verifies recall with a different follow-up query and generates both comparison responses through Hindsight. The script loads environment variables for its process without printing them. Never point this setting at a personal bank.

## Run and verify

```sh
npm install
npm run dev
```

Use `npm run lint`, `npx tsc --noEmit`, and `npm run build` to verify changes. Live database and Hindsight flows require their respective project configuration and the database migration to be applied.
