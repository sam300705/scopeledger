# Evidence history

Open Activity log. Enter a search term, exact actor, project, category or inclusive UTC date range and apply the filters. Search uses literal text across actions, actors, details and references. Event rows display the organization time zone. Category matches use known action prefixes. Use all categories for legacy events. Project matching uses references to the project, requests, sources and baselines. Removed sources are traceable from migration 0016 onward. Events tied only to deleted draft IDs or older removed documents may appear only in organization history.

Filtered CSV and JSON downloads include all pages up to the initial event boundary. Audit summary groups matching actions by count and first and last timestamp. Export requests themselves create events. Client view events mean authenticated retrieval of an issued version, which also happens when downloading a PDF. They cannot establish that someone read a document.

Owners can select a project to download a private JSON bundle. It includes project information, source hashes, published baseline decisions, analyses, reviews, estimates, proposals, responses, ledger and project events. Nested snapshots retain their stored JSON strings. It excludes original file bytes and storage keys. The bundle contains confidential pricing, private notes and personal data. Keep it internal. It is assembled in memory for pilot-sized projects. This is append-oriented application history without independently verified tamper protection.

## Document preservation

With one project selected, owners can apply or release a document hold with a case reference. The current reason is visible to owners. Activity records the actor, revision and action. Database triggers prevent deletion of original records and baseline drafts or replacement of saved review decisions during a hold. Publishing a reviewed draft remains possible. Existing links and published baselines retain their ordinary protections after release.

The removal register stores the source ID, project, digest and time, separate from the original file. A removal record verifies database removal only. It cannot establish that object storage cleanup or backup expiration completed. Holds do not recover already removed documents or cancel previously scheduled cleanup. No general-purpose account or organization purge is performed.
