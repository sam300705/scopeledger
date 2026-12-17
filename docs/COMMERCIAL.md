# Commercial estimates

Open a pending change as an owner or editor. Choose a scenario and add up to 24 deliverables. Enter effort in minutes, the client rate per hour or fixed price, internal hourly cost and expenses. Save a version to preserve the calculation. Selecting an earlier version loads its values for editing. Saving creates a new version. Reload before retrying a conflict.

The server rounds each hourly line and labor amount to the nearest minor unit, with halves rounded up. It subtracts the percentage discount from gross price, then subtracts absorbed work. Goodwill absorbs the entire discounted amount. Other scenario labels describe the offer and require explicit adjustments. Tax applies to the remaining net price. Profit excludes tax and subtracts labor and expenses. Margin is undefined at zero net price.

For example, 45 minutes at 10.00 per hour plus a 40.00 fixed item gives 47.50 before tax and 52.25 including 10% tax. The revised budget adds 47.50. Schedule impact describes this change alone.

Saved versions are internal drafts. They may predate scope confirmation. Saving does not issue a proposal, update the change decision or record a payment. Keep cost and margin data private.

## Owner invoice ledger

Open an approved or delivered change and choose **Invoice ledger**. Record an external invoice reference and due date. The full approved request fee is fixed by the server. A saved estimate remains an independent draft. The ledger supports one active invoice per change. Recording an invoice does not send it or move money.

Enter received payments and refunds separately. Credits reduce the amount billed. Outstanding equals invoice value less credits and net receipts. The app flags positive outstanding amounts after the due date in the organization's time zone. A refund alone reopens the corresponding balance. Apply a credit if the client no longer owes it.

To correct a receipt, reverse its original entry and post the correct amount. Reverse dependent entries first if a correction would push the balance outside the invoice amount. Cancellation requires zero net receipts. Reissue creates a new invoice entry and keeps previous transactions visible. Numbers are local to each change. Use the reference field for your accounting system's identifier. Keep bank and card details out of this field.

## Commercial report

Owners can open **Commercial report** from Overview. Choose all projects or one project. The ledger date includes postings through that local calendar day in the organization's current time zone. Archived work is included. Only the workspace currency is supported. A conflicting posting stops the report.

Invoiced equals credits plus net receipts plus outstanding. Overdue is the unpaid portion past its due date. Canceled invoices leave the active totals. The report uses the recording date, which may differ from a bank settlement date.

Project budget, pending amounts, approvals, delivered amounts and individual schedule impacts always describe the current workspace. Delivered value is included in approved value. Uninvoiced value appears only for today's ledger. Pending and approved delays may overlap, so the report shows them separately and leaves project dates unchanged.

## Proposal drafts

Owners and editors open **Proposal drafts** on a change. Select a saved estimate linked to the latest human review. Enter only client-facing terms and contract references. Review the original request, deliverable descriptions, pricing and terms for confidential material before sharing. The preview and PDF always represent the saved version. Select an older draft to reuse its terms, then choose an estimate and save a new version.

Drafts may include unresolved classifications. They are clearly marked as drafts on each page and do not authorize work. The PDF includes the workspace monogram and accent color. The standard Helvetica font supports WinAnsi characters. Other scripts may prevent export. Uploaded logos, recipient access and decision summaries remain pending.

## Compare, issue and revoke

Select a saved version and use Compare with to see the earlier selection alongside the current terms. The before column follows the comparison selector. A draft can be revised independently of an issued version.

Independent-account owners can issue the newest draft when it uses the latest estimate and all reviewed classifications are resolved. Confirm the contact has approval rights for the project client. Obtain their proposal account ID from their own account profile through a trusted channel and verify their email independently. Check the saved text, price and references before issuing. Issuance binds the contact and issue to that account. Email is disabled by default. See [Notifications](NOTIFICATIONS.md).

A later issue supersedes earlier issues. A new draft alone leaves the active issue unchanged. Expiry is inclusive in the time zone frozen at issuance. Revoke the latest issue before making a manual decision, including after expiry. Revocation never reactivates an earlier version. Reopen the panel to refresh status before downloading. Downloaded copies cannot reflect later revocations.

## Recipient portal

After issuance, copy the recipient portal link from the proposal panel. Share it with the selected client through your agreed channel. The link identifies the proposal. Access requires the bound independent account. Login returns to the requested version.

The portal lists only non-revoked versions of this change issued to that same account and active contact. Select another version to compare terms. Only the latest unexpired issue on a pending request accepts responses. Comments, clarification and revision requests leave the proposal open. Approval and decline require confirmation and close the request to further client responses. An approval uses the issued total including tax, effort and delay for the change. It records no cash receipt.

Download the proposal and responses for a dated decision record. This PDF is a record of in-app actions without electronic signature certification. The agency can review responses on the corresponding proposal version. Reopen the panel for the latest status. Email notifications require an explicitly configured provider and workspace opt-in.
