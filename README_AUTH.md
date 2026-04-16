Auth redesign — unified authentication & user management
=====================================================

Goal
----
Create a production-ready, user-centric authentication and user management system similar to mainstream wallets (Coinbase):

- Single source of truth for authentication (Supabase session + optional wallet linking)
- Clear separation between auth primitives and application logic (`AuthService` adapter)
- Unified user profile lifecycle (create, update, link wallet, roles)
- Role-based access control with RLS-ready guidance for Supabase
- Smooth UX: signing up should grant access to community and mining features; wallet linking enables on-chain actions

Design principles
-----------------
- Auth primitives should be tiny and testable: `getCurrentAuthUser`, `onAuthStateChanged`, `getProfile`, `upsertProfile`, `linkWallet`, `setRole`.
- UI code calls `useAuth()` (AuthContext) which orchestrates flows using `AuthService`.
- Keep adapters for Supabase thirdweb isolated so other providers can be added.

Data model
----------
- `users` table (existing): add/ensure fields `uid` (auth id), `address` (wallet or nullable), `display_name`, `photo_url`, `role`, `status`, `last_seen`, `created_at`.

Auth flows
----------
1. Sign up / Sign in (email or OAuth) → Supabase session created → `AuthService.getCurrentAuthUser()` returns uid.
2. On first sign-in, `AuthService.getProfile(uid)` is called. If missing, `upsertProfile` creates profile with empty `address` and generated display_name.
3. Community & Mining gating: `AuthContext` exposes `canAccessCommunity` and `canAccessMining` when the user is signed-in. Wallet is not required for access; wallet required only for on-chain actions and starting mining sessions.
4. Wallet link: `linkWallet(uid, address)` stores `address` on profile and returns updated profile. Wallet-linking UI in Account Settings triggers this.

Roles & RLS guidance
--------------------
- Roles: `admin`, `moderator`, `user` (null/empty means `user`).
- Supabase RLS proposals (to be added):
  - Allow `users` to insert their own profile row where `auth.uid() = uid`.
  - Only `admin` can update other users' `role` fields.
  - Community membership operations enforce `members` array and roles using RLS and stored procedures when needed.

Migration plan
--------------
1. Add `AuthService` adapter and refactor `AuthContext` to use it (low-risk — behaviour preserved).
2. Update components to rely on `canAccess*` flags (already partially done).
3. Add wallet-link UI in Account Settings.
4. Add RLS policies and test with staging Supabase instance.

Next steps (implementation)
---------------------------
- Implement `AuthService` (done: scaffold) and write unit tests.
- Refactor `AuthContext` to call `AuthService` methods and simplify.
- Build Account -> Link Wallet flow and Wallet Unlink with safety checks.
- Harden mining service to require wallet for start/claim but allow viewing when signed-in.
- Add telemetry/logging for auth events and failed checks.

Notes
-----
This repo already uses Supabase and Thirdweb. `src/services/authService.ts` is the new central abstraction. The next immediate change is to refactor `src/context/AuthContext.tsx` to use this service; after that, UI flows and RLS will be added.
