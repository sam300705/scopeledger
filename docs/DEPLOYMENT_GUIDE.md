# Local development and release

Use the saved cloud install script for frozen dependencies and local Wrangler D1 migrations. Start pnpm run dev --host 127.0.0.1 from the checkout. Wait for localhost port 5173. Check the root, anonymous workspace denial and portable mock sign-in via /signin-with-chatgpt. Mock login requires loopback. Run the three README checks before review.

Production requires separate authorization. Preserve Sites project identity and DB binding. Use trusted dispatcher only. Verify staging migration inventory, backup restore, tenant checks, role journeys and rollback compatibility before any release. Follow DATA_MODEL recovery order. Never expose the Worker directly.
