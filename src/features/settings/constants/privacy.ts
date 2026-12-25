/**
 * The privacy policy, shown in the app and built into the page the stores link
 * to (`yarn build:privacy`), so the two can't disagree. Update `UPDATED` with
 * any change. It describes what the code does today: change one, change both.
 */
export const PRIVACY_UPDATED = "December 25, 2026";

export const PRIVACY_SECTIONS: { title: string; body: string }[] = [
  {
    title: "In short",
    body: "Molly has no accounts and we run no servers. Your sessions, tank, coins and settings stay on your phone. The app shows ads, and the ad service collects some data to do that.",
  },
  {
    title: "What stays on your phone",
    body: "When each focus session started and ended, how it went, the fish you raised, the decor you own, your coin history and your settings. We can't see any of it. Your phone's own backup (iCloud or Google) may include it, under your account with them.",
  },
  {
    title: "Ads",
    body: "Ads come from Google AdMob. To choose, limit and measure ads, Google may collect your device's advertising ID, IP address (which gives a rough location), device and app information, and how you interact with ads. We never send Google your sessions or anything about your tank. Google explains its use of data at policies.google.com/technologies/partner-sites.",
  },
  {
    title: "Your choices about ads",
    body: "Where the law requires it, we ask for your consent before any ad loads, and you can change your answer in Settings, under Ad choices. On iPhone, tracking happens only if you allow it when iOS asks. You can also reset or remove your advertising ID in your phone's settings. The app works the same whatever you choose.",
  },
  {
    title: "Notifications",
    body: "Reminders about a running session are scheduled on your phone. Nothing is sent through a server of ours. You can turn them off in your phone's settings.",
  },
  {
    title: "App updates",
    body: "The app may check Expo's update service for fixes when it starts. That request includes basic technical details such as your platform and app version.",
  },
  {
    title: "Deleting your data",
    body: "Settings has a Delete all data button that erases everything the app has stored. Uninstalling the app does the same.",
  },
  {
    title: "Children",
    body: "Molly is meant for people aged 13 and over and isn't directed at children.",
  },
];
