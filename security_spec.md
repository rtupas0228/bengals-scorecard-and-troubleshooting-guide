# Security Specification — Bengals Shared Metrics Firestore Rules

## 1. Data Invariants
1. **Default Deny**: Any path not explicitly matched (`/admins`, `/shared_datasets`, `/shared_datasets/{datasetId}/chunks`) is strictly denied for both read and write.
2. **Public Shared Read, Verified Leader Write**: Anyone opening the shared URL can read (`get` / `list`) documents where `visibility == 'shared'`, with zero PII stored in shared datasets. All writes (`create`, `update`, `delete`) require `request.auth != null && request.auth.token.email_verified == true`.
3. **Master Gate for Chunks**: A `/shared_datasets/{datasetId}/chunks/{chunkId}` document cannot be created unless its parent `/shared_datasets/{datasetId}` exists (or is created atomically in the same batch via `existsAfter`) and belongs to the authenticated uploader (`uploadedByUid == request.auth.uid`) or an admin.
4. **Strict Schema & Volumetric Guards**: Every string has explicit `.size()` bounds, every ID matches `^[a-zA-Z0-9_\\-]+$`, `headers` is bounded to `<= 100` items with type check on element 0, `chunkCount` is bounded `1..20`, and `content` per chunk is bounded `1..500000`.
5. **Immutable Ownership & Timestamps**: `id`, `uploadedByUid`, and `createdAt` are immutable after creation; `createdAt` on create and `updatedAt` on update must equal `request.time`.
6. **Admin Bootstrap & Isolation**: Only verified admins (`newfoldigital@gmail.com` with `email_verified == true`, or listed in `/admins/{uid}`) can manage `/admins` or moderate/delete another leader's dataset.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Write**: Creating `/shared_datasets/csv_1` with `request.auth == null`.
2. **Unverified Email Write**: Creating `/shared_datasets/csv_1` with `email_verified: false` (including spoofed `newfoldigital@gmail.com`).
3. **Identity Spoofing**: Creating `/shared_datasets/csv_1` where `uploadedByUid != request.auth.uid`.
4. **Shadow Ghost Field**: Creating `/shared_datasets/csv_1` with extra key `isAdmin: true`.
5. **ID Poisoning**: Creating `/shared_datasets/../../evil` or 200-char ID failing `isValidId()`.
6. **Oversized Payload / Denial of Wallet**: Creating a chunk with `content.size() > 500000` or `fileName.size() > 200`.
7. **Invalid Category Enum**: Creating `/shared_datasets/csv_1` with `category: "malicious_type"`.
8. **Client-Forged Timestamp**: Creating `/shared_datasets/csv_1` with `createdAt` not equal to `request.time`.
9. **Unauthorized Update / Ownership Hijack**: Updating `uploadedByUid` or `createdAt` on an existing dataset.
10. **Non-Owner Delete**: Deleting another leader's `/shared_datasets/{datasetId}` as a non-admin user.
11. **Orphaned Chunk Create**: Creating `/shared_datasets/nonexistent_id/chunks/chunk_0` when the parent does not exist.
12. **Privilege Escalation**: Non-admin attempting to write `/admins/{uid}` to grant themselves admin privileges.
