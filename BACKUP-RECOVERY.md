# DENTÉ — backup and recovery (test only)

No real patient data is permitted in this environment. Never commit database dumps, storage objects, credentials or encryption keys to GitHub.

## Backup procedure
1. Check Supabase Dashboard > Database > Backups and confirm the actual plan and available restore points. Free projects require independent logical exports. Do not upgrade without owner approval.
2. Authorized administrator exports roles, schema and data using the official Supabase CLI backup instructions. Store encrypted copies in an approved separate location, with restricted access and separate key custody.
3. Independently back up private Storage objects and a manifest of paths, sizes and checksums; database backups contain metadata only. Keep the two backup sets consistent by pausing writes during export or using a documented consistency procedure.
4. Verify checksums and record backup date, retention and responsible administrator. Never place backup data in the public repository.

## Restore drill
Restore into an isolated test project, never overwrite the active project for a drill. Verify schema, RLS, grants, authentication, schedule, patient snapshots, draft revisions, controls and image downloads. Compare counts and checksums. Test doctor and assistant access separately. Record recovery time and data loss window. Do not mark recovery ready until a successful drill is documented.

## Status
Backup availability and restore drill not yet verified. No automatic backup job is configured by this document. Production release requires approved hosting, confidentiality and legal review.

Reference: https://supabase.com/docs/guides/platform/backups

## Recovery acceptance checklist
- Record the actual backup timestamp, project identifier, export method, encryption verification and separate storage location in a restricted administrator log, not this repository.
- Include schedule, patient identities, visit snapshots (odontogram, health forms, tooth drafts and protocol checks), draft revisions, control records, preferences, team membership and private image objects. Verify authentication recovery separately; never export plaintext passwords.
- Use synthetic test patients only. Create a known fixture with a saved tooth formula, a draft with unsaved changes relative to the final visit, personal standards, a control appointment and two private image objects.
- Restore into a separate isolated project. Compare the fixture field by field, verify image checksums, and test that another doctor and an assistant cannot access the clinical records.
- Verify the restored draft and final visit independently; confirm that restoring a draft does not overwrite the final visit.
- Record pass/fail, actual recovery duration and missing data. Until every check passes, recovery remains UNVERIFIED.

## Proposed cadence (owner approval required)
Daily encrypted backup and weekly integrity check; periodic isolated restore drill. These are proposed targets, not configured jobs or guarantees. Confirm storage capacity, retention and hosting requirements before activation.

## Record recovery gate
The browser archive comparison is read-only and matches primary identifiers, not patient names. Do not treat missing identifiers as proof of unique patients. Before enabling record writes, inspect actual foreign keys, unique constraints, defaults and RLS in an isolated project. Validate ownership and all references, flag possible duplicate identities for manual review, preserve existing records, and use a single transaction with rollback on any conflict. Never replay archive rows blindly or bypass RLS. Test repeated recovery, conflicting IDs, missing parents, concurrent edits and interrupted requests. The existing media recovery is non-overwriting but may partially succeed; it is not an atomic database restore. Browser archives omit authentication and server configuration. Automatic backup and full recovery remain unverified.
