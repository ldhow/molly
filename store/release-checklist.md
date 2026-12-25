# Release checklist

Written for whoever submits the build. Everything here needs your accounts or a real phone.

## 1. AdMob

1. Create an AdMob account and add two apps, Android and iOS.
2. In each, create three ad units: **Banner**, **Interstitial**, **Rewarded**.
3. Under **Privacy & messaging**, publish the European regulations message for both apps. Without it, users in Europe get no ads.
4. Save the ids as EAS environment variables for `production`:

   | Android                            | iOS                            |
   | ---------------------------------- | ------------------------------ |
   | `ADMOB_ANDROID_APP_ID` (has a `~`) | `ADMOB_IOS_APP_ID` (has a `~`) |
   | `ADMOB_ANDROID_BANNER_ID`          | `ADMOB_IOS_BANNER_ID`          |
   | `ADMOB_ANDROID_INTERSTITIAL_ID`    | `ADMOB_IOS_INTERSTITIAL_ID`    |
   | `ADMOB_ANDROID_REWARDED_ID`        | `ADMOB_IOS_REWARDED_ID`        |

A production build without an app id has every ad switched off. Development and preview builds always show Google's test ads. Never tap your own live ads: AdMob closes accounts for it.

5. Host an `app-ads.txt` file on your developer website, with the line AdMob gives you.

## 2. Privacy policy

1. Set `SUPPORT_EMAIL`, run `yarn build:privacy`, and put `store/privacy-policy.html` on a public address.
2. Add `PRIVACY_POLICY_URL` and `SUPPORT_EMAIL` to the same EAS environment.
3. Read the policy once. It is a draft based on what the code does, not legal advice.

## 3. Test on a real phone

These can't be proven on a simulator. Use a `preview` build.

- [ ] Start a session, lock the phone at once, wait 2 minutes, unlock: the fish is alive and there was no "gasping" notification.
- [ ] Same, but lock it past the end: the "Focus complete" notification arrives and the fish is grown.
- [ ] Start a session, go to another app for 30 seconds: "gasping" arrives at about 13 seconds, and the fish is lost.
- [ ] Go to another app for 5 seconds and come back: the fish is alive.
- [ ] iPhone: repeat the lock test. On an iPhone with **no passcode** a lock counts as leaving; iOS gives apps no way to tell.
- [ ] Finish a session, watch the rewarded ad to the end: coins go up once. Close one early: they don't.
- [ ] Turn on airplane mode: the app works and no empty ad space shows.

## 4. Build and submit

```sh
eas build --profile preview --platform all      # for the tests above
eas build --profile production --platform all
eas submit --profile production --platform all
```

This release adds native code. Don't send it to older development or preview builds with `eas update`: they share the runtime version `1.0.0`, so they would accept the update and crash. Install new builds instead.

## 5. Store forms

**Google Play, Data safety**: data is collected and shared by the ads library: device or other IDs, approximate location, app interactions, diagnostics. Purpose: advertising and analytics. Encrypted in transit. Declare **Contains ads** and that the app uses the **advertising ID**. Check this against Google's own page on what the Mobile Ads SDK collects before you submit.

**Google Play, exact alarms**: the app uses `USE_EXACT_ALARM` so a finished session rings on time. Play allows this only for alarm, timer and calendar apps, and asks you to declare it. Declare it as a **timer**. If Google refuses, delete that line in `app.config.ts`: the app still works, but on Android 13 and later the notifications can come late.

**Google Play, target audience**: 13 and over. Including younger ages brings the Families ads policy, which this setup doesn't meet.

**App Store, App Privacy**: Identifiers (device ID), Usage Data (advertising data, product interaction), Location (coarse), Diagnostics. Used for third-party advertising. Tracking: yes.

**Both**: age rating questionnaire. No violence, no gambling, no user content. The app contains ads.

New personal Google Play accounts usually have to run a closed test before they can publish. Check the current requirement in Play Console and start it early.

## 6. Rights

- [ ] Confirm where `assets/models/short_molly.glb` came from. It isn't in the app any more, but it is in the repository.
- [ ] `LICENSE` is still Expo's template, in Expo's name. Replace it if this code will ever be public.
- [ ] Baloo 2, the display font, is under the SIL Open Font License, which allows use in apps.
