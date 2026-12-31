# Lobetrotter Worker

Python worker scaffold for **Lobetrotter**.

## Status

Hello-world scaffold.

## Requirements

- Python 3.15
- [`uv`](https://docs.astral.sh/uv/)

## Run locally

From the repository root:

```bash
pnpm worker:sync
pnpm worker:dev
```

Or run from `apps/worker`:

```bash
cd apps/worker
uv sync --locked
uv run --locked worker
```

Run the package module:

```bash
uv run --locked python -m lobetrotter_worker
```

All commands print `Hello from worker!` in the current scaffold.

## Checks

```bash
pnpm worker:lint
pnpm worker:test
uv run --directory apps/worker --lockd ruff format --check
```

`pytest` exits with code `5` while there are no tests; root scripts treat that as a pass.

## Docker

From the repository root:

```bash
docker build -f apps/worker/Dockerfile.dev -t lobetrotter-worker-dev .
docker run --rm lobetrotter-worker-dev
```

Or via compose:

```bash
pnpm worker:compose:up
```

## Layout

````text
apps/worker/
  src/lobetrotter_worker/
    __init__.py    # console-script entrypoint
    __main__.py    # python -m lobetrotter_worker
    main.py        # worker implementation
``

