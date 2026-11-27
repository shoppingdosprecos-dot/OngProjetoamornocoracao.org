# Security Specification — ONG Projeto Amor no Coração

## 1. Data Invariants
1. **Identity Integrity**: Every `AidRequest` must have `ownerId == request.auth.uid`, a verified email (`request.auth.token.email_verified == true`), and `requesterEmail == request.auth.token.email`.
2. **Initial State Lock**: Every newly created `AidRequest` must start with `status == 'recebido'` and `adminNote == ''`. Requesters cannot self-approve (`aprovado`, `entregue`) or assign coordinator notes.
3. **Category-Specific Validation**:
   - `mobilidade_hospitalar` (`cadeira_rodas`, `cadeira_higienica`, `muletas`, `andadores`, `cama_hospitalar`) MUST provide `fullName`, `fullAddress`, `phone`, `patientWeightKg` (10–350), and `rgFrontPhotoDataUrl` (`data:image/...`, <= 480,000 chars).
   - `protese_perna` MUST provide `fullName`, `phone`, and `amputationTime`.
   - `fraldas_geriatricas` MUST provide `fullName`, `fullAddress`, `phone`, and `diaperSize` (`P|M|G|GG|XG`).
   - `medicacoes` MUST provide `fullName`, `fullAddress`, and `prescriptionPhotoDataUrl` (`data:image/...`, <= 480,000 chars).
4. **PII Isolation**: Requests contain sensitive medical/identity data (RG photo, medical prescription, address, phone). Read (`get` / `list`) is strictly restricted to `ownerId == request.auth.uid` or verified NGO coordinator (`isBootstrappedAdmin()` / `isAdmin()`).
5. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` must equal `request.time`. `id`, `protocolCode`, `ownerId`, `requesterEmail`, `category`, `categoryGroup`, and `createdAt` are immutable after creation.
6. **Terminal State Locking**: Once `status` reaches `aprovado` or `entregue`, the requester can no longer alter the record; only verified coordinators (`isAdmin()`) can transition statuses or add `adminNote`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Creating `/requests/req_001` with `auth == null`.
2. **Unverified Email Create**: Creating `/requests/req_001` when `email_verified == false`.
3. **Owner Spoofing**: Creating `/requests/req_001` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`.
4. **Self-Approval Escalation**: Creating `/requests/req_001` with `status: "aprovado"` instead of `"recebido"`.
5. **Shadow Ghost Field**: Creating `/requests/req_001` with an extra undeclared field `isPriorityAdmin: true`.
6. **Missing RG Photo on Wheelchair**: Creating a `cadeira_rodas` request without `rgFrontPhotoDataUrl` or with an invalid non-image string.
7. **Missing Prescription on Medications**: Creating a `medicacoes` request without `prescriptionPhotoDataUrl`.
8. **Invalid Weight Poisoning**: Creating a `cama_hospitalar` request with `patientWeightKg: -5` or `9999` or `"heavy"`.
9. **Path ID Poisoning**: Creating `/requests/invalid$id!withSpaces` failing `^[a-zA-Z0-9_-]+$`.
10. **Cross-User PII Read / Blanket List**: Listing `/requests` without filtering by `ownerId == request.auth.uid` as a non-admin user, or reading another user's document via `get`.
11. **Client Timestamp Forgery**: Creating a request with `createdAt` set to a backdated client timestamp instead of `request.time`.
12. **Terminal State Tampering**: A requester attempting to edit `fullAddress` or `status` after coordinator set `status: "entregue"`.
