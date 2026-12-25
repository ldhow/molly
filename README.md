# Molly

A focus timer with a living aquarium. Finish a session and the fish you raised joins your tank; leave for another app and it doesn't make it. iOS and Android, built with Expo SDK 57.

```sh
yarn install
yarn start --port 8082   # needs a development build, not Expo Go
```

```sh
yarn typecheck && yarn lint
yarn verify:session      # when a fish lives or dies
yarn verify:economy      # coins and ad limits
yarn verify:aquarium     # fish, creatures and scene art
```

- [src/docs/PLAN.md](src/docs/PLAN.md): how the product works, and why
- [src/docs/aquarium-guide.md](src/docs/aquarium-guide.md): how the fish and tank are drawn
- [store/release-checklist.md](store/release-checklist.md): getting it into the stores
- [CLAUDE.md](CLAUDE.md): architecture and conventions
