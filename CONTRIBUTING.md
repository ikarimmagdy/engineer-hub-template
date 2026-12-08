# Contributing

Thanks for helping. Issues and pull requests are welcome.

## Before you start

- For anything larger than a small fix, open an issue first so we can agree on the approach.
- The hub reads a workspace; it never writes to one except through the local loop API. Keep it that way.
- No company names, people, keys, hosts or laptop paths in source, examples or fixtures. Use neutral examples
  (`orders-service`, `api-gateway`, `PROJ-123`).

## Develop

```sh
cd web
npm ci
npx tsc --noEmit -p .
npm run build        # writes assets/app/
```

Run the hub locally against a workspace with `./sync.sh` and open `index.html` through any static server.

## Pull requests

- One change per pull request, with a short description of what and why.
- Type check and build must pass.
- Add a line to the README "What changed" section for anything a user would notice.

By contributing you agree that your contribution is licensed under the MIT License (see `LICENSE`).
