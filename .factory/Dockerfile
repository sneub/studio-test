# The factory run environment, built by .github/workflows/factory-image.yml and pulled
# by every job. Keep it lean — a fat image costs pull time on every run. No secrets and
# no repo code live here; both arrive at run time.
FROM node:24-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      git curl ca-certificates jq ripgrep unzip \
    && rm -rf /var/lib/apt/lists/*

# GitHub CLI — the loops' hands (issues, PRs, labels, reviews).
RUN mkdir -p -m 755 /etc/apt/keyrings \
    && curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
       -o /etc/apt/keyrings/githubcli-archive-keyring.gpg \
    && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
       > /etc/apt/sources.list.d/github-cli.list \
    && apt-get update && apt-get install -y --no-install-recommends gh \
    && rm -rf /var/lib/apt/lists/*

# The agent.
RUN npm install -g @anthropic-ai/claude-code

# pnpm via corepack — the repo pins pnpm@8 through package.json's packageManager field.
RUN corepack enable

# ── This repo's toolchain ────────────────────────────────────────────────────────────
# Bun runs the demo server and the Compute artifact build (demo:ppg, build:deploy).
# Pinned to the version CI uses (.github/workflows/compute-preview.yml).
ENV BUN_INSTALL=/usr/local
RUN curl -fsSL https://bun.sh/install | bash -s -- bun-v1.3.12 \
    && bun --version
