# Contributing

Thanks for helping. For a bug, open an issue with steps to reproduce it. For a new feature, open an issue before you write code.

## Set up

Follow [Quickstart](README.md#quickstart) in the README.

## Before you open a pull request

Run what CI runs:

```bash
cd server && npm run build && npm run lint && npm test -- --run
cd ../client && npm run build && npm run lint && npm run test:e2e
```

Then:

1. Branch from `main`. Never push to `main`.
2. Keep a pull request to one change.
3. Keep business rules in `server/src/services/`, not in controllers or the client.
4. Add a test for a bug fix, one that fails without the fix.
5. Never commit a `.env` file or a real connection string.

## Code of conduct

See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE).
