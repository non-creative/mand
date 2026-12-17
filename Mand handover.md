# Mand — handover

**What it is:** a shopping-list PWA (“mand” = basket). Mise sends a recipe's shopping list to it; in the supermarket the list is grouped in the store's walking order, and ticking an item removes it from the database (with Undo). Works away from home and offline.

Version **1.5.1** · 17 Dec 2026 · Live (once published): **https://nikhilkunnath.online/mand/** · Source: this folder (git repo, GitHub `non-creative/mand`, GitHub Pages from `main` /root)

## What's new in 1.5.1 — fixes
- **+ button:** tapping + with an empty field now puts the cursor in the field instead of doing nothing. Tapping + while typing keeps the keyboard open (no blur, so iOS doesn't shift the page under your finger and lose the tap). The add bar and usual chips sit right above the iOS keyboard (`--kb`, from `visualViewport`), so they're never behind it and taps land where they look.
- **Not found survives a refresh:** the list fetch didn't load `missing`, so not-found items jumped back onto the list on the next refresh or sync. It now loads it, and falls back with a “run the setup SQL” note if the column doesn't exist yet. Tested against a PostgREST stand-in that honours `select=`.
- **Links** in recipes open only http/https (`safeUrl`). Service-worker cache is `mand-v8`.

## What's new in 1.5 — fresh look (2.0 design, shared with Mise)
- Same base as Mise 1.7 (cool neutral page, white surfaces, no outlines, no gradients, rounded titles, sentence case, pill controls, translucent bars). **Mand's colour is Delft blue** (`--brand #2453D6`; `#6B95FF` in dark mode).
- Each aisle is now a heading (blue number, name, count, store zone) above its items grouped on one rounded white surface with inset separators. Ticks, Shop progress, Not found and Bought today follow the same style. The add bar is a pill field with a round + button.
- **Updates reach the iPhone right away:** the service worker fetches app files with `cache: 'no-cache'` (GitHub Pages sends `max-age=600`, which kept old files for 10 minutes) and installs with `cache: 'reload'`. The page registers it with `updateViaCache: 'none'`, checks for a new version whenever the app comes to the front, and reloads once when the new version takes over (`watchUpdates`).
- The CSS is a “2.0 design” block at the end of `style.css`. Service-worker cache is `mand-v6`.

## What's new in 1.4 — Not found
- Swipe an item left → **Not found** (next to Edit). It leaves the list and goes to a **Not found** section at the bottom (count, Put back, Clear). It's synced between phones through the new column `mand_items.missing`, so **run the setup SQL again** (Settings → Database setup; it only adds the column). Without the column Mand says so instead of failing silently.
- Tapping **Done** in Shop mode with items left asks “N things left”. **Not found** moves them all there so the trip ends with a clear list; **Keep on the list** leaves them.
- Clear removes the not-found items (5 s Undo, not counted as bought). Sending the same item again from Mise puts it back on the list (`missing = false`, in both Mise senders). Service-worker cache is `mand-v5`.

## What's new in 1.3
- **Repeats merged:** the same item from several recipes shows as one line (“onion · from 2 recipes”). Names are matched loosely (case, plurals). Amounts add up when the unit matches; otherwise they're shown side by side (“1 head + 3 cloves”). `mergeItems()`. Ticking the line removes every row behind it.
- **Count per aisle** in each heading.
- **Swipe an item left → Edit** (also right-click/long-press on desktop). It edits the name, amount, unit and aisle. It's saved with `PATCH mand_items?id=eq.…` (queued offline as op `upd`; the existing RLS update grant covers it, so no SQL change is needed). Editing a merged line saves it as one row and deletes the others.
- **Mini timer** at the top of every screen while a cook-mode timer runs, the same as Mise 1.5. The cook screen matches Mise: a fixed ingredient strip, a one-tap timer in the top bar, Before you start, and iPad landscape columns.
- The offline queue now flushes one op at a time (no double sends). Service-worker cache is `mand-v4`.

## What's new in 1.2 — stores
- Each aisle heading shows **where it usually is** in that chain (entrance, bakery at the door, chilled back wall, chest freezers, by the tills…) — `ZONES` in `app.js`. These are general layouts, not store maps.
- **Mand learns your branch:** in Shop mode the order you tick aisles is remembered; when you tap Done, the visited aisles are re-ordered to match your walk (unvisited aisles keep their place) and saved per store (`mand.order.<store>`, `mand.learned.<store>`). The list then says “In your Jumbo's order” and hides the generic hints. Reset in Edit aisle order.
- Lidl, Aldi and Dirk show a note on World foods: often not stocked — AH, Jumbo or a toko will.
- The store picker previews each store's first aisles and marks “your layout”. Service-worker cache `mand-v3`.

## What's new in 1.1 (run the setup SQL once more — it keeps everything)
- **Recipes tab:** recipes sent from Mise (`mand_recipes`, same list-key protection) open offline, with the same cook mode as Mise: Get ready checklist, one step per screen, ingredient ticks, in-step timer with alarm, read aloud, text size, swipe, screen kept awake, resume. Remove a recipe with the bin icon (stays in Mise).
- **Bought today:** ticked items of the day under the list; tap → Put back.
- **Usuals:** things added or bought twice or more appear as one-tap chips above the add bar (learned on the phone; also remember their aisle and Dutch name).
- **Live between phones:** Supabase Realtime *broadcast* — after a change a content-free “changed” ping goes to a channel named after a SHA-256 of the list key; other phones refetch. Socket only while Mand is visible; polling drops to every 2 min while live (15 s otherwise).
- **Group by Aisle / Recipe** and **Shopping mode** (bigger rows, nothing else on screen, screen stays on, progress bar).
- Settings trimmed to: Dutch names, Connect Mise, Add a device (folded), Clear, Leave; “Update the database” only appears when the recipes table is missing.
- CSP now also allows `wss://*.supabase.co` (live sync). Service-worker cache `mand-v2`.

## First-time setup
1. **Supabase** (Qorvexa's project, which also holds Morsel's sync): SQL Editor → paste `supabase/setup.sql` → Run. It only creates `mand_items` and `mand_list_key()`; it never touches `gym_data` or `morsel_*`. Safe to run twice.
2. **Publish:**
   ```bash
   cd ~/Downloads/Projects/Mand
   git init -b main && git add -A && git commit -m "Mand 1.0"
   gh repo create non-creative/mand --public --source . --push
   gh api -X POST repos/non-creative/mand/pages -f "source[branch]=main" -f "source[path]=/"
   ```
   (Without `gh`: create the public repo `mand` on github.com under non-creative, `git remote add origin https://github.com/non-creative/mand.git && git push -u origin main`, then Settings → Pages → Deploy from branch `main` / root.)
3. **iPhone:** open the address in Safari → Share → **Add to Home Screen** → open Mand from the Home Screen → **Start a new list**: Project URL + anon public key (Supabase → Project Settings → API). Set it up inside the Home Screen app — iOS keeps Home Screen web apps' storage separate from Safari.
4. **Mise:** in Mand → Settings → **Copy code** → paste in Mise on the Mac: Settings → Shopping list app. (Universal Clipboard carries it from iPhone to Mac.)
5. **More devices:** Mand → Settings → Add a device (QR / link with `#join=`).

## Publish an update
```bash
cd ~/Downloads/Projects/Mand && git add -A && git commit -m "Describe the change" && git push
```
Bump `CACHE` in `sw.js` (`mand-v1` → `mand-v2`) when the app shell changes.

## Security
- Table `mand_items` has **forced row-level security**: a row is visible/changeable only when its `list_key` equals the `x-list-key` request header (≥ 32 chars). The list key is 256 random bits made on the device. The anon key is public by design and gives access to nothing on its own. Verified on Postgres 16: other lists invisible, cross-list inserts refused, no-key/short-key refused, `gym_data` untouched, setup idempotent.
- (Morsel/Qorvexa tables still allow anon full access — see Morsel's handover “Sign-in for sync”. Mand doesn't share that weakness.)
- The connect code / join link (`{u, a, k}` base64url) **is** the list's password: anyone with it can read and change the list. “Leave this list” only forgets it on that device.
- Strict CSP (`connect-src https://*.supabase.co`, no inline scripts), all text escaped, Supabase URL must match `https://<ref>.supabase.co`, column length/number checks in the table.
- Shared origin `nikhilkunnath.online`: storage keys are `mand.*`, service-worker caches `mand-*`, and only those are ever deleted.

## App
- `index.html`, `app.js`, `style.css`, `sw.js` (offline shell), `manifest.webmanifest`, `icons/`, `vendor/qrcode.js` (qrcode-generator 1.4.4, MIT), `supabase/setup.sql`.
- List grouped by aisle in the chosen store's order: **Any store, Albert Heijn, Jumbo, Lidl, Aldi, Dirk, Plus, Toko**. These are *typical* walking orders (every branch differs); each store's order can be edited (↑/↓) and is remembered per device (`mand.order.<store>`).
- Dutch names on by default (Dutch product + aisle names, English underneath).
- Tick → crossed out → disappears; deleted from Supabase after 5 s unless Undo. Leaving the page commits pending ticks.
- Add items by hand: “2 red onions”, “500 g rice”, “melk” → aisle guessed from English/Dutch keywords.
- Offline: list cached in `mand.cache`; adds/deletes queued in `mand.queue` and replayed when back online. Refreshes every 15 s while open and when reopened.
- Settings: Dutch names, Add a device (QR + link), Connect Mise (copy code), Clear the list, Database setup (SQL), Leave this list.

## Data shape (`mand_items`)
`id uuid, list_key text, name, name_nl, qty numeric, unit, aisle (one of Mise's 15 aisles), recipe (titles joined with " · "), estimated bool, added_at`.

## Ideas
- Per-branch layouts (“AH Jodenbreestraat”).
