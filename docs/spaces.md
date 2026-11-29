# Spaces

A space is a closed group (typically a school class) with its own leaderboard,
member list, teacher dashboard and trading rules. Virtual money only.

## Concept
- Every user is in exactly one space. The **Public** space (`is_public`, unique
  partial index) is the default: **no membership row = Public**. Guests, new
  sign-ups and users from before spaces need no backfill; leaving or being
  removed deletes the membership row.
- **Depots move with the user.** `join_space`, `leave_space`,
  `remove_space_member` and `archive_space` update `depots.depots.space_id`
  for every depot the user is a member of (`users.set_user_space`);
  `new_depot_for_user` uses the user's current space.
- Users see only their space: leaderboard, profiles, depot values.
- Joining works only through an invite link. Guests cannot join, the e-mail
  must be confirmed and match the space's allowed domains (exact lowercase
  match on the domain; empty list = any). Domain changes do not kick members.
- The global `teacher` role is retired (enum value kept). The migration created
  one space per former teacher, with the teacher as owner.

## Tables (schema `users`)
`spaces` (name 1-60, `allowed_email_domains`, `allowed_asset_types`,
`asset_list_mode` allowlist|blocklist, `archived_at`), `space_memberships`
(user PK), `space_admins` (space, user, `is_owner`; independent of
membership; exactly one owner per space, the creator until transferred), `space_invites` (unique `code`, `enabled`), `space_asset_list`
(space, asset), `space_creation_keys` (ledger of minted keys). Clients only
have SELECT; every write goes through a function.

## Helpers and RLS
SECURITY DEFINER, `search_path = ''`: `public_space_id()`, `space_of(uuid)`
(no client EXECUTE), `current_space_id()`, `can_manage_space(space)` (platform
admin, or a `space_admins` row; the Public space: platform admins only),
`asset_allowed_in_space`, `depots.can_manage_depot`, `depots.is_depot_visible`
(member, same space as the caller, or manager). Depot, transaction, holding and
savings policies use these; the `leaderboard` view and `current_values` show
only visible depots of the caller's space. Asset rules (allowed types plus the
allow- or blocklist) are enforced in `buy_asset` and savings plans.

## Lifecycle RPCs
`join_space(code)`, `leave_space()`, `remove_space_member(space, user)`,
`update_space_settings(space, name, domains, types, mode)`,
`set_space_asset_list(space, ids)`, `rotate_space_invite(space)`,
`set_space_invite_enabled(space, bool)`, `archive_space(space)` (members back
to Public with their depots, invite disabled), `my_space()`,
`space_members_overview(space)` (members, active depot value, return, rank,
XP, lessons), `tutorial_class_overview/lessons(space)`,
`api.space_invite_info(code)` (anon: name and domains for the join page).

## Trash: archive, restore, delete
- `archive_space(space)` (owner or platform admin only, not co-admins) puts a space in the trash (`archived_at`): members go
  back to Public with their depots, the invite is disabled, admin rows stay.
  Archived spaces cannot be edited or joined.
- `unarchive_space(space)` (any manager) restores it: only `archived_at` is
  cleared. Former members stay in Public and must join again; the invite stays
  disabled until a manager re-enables it (`set_space_invite_enabled`).
- `delete_space(space)` deletes permanently. Only for archived spaces, only
  the owner or a platform admin, never the Public space. Memberships, admins,
  invite and asset list cascade; `space_creation_keys.space_id` is set NULL
  (the key ledger stays). `depots.space_id` has no cascade: depots still
  pointing at the space are moved to Public first.

## Owner and co-admins
The owner is the `space_admins` row with `is_owner`. Owner-only RPCs (platform
admins may always call them; gate: `has_space_owner_rights(space)`):
`add_space_admin(space, user)` (target must be a current member),
`remove_space_admin(space, user)` (not the owner),
`transfer_space_owner(space, user)` (target must already be a space admin;
the old owner stays co-admin), and `delete_space`. Co-admins otherwise have
the same rights as the owner (`can_manage_space`). Admin management is
refused in archived spaces and the Public space. If the owner's account is
deleted, the space has no owner until a platform admin transfers it.

## Creation keys
Spaces are created only with a setup key minted by a platform admin in
`/admin/spaces`. Format: `v1.<b64url(JSON{kid,iat,exp,note})>.<b64url(HMAC-SHA256(SPACE_KEY_SECRET, "v1."+payload))>`.
The Next server action (`lib/space_keys.ts`, `server-only`) verifies the MAC
with `timingSafeEqual`; the setup link is `/spaces/new#key=<token>` (the
fragment moves to sessionStorage, so it survives the login detour). Keys are
**single-use**: `users.create_space` redeems the ledger row atomically
(`redeemed_at IS NULL AND revoked_at IS NULL AND not expired`). Admins can
revoke unredeemed keys. `create_space` is callable only by the minimal role
`service_role` (NOLOGIN, no BYPASSRLS; USAGE on schema `users` and EXECUTE on
that one function), through the frontend's service-key client. The creator id
comes from `getUser()` on the user's session, never from the form.

## No PUBLIC EXECUTE
Functions in `api`, `depots` and `users` have PUBLIC EXECUTE revoked
(`10-grants/function_execute_defaults.sql`). Each new function's grant file
starts with `REVOKE ... FROM PUBLIC` and grants only the callers, including
functions used in RLS policies and views. `verify_schema.sql` fails otherwise.

## Routes
- `/spaces/new`: setup wizard (account, name, domains, asset classes, list, review, invite link).
- `/join/<code>`: join through an invite; logged-out visitors detour through login/signup (`next`).
- `/space/<id>`: teacher dashboard (overview, `/learning`, `/settings`); space admins and platform admins.
- `/settings/space`: the user's own space and leaving it.
- `/admin/spaces`: platform admins list spaces and mint or revoke keys.

## Operator setup
Set `SPACE_KEY_SECRET` (at least 32 random bytes, e.g. `openssl rand -base64 48`)
in `.env`; `compose.yml` passes it to the frontend container. Without it the
wizard reports that spaces are not set up.
After deploying, apply migrations up to `2026-12-21_space_trash_coadmins.sql`.
Rotating the secret invalidates all unredeemed keys.

## Known limitations
- Return and rank refer to the member's most recently created depot.
- Members cannot be re-assigned between spaces by admins, only removed to Public.
- Platform admins without a `space_admins` row are not in the sidebar switcher; they open spaces from `/admin/spaces`.
- Domains are checked at join time only.
