# Key flows

Sequence diagrams for the flows that span more than one component. Each one names the code that implements it.

## Registration with email

Implemented in `server/src/modules/auth/auth.service.ts` (`sendVerificationEmail`, `verifyEmailAndRegister`) and `mobile/features/auth/`.

```mermaid
sequenceDiagram
    actor U as User
    participant App
    participant API
    participant DB as MySQL
    participant Mail as Gmail

    U->>App: Fills in the registration form
    App->>API: POST /auth/register/send-verification
    API->>DB: Replace any pending code for this email
    API->>Mail: Send 6-digit code (valid 15 min)
    App-->>U: Verification code screen
    U->>App: Enters the code
    App->>API: POST /auth/register/verify (code + form data)
    API->>DB: Increment attempts (max 5), compare code
    alt Code valid
        API->>DB: Create user + default wallet
        API->>DB: Delete the code
        API-->>App: accessToken + user
        App->>App: Start session
    else Invalid, expired or too many attempts
        API-->>App: 401
    end
```

The attempt counter is incremented in the same statement that checks the limit, so parallel requests cannot get extra guesses.

## Login with Google or Apple

Implemented in `AuthService.googleLogin` / `appleLogin` and `mobile/features/auth/hooks/useGoogleLogin.ts` / `useAppleLogin.tsx`.

```mermaid
sequenceDiagram
    participant App
    participant IdP as Google / Apple
    participant API
    participant DB as MySQL

    App->>IdP: Native sign-in
    IdP-->>App: ID token
    App->>API: POST /auth/google or /auth/apple (token)
    API->>IdP: Verify token signature and audience
    API->>API: Require a verified email and a sub
    API->>DB: Find user by google_id / apple_id (the token's sub)
    alt Linked user
        Note over API: Signed in, whatever the current email
    else Not linked: find user by email
        alt New user
            API->>DB: Create user + default wallet (one transaction)
        else Existing user without this provider
            API->>DB: Link google_id / apple_id
        else Linked to another identity, or only a look-alike email
            API-->>App: 401
        end
    end
    API-->>App: accessToken (JWT, 60 days) + user
    App->>App: Save token and user in AsyncStorage
```

The account is found by the provider's `sub` first, so a user who changes the address of their Google or Apple account still reaches the same Fleexo account. `google_id` and `apple_id` are unique, so one identity is linked to at most one account.

An account created with Google or Apple has no password. Trying to log in to it with a password returns a message pointing to the right provider.

## Authenticated request and logout

```mermaid
sequenceDiagram
    participant App
    participant API
    participant DB as MySQL

    App->>API: Request + Authorization: Bearer JWT
    API->>API: Verify signature and expiry
    API->>DB: token_version of the user, if still active
    alt Valid, and the token's tv matches
        API-->>App: 200
    else Invalid or revoked token, or inactive user
        API-->>App: 401
        App->>App: Cancel queries, clear cache and session
        App-->>App: Router shows (auth) screens
    end
```

## Group invite

The invite link points to the links site rather than straight to the app, so it works in any messaging app and shows a fallback page when the app is not installed.

Each share creates a new invite: a random token (32 bytes, base64url) that works **once** and **expires after 7 days**. The server stores only its SHA-256 hash in `group_invites`. The group id never appears in the link.

Implemented in `GroupInvitesService` (`server/src/modules/group-invites/`), `GroupsService.createInvite` / `acceptInvite` / `revokeInvites`, `mobile/features/groups/components/ShareInviteButton.tsx`, `links/public/assets/app.js` and `mobile/features/group-detail/screens/AcceptInviteScreen.tsx`.

```mermaid
sequenceDiagram
    actor A as Group member
    actor B as Invited user
    participant Web as Links site
    participant App as App (B)
    participant API

    A->>API: POST /groups/{groupId}/invites
    API->>API: Check A is owner or member, store hash(token), expiry 7 days
    API-->>A: { token, expiresAt }
    A->>B: Shares .../invite/invite-to-group?token={token}
    B->>Web: Opens the link
    Web->>Web: Validate the token format
    Web->>App: Redirect to fleexo://invite/{token}
    alt B is logged out
        App->>App: Save token in usePendingInviteStore
        App-->>B: Login screen
        B->>App: Logs in
        App->>App: Resume the pending invite
    end
    App->>API: POST /groups/invites/accept { token }
    API->>API: Find an unexpired invite by hash(token)
    alt B is already owner or member
        API-->>App: { id } (invite not used up)
    else
        API->>API: Delete it (conditional DELETE, so only one request wins)
        API->>API: Add B, notify owner and members (GROUP_MEMBER_JOINED)
        API-->>App: { id }
    end
    App-->>B: Group detail screen
```

- Unknown, expired, revoked and used tokens all get the same 404.
- A used invite is deleted: nothing is kept about who used which link. Deleting it and adding the member run in one transaction: if either fails, the invite comes back and the link still works. The `GROUP_MEMBER_JOINED` notifications are created only after the commit, best-effort: if they fail, the join still succeeds and a warning is logged.
- The owner can revoke (delete) every pending invite of the group: `DELETE /groups/{groupId}/invites` (the "Disable invite links" action).
- When a member leaves or the owner removes them, the invites they created are revoked, so they can't get back in with a link they shared.
- Revoking an invite deletes it, like using it. Expired invites of a group are deleted lazily when a new one is created.
- Each member can have at most 20 pending invites per group (`MAX_PENDING_INVITES_PER_CREATOR`): creating one more deletes their oldest pending ones, which stop working.
- Links from app versions before 1.4.7 (`?groupId=`) no longer work: the links page tells the user to ask for a new link and update the app.

