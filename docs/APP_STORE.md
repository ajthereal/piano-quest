# Putting Piano Quest on the App Store

The iPhone and iPad project is in `ios/`. A Mac in the cloud (GitHub Actions) builds it, so you do not need a Mac. Store texts are in `docs/store/listing.md`, the page for teachers in `docs/store/for_teachers.md`.

## First, for free
Run Actions > "iPhone and iPad app" > Run workflow > `check`. It only tests that the app compiles. Do this first: the part that listens to digital pianos has never been compiled.

## When you decide to pay
1. Join the Apple Developer Program.
2. In App Store Connect, create the app with the bundle ID `com.alvacy.pianoquest`. It can never be changed after the first upload. If you want another, change it in `capacitor.config.json` and the Xcode project first.
3. In App Store Connect > Users and Access > Integrations, make an API key with the Admin role.
4. In this repo's Settings > Secrets and variables > Actions, add `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (the whole text of the key file) and `APPLE_TEAM_ID`.
5. Actions > "iPhone and iPad app" > Run workflow > `testflight`. Then install it from TestFlight on your iPad.

## Test on a real iPad and iPhone
- [ ] Microphone: the game asks once, hears the real piano, and the music still comes from the speaker at a good volume.
- [ ] Say no to the microphone: the game says how to turn it on again.
- [ ] Digital piano with a cable: plug it in before and during the game, then pull it out.
- [ ] Digital piano with Bluetooth: Settings > Piano > "Connect a Bluetooth piano", then play.
- [ ] iPhone with the silent switch on, with the microphone and with on-screen keys.
- [ ] Leave the app during a battle and come back. Take a phone call during a battle.
- [ ] Credits and Privacy open from Settings and lead back to the game.
- [ ] Progress > Share with your teacher works.

## Before a public release
- [ ] The name: "Piano Quest" was not found on 23 December 2026, but "Note Quest" is a known sight reading app. See the top of `docs/store/listing.md`, and search once more in the App Store itself.
- [ ] Choose the price (see the end of `docs/store/listing.md`). Selling lands inside the app needs In-App Purchase and a parent check, and neither is built yet.
- [ ] The screenshots are made (`python3 tools/check/shots.py` makes them again after a change). Copy the texts from `docs/store/listing.md` and check every sentence there against the finished game.
- [ ] Put `privacy.html` on a public web address and give Apple that link.
- [ ] Make a small support web page with a way to write to you, and give Apple that link too.
- [ ] Fill in the age rating, and App Privacy: "Data Not Collected".
- [ ] Read Apple's current Kids Category rules before you tick it: no ads, no tracking (we have none), and links that leave the app need a parent check (the store copy has none).
- [ ] Three or four children outside the family play the first land.
- [ ] One piano teacher tries it for a week.

## The store copy
`npm run www` makes it in `www/`: only what the game uses, without the Composer Studio and the family's names. A new player makes their own bard. `npm test` checks it. To try it in a browser, add `?store` to the game's address (family saves on that device still show).
