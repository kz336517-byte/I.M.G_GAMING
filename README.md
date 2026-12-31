# I.M.G Gaming

A game portal in plain HTML, CSS and JavaScript. No build step.

```
public/                  the website (Netlify publishes this folder)
  js/config.js           your Supabase keys and donate link
  js/data.js             games, backgrounds, prices shown, coin packs
  games/<name>/          put each game here (index.html + its files)
  assets/                pictures
supabase/schema.sql      database, security rules, coin functions
supabase/functions/      SociaBuzz webhook
```

Without Supabase keys the site runs in guest mode, so you can deploy it first and connect later.
The site is in Russian, English and Arabic; all text is in `public/js/i18n.js` and `public/js/data.js`.

## Already set up (30 December 2026)
The Supabase project **img-gaming** (Frankfurt, ref `oxustexmmhsnadqwfgbs`) has the database and the
`sociabuzz-webhook` function installed, and `public/js/config.js` points at it. You do not need to run any SQL.

Still to do by hand:
1. Deploy the site (section 2), then in Supabase > Authentication > URL Configuration set **Site URL** to your
   Netlify address and add it to **Redirect URLs**.
2. **Email sign-up:** Supabase's built-in mailer only writes to your own team. Before players can join with email,
   either add your own SMTP server (Authentication > Emails > SMTP Settings) or turn off "Confirm email"
   (Authentication > Sign In / Providers > Email). Without confirmation anyone can register any address.
3. **Google sign-in** (section 3).
4. **SociaBuzz token** (section 4).

## 1. Add your games
Maze Escape is already in `public/games/maze-escape/`. The other folders hold a "coming soon" page:
replace `public/games/<name>/index.html` with your game. To add another, add one line to `GAMES` in `public/js/data.js`.
Games in this folder run on the same address as the site and can reach a signed-in player's session,
so only put games here that you wrote or trust. A game hosted elsewhere can use its full `https://` link.

## 2. GitHub and Netlify
1. Create a GitHub repository and upload everything in this folder.
2. In Netlify: Add new site > Import an existing project > pick the repository > Deploy.
   `netlify.toml` already sets the publish folder.

## 3. Supabase
Done for img-gaming. To rebuild it in another project, run `supabase/schema.sql` in the SQL Editor, deploy the
function, and put that project's URL and publishable key into `public/js/config.js`.
The publishable key replaces the older "anon" key and is safe in a website. Never put a secret key there.

### Google sign-in
1. In Google Cloud Console create an OAuth client ID of type "Web application".
2. Authorised redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`
3. In Supabase: Authentication > Sign In / Providers > Google > paste the client ID and secret.

## Levels and rewards

**XP to the next level:** level 1 needs 100, level 2 needs 150, levels 3 and 4 need 200, level 5 needs 300,
then 100 more each level (level 6: 400, level 7: 500...). Level 100 is the cap, at 475,650 XP in total.

**Where XP comes from**
| Action | Reward |
|---|---|
| Playing a game | 20 XP a minute, up to 120 minutes a day |
| Daily challenges | 20 XP (1 minute), 60 XP (15 minutes), 100 XP (30 minutes) |
| Weekly challenges | 100 XP (3 days), 200 XP (5 days), 300 XP (2 hours) |
| Monthly challenges | 200 XP (10 days), 350 XP (20 days), 500 XP (10 hours) |
| Achievements | XP listed on each one |

The daily check-in pays 50 coins (no XP). New players start at level 1 with 0 XP and 0 coins.

**Store prices:** common 50–100, uncommon 100–500, rare 500–1,000, epic 1,000–1,500, legendary 1,500–2,000,
animated 2,500 coins. SS is the top tier, used by the secret achievement.

**Check-in cycle (30 days, UTC).** Missing a day starts again at day 1.
- Day 7: 500 extra coins and double XP for 1 hour.
- Day 14: the "Crystal night" background (first time only).
- Day 30: the animated "Living aurora" background (first time only) and 4x XP for 1 hour.

**Boosts.** The Day 7 and Day 30 XP boosts start as soon as you check in.

**Leaderboard** (Achievements > Leaderboard). Top 50 by XP. A player appears only after turning on
"Public Profile" in Settings or pressing "Show me on the leaderboard". It shows display name, level and XP.

**Secret achievement.** It unlocks when a player has all the others (5,000 coins, a gold avatar frame and the Grand Master title).
All achievements together pay exactly 20,000 coins.

## 4. SociaBuzz top-ups
The function is already deployed.

In SociaBuzz open TRIBE > Integrations > Webhook:
- Webhook URL: `https://YOUR-PROJECT-REF.supabase.co/functions/v1/sociabuzz-webhook`
- Copy the webhook token SociaBuzz shows. In Supabase > Edge Functions > Secrets, add
  `SOCIABUZZ_WEBHOOK_TOKEN` with that value. Until then the function rejects every request.
- Turn the webhook on and press the test button.

### Check before you take real money
The function expects the token in the `sb-webhook-token` header and the fields
`id, amount, currency, message`. These come from a developer's public project, not from official
SociaBuzz documentation. After the test, open Supabase > Edge Functions > sociabuzz-webhook > Logs:
- a `200` reply and a row in the `donations` table (status `unmatched` for a test) means it works;
- "Rejected webhook" or "Unexpected payload" lists what SociaBuzz actually sent, so the function can be adjusted.

Then make one small real payment with your own User ID in the message and confirm the coins arrive.

### Prices
`coin_packages` in the database decides how many coins a payment is worth (EGP by default).
Payments in other currencies are recorded as `no_package`; add rows for any currency you accept.
If you change prices, change `public/js/data.js` too.

### A player forgot their ID
Find the row in the `donations` table, then in the SQL Editor:
`select public.assign_donation('ORDER_ID', 'IMG-XXXXXX');`

## What to know
- Coins, XP, purchases and achievements of signed-in players are changed only by database functions.
  The server cannot see inside a game, so a determined player can fake play time (within the daily cap)
  or claim the theme and language achievements without doing them. That affects the leaderboard too.
- Guest progress lives in the browser and can be edited by the guest. It moves into a new account once, at first
  sign-in, with caps (coins + background prices up to 5,000, XP up to 20,000). Guests cannot join the leaderboard.
- "Friend Invites" is a saved switch only; there is no friends system yet.