## Password reset

Implemented in `AuthService.forgotPassword` / `resetPassword`, `links/public/invite/reset-password.html` and `mobile/app/reset-password.tsx`.

```mermaid
sequenceDiagram
    actor U as User
    participant App
    participant API
    participant Mail as Gmail
    participant Web as Links site

    U->>App: Forgot password, enters email
    App->>API: POST /auth/forgot-password
    API->>API: Invalidate previous tokens, create new one (valid 15 min)
    API->>Mail: Email with .../invite/reset-password?token=...
    U->>Web: Opens the link from the email
    Web->>App: Redirect to fleexo://reset-password?token=...
    U->>App: Enters the new password
    App->>API: POST /auth/reset-password (token + password)
    API->>API: Check token unused and not expired
    alt Unknown, used or expired token
        API-->>App: 400 INVALID_RESET_TOKEN
    else Valid
        API->>DB: Update password and token_version + 1 (revokes all access tokens)
        API->>API: Mark token used
        API->>Mail: Password changed confirmation
        API-->>App: true
    end
```

## Password change

Implemented in `AuthService.changePassword` on the server and `useChangePassword` in the app. Like a reset, it revokes every access token of the user, including the one of the device making the request, which gets a new token in the response.

```mermaid
sequenceDiagram
    participant App
    participant API
    participant DB as MySQL

    App->>API: PUT /auth/change-password (current + new password)
    API->>DB: Load the user, check the current password
    alt Wrong current password (or none: Google/Apple only)
        API-->>App: 400 WRONG_PASSWORD
    else Correct
        API->>DB: In one transaction: update password and token_version + 1, read the new version
        API->>API: Sign a token with tv = new version
        API-->>App: { accessToken }
        App->>App: useAuthStore.setToken (memory + AsyncStorage)
    end
```

## Premium subscription

The server's `subscriptions` table is the source of truth for Premium. RevenueCat on the device only speeds things up: right after a purchase it grants a short optimistic window, and when it disagrees with the server it triggers a reconcile.

Implemented in `server/src/modules/subscriptions/`, `mobile/features/subscription/components/PurchasesSync.tsx` and `mobile/services/api.ts`.

```mermaid
sequenceDiagram
    actor U as User
    participant App
    participant RC as RevenueCat
    participant Store as App Store / Google Play
    participant API
    participant DB as MySQL

    App->>RC: Purchases.logIn(user.id)
    U->>App: Buys Premium
    App->>RC: Purchase
    RC->>Store: Charge
    Store-->>RC: Receipt
    RC-->>App: Entitlement active
    RC->>API: Webhook INITIAL_PURCHASE (Bearer secret)
    API->>DB: Record event in webhook_events (skip if already seen)
    API->>DB: Upsert subscriptions row
    API->>DB: Notification PREMIUM_ACTIVATED

    App->>API: GET /subscriptions/me
    API-->>App: plan = PREMIUM

    opt Device says Premium, server says Standard
        App->>API: POST /subscriptions/reconcile
        API->>RC: GET /v1/subscribers/{userId}
        RC-->>API: Entitlements
        API->>DB: Upsert subscriptions row if active
        API-->>App: Current plan
    end
```

Later events follow the same webhook path: renewals and product changes extend access, `EXPIRATION` removes it. Reconcile never removes access.

The RevenueCat `app_user_id` is the Fleexo user id, which is how the webhook finds the user an event belongs to.

## Recurring transactions

There is no scheduler: due occurrences are generated when the user reads their expenses. Implemented in `RecurringTransactionsService.generateDueOccurrencesForUser`.

```mermaid
flowchart TD
    read["GET /expenses"] --> load[Load the user's active templates]
    load --> plan[Resolve the user's plan once]
    plan --> each{For each template}
    each --> auth{"Still Premium?<br/>Still a group member?"}
    auth -- No --> deactivate[Set is_active = false]
    deactivate --> notify["Notify RECURRING_DEACTIVATED_PREMIUM<br/>(when Premium expired)"]
    auth -- Yes --> due{"next_occurrence_date<br/>≤ today?"}
    due -- No --> each
    due -- Yes --> insert["Insert expense for that date<br/>(duplicate key = already generated, skip)"]
    insert --> advance[Advance to the next date]
    advance --> due
    due -- "No more due dates" --> save[Save next_occurrence_date]
    save --> each
    each -- done --> list[Return the expense list]
```

The number of occurrences generated in one pass is capped, so a template left unread for a long time cannot produce an unbounded batch.

## Budget lifecycle

Implemented in `BudgetsService` (`renewExpiredBudgets`, `checkThreshold`).

```mermaid
stateDiagram-v2
    [*] --> Active: Created
    Active --> Paused: PATCH /budgets/:id/pause
    Paused --> Active: PATCH /budgets/:id/resume
    Active --> Warned: Spending reaches the threshold (warning sent once)
    Warned --> Expired: end_date passes
    Active --> Expired: end_date passes
    Expired --> [*]: Next read renews it as a new row
```

Only `standard` budgets are renewed; `long` budgets end at their `end_date`. Renewal creates a new row instead of updating the old one, so past periods keep their history and the threshold warning can fire again in the new period.
