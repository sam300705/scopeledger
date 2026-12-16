# Independent organizations and sign-in

## Operating modes

Choose a single Worker mode for each deployment. Missing or invalid settings fail closed.

|Worker binding|Value|
|---|---|
|AUTH_MODE|oidc for independent accounts, sites only behind the trusted Sites dispatcher|
|APP_ORIGIN|Canonical HTTPS application origin without path or trailing slash|
|OIDC_ISSUER|Exact HTTPS issuer including any tenant path, matching discovery and ID tokens|
|OIDC_CLIENT_ID|Registered client ID for this application|
|OIDC_CLIENT_SECRET|Optional Worker secret for confidential clients using client_secret_basic. Omit for a registered public PKCE client|
|DB|Existing D1 binding|

Use an isolated staging database. Apply 0000 and 0001_organization_identity in order with the migration runner. Check applied history before rollout. The unmerged hardening branches have separate migration histories. Reconcile them before mixing branches. Preserve the original Sites project and its DB. Do not point an independent installation at a customer database for a trial.

Register the exact callback at APP_ORIGIN followed by /api/auth/callback. Allow authorization code, S256 PKCE, openid and email scopes. Require verified email in the signed ID token. Configure account registration, verification and recovery in the identity provider. Discovery, the token endpoint and signing keys must be available to the Worker via HTTPS. Store credentials only with the deployment's secret manager. Never put the secret in a Vite public variable. Exclude callback query strings and cookies from telemetry.

The portable dev server selects sites for the existing loopback identity fixture. Production builds contain no default mode. For a provider rehearsal use the built Worker on an authorized HTTPS staging origin configured with the bindings above. The application uses oauth4webapi 3.8.9 and Web Crypto. No provider or email service was provisioned.

## Account and organization behavior

1. Select Sign in or create an account. The provider handles login and recovery. A first successful verified login creates an internal ID keyed by issuer and subject.
2. Create an organization, choose its currency and switch organizations in the sidebar. Existing workspaces remain the tenant records. New independent organizations start separately from Sites data. The latest organization is selected on a fresh load.
3. Open Team access and invite a verified email address. Share the ordinary application address with the person separately. No link secret or outbound email is needed. Invitations expire after seven days, with up to 100 active per organization. The inbox shows the newest 100.
4. The recipient signs in and accepts or declines in their own inbox. Pending invitations grant no access. Acceptance binds the internal user ID to the organization. The owner can revoke pending invitations, change roles and remove members.
5. Sign out closes the local session. Account recovery and terminating the provider's own SSO session remain provider actions.

|Action|Owner|Editor|Reviewer|Viewer|
|---|---|---|---|---|
|Read organization records, activity and CSV|Yes|Yes|Yes|Yes|
|Create projects and requests, withdraw or record delivery|Yes|Yes|No|No|
|Record an existing client approval or decline|Yes|No|Yes|No|
|Invite, revoke, edit roles or remove members|Yes|No|No|No|

Membership applies to every project in the organization. Roles do not create external client access. Only owners can administer membership. Sites keeps legacy email-based membership and its direct grant API for compatibility. OIDC requires invitation acceptance before role edits. A verified email change keeps the same issuer/subject identity, invalidates prior sessions and leaves the original membership email as its administrative label. Reconcile changed addresses with owners before reissuing invitations.

## Release checks still required

- Confirm registration, recovery, cancellation, callback and local logout with the selected provider. Confirm the provider's retention, cost and data processing terms.
- Use distinct staging accounts for each role and two organizations. Check invite expiry, revocation, tenant isolation, all role transitions and reauthentication. Verify the browser receives Secure cookies and the correct public origin through the actual proxy.
- Verify backups and restore with the migration history. Existing Sites tenants retain their original memberships. No automatic cross-provider account linking or transfer occurs. An independent transfer needs separately verified owner mappings and an audited migration.
- Add deployment-level request limits, monitor sign-in failures without recording credentials, and schedule expired invitation/session cleanup before public rollout. Current cleanup is opportunistic.
- Roll back by returning to the prior private Sites deployment with independent traffic paused. Keep additive tables and columns intact. Never expose the prior email-based handler to independent traffic or mix the two deployments on the same database during rollback.

In Team, the independent owner can confirm a transfer to an accepted member. PATCH /api/members?workspace=… takes the membership id and current verified email. The batch replaces the owner and converts the previous owner to editor, preserving a single owner and writing a transfer event. The receiving account must have capacity under the 20-organization limit. Sites members lack a bound principal and cannot receive transfers.

Independent users can open Account sessions in the sidebar. GET /api/auth/sessions returns the current expiry and count of other active sessions. DELETE revokes other sessions for the same user and audience. The provider may still allow a new login. Sites users manage sessions at their host.

## Account and organization preferences

Apply 0005_settings.sql before deployment. Independent users can change their display name and submit or cancel a deletion request in Account settings. GET and PATCH /api/auth/account are scoped to the signed-in principal. Pending requests stay in deletion_requests for operator review. Check active ownership, retention duties and provider policies before fulfillment. No data is automatically erased or sent to a provider.

Owners manage the organization in Team access. PATCH /api/settings uses the organization ID and current settings revision. Currency becomes immutable after the first project. Archiving hides the organization from all active workspaces and cancels pending invites. Only the owner can list archives through GET /api/settings and restore access from the sidebar. Restoration preserves members, projects and events. Logo support uses a colored monogram.
