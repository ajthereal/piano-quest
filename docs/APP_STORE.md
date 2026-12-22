# Putting Piano Quest on the App Store

The app is already set up as an iPhone and iPad project (`ios/`). A Mac in the cloud (GitHub Actions) builds it, so no Mac is needed.

## When you decide to pay
1. Join the Apple Developer Program.
2. In App Store Connect, create the app with the bundle ID `com.alvacy.pianoquest`. This name can never be changed after the first upload, so change it in `capacitor.config.json` and the Xcode project before then if you want another.
3. In App Store Connect > Users and Access > Integrations, make an API key with the Admin role (it must be allowed to make signing certificates).
4. In this repo's Settings > Secrets and variables > Actions, add `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (the whole text of the key file) and `APPLE_TEAM_ID`.
5. Actions > "iPhone and iPad app" > Run workflow > `testflight`. Install it from TestFlight on your iPad.

Before paying you can run the same workflow with `check`: it only tests that the app compiles.

## Still to do before a public release
- [ ] Test on a real iPad and iPhone from TestFlight: microphone permission, sound volume while the mic is on, silent switch, going to the background and back.
- [ ] Decide the price. Selling lands inside the app needs In-App Purchase and a parent check before the buy button.
- [ ] Screenshots, description, age rating, and a support web page.
- [ ] Put `privacy.html` on a public address and give that link to Apple.
- [ ] Read Apple's current Kids Category rules before ticking it: no ads or tracking (we have none), and outside links need a parent check (we have none).
- [ ] 3 or 4 children outside the family play the first land.

## The store copy
`npm run www` makes it. It leaves out the Composer Studio and the family's names, and starts with "Make your bard". See it in a browser by adding `?store` to the game's address (family saves on that device still show).
