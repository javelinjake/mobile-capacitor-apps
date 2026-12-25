#!/usr/bin/env bash
# Architecture rules for one workspace. Run from a package script: `bash <path>/architecture-check.sh .`
# Uses plain grep so it behaves the same on a laptop and on a CI runner (no ripgrep required).

set -euo pipefail

APP_DIR="${1:-.}"
APP_DIR="$(cd "$APP_DIR" && pwd)"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

cd "$APP_DIR"
FAILED=0
# report() often runs in a pipeline subshell, so failures are recorded in a file as well as in FAILED.
FAIL_FILE="$(mktemp)"
trap 'rm -f "$FAIL_FILE" "$FAIL_FILE".hits.*' EXIT

EXCLUDES=(
  --exclude-dir=node_modules
  --exclude-dir=dist
  --exclude-dir=coverage
  --exclude-dir=.next
  --exclude-dir=migrations
  --exclude-dir=ios
  --exclude-dir=android
  --exclude-dir=.trapeze
  --exclude-dir=dev-dist
  --exclude-dir=test-results
  --exclude=payload-types.ts
  --exclude=importMap.js
)

# report "message": reads matches on stdin; prints them under the message and marks the run failed.
report() {
  local message="$1" output
  output="$(cat)"
  if [[ -n "$output" ]]; then
    echo "❌ ${message}"
    echo "$output"
    echo "$message" >> "$FAIL_FILE"
    FAILED=1
  fi
}

# scan "message" "pattern" dir...: fail when the extended regex matches in any of the dirs.
scan() {
  local message="$1" pattern="$2"
  shift 2
  local dirs=()
  local dir
  for dir in "$@"; do
    [[ -e "$dir" ]] && dirs+=("$dir")
  done
  [[ ${#dirs[@]} -eq 0 ]] && return 0
  report "$message" < <(grep -rnE "$pattern" "${dirs[@]}" "${EXCLUDES[@]}" 2>/dev/null || true)
}

# unchecked_bulk dir...: prints file:line for each Payload `update` or `delete` given a `where` (a bulk write, which does
# not throw for a document that fails) whose result is not passed to assertBulk, either directly
# (`assertBulk(await payload.delete({ where }))`) or through a const named in a later `assertBulk(name`. A write that may
# leave some rows behind on purpose (a prune the next run finishes) says so on the line before: `// architecture: partial-ok`.
unchecked_bulk() {
  local dir
  for dir in "$@"; do
    [[ -d "$dir" ]] || continue
    { grep -rlE "payload\.(update|delete)\(" "$dir" --include='*.ts' "${EXCLUDES[@]}" --exclude-dir=tests 2>/dev/null || true; } \
      | while IFS= read -r file; do
          perl -0777 -ne '
            while (/\bpayload\.(?:update|delete)(\((?:[^()]++|(?1))*\))/g) {
              my ($start, $args, $end) = ($-[0], $1, $+[0]);
              next unless $args =~ /\bwhere\s*:/;
              my $before = substr($_, $start > 300 ? $start - 300 : 0, $start > 300 ? 300 : $start);
              next if $before =~ /assertBulk\(\s*(?:await\s+)?(?:[\w.]+\.)?$/;
              next if $before =~ m{//\s*architecture: partial-ok\b[^\n]*\n[^\n]*$};
              if ($before =~ /(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?(?:[\w.]+\.)?$/) {
                my $name = $1;
                next if substr($_, $end) =~ /assertBulk\(\s*\Q$name\E\b/;
              }
              my $line = 1 + (substr($_, 0, $start) =~ tr/\n//);
              print "$ARGV:$line\n";
            }
          ' "$file"
        done
  done
  return 0
}

echo "Running architecture checks for ${APP_DIR}..."

# A Capacitor plugin import, static, side-effect or dynamic. Covers the scopes plugins ship under plus unscoped
# `capacitor-*` packages. Only @ld/native may match.
PLUGIN_IMPORT="(from |import\\(|import )['\"](@capacitor/|@capacitor-community/|@capacitor-firebase/|@capacitor-mlkit/|@capawesome|@capgo/|@aparajita/|@revenuecat/|capacitor-)"
# Sentry's Capacitor SDK, the one plugin import outside @ld/native that AGENTS.md allows: only @ld/telemetry may use it.
SENTRY_CAPACITOR_IMPORT="(from |import\\(|import )['\"]@sentry/capacitor(['\"/])"

# normalize_path a/b/../c: sets NORMALIZED to a/c, resolving `.` and `..` the way a bundler resolves a relative import.
normalize_path() {
  local part count=0
  local -a parts kept
  IFS=/ read -r -a parts <<< "$1"
  for part in "${parts[@]}"; do
    case "$part" in
      '' | .) ;;
      ..) if [[ $count -gt 0 ]]; then count=$((count - 1)); unset "kept[$count]"; fi ;;
      *) kept[$count]="$part"; count=$((count + 1)) ;;
    esac
  done
  NORMALIZED=""
  [[ $count -gt 0 ]] && NORMALIZED="$(IFS=/; echo "${kept[*]}")"
  return 0
}

# ---------------------------------------------------------------------------
# Client apps (Vite + React + Capacitor): anything with a src/ and a vite.config.ts. Also a product's shared client
# package (apps/<slug>/client), which holds the screens and features every edition's app is built from: it has no
# vite.config.ts of its own, but it has src/features, and it imports by relative path where an app writes `@/`.
# ---------------------------------------------------------------------------
if [[ -d src && ( -f vite.config.ts || -d src/features ) ]]; then
  { grep -rnE "@/lib/api/client|lib/api/client['\"]|@ld/api-client|better-auth" src --include='*.tsx' "${EXCLUDES[@]}" 2>/dev/null | grep -vE "import type" || true; } \
    | report "API or auth client imported inside a component (go through a feature api/ or lib/ module)"

  for dir in src/components src/hooks src/config src/lib src/schemas src/stores src/types src/utils src/testing; do
    [[ -d "$dir" ]] || continue
    scan "Shared app code imports a feature or page" "@/features/|@/pages/|from ['\"].*features/|from ['\"].*pages/" "$dir"
  done

  if [[ -d src/features ]]; then
    for feature_dir in src/features/*/; do
      [[ -d "$feature_dir" ]] || continue
      feature_name="$(basename "$feature_dir")"
      while IFS= read -r match; do
        [[ -z "$match" ]] && continue
        content="${match#*:}"
        content="${content#*:}"
        imported_feature="$(echo "$content" | grep -oE "features/[^/'\"]+" | head -n 1 | cut -d/ -f2 || true)"
        if [[ -n "$imported_feature" && "$imported_feature" != "$feature_name" ]]; then
          echo "❌ Feature imports another feature:"
          echo "${match%%:*} imports features/$imported_feature from features/$feature_name"
          FAILED=1
        fi
      done < <(grep -rnE "@/features/|from ['\"].*features/" "$feature_dir" "${EXCLUDES[@]}" 2>/dev/null || true)
    done

    # The same through a relative path, such as from '../../game/lib/x' in features/settings: each import that climbs
    # is resolved against its file, and fails when it lands in a different feature.
    report "Feature imports another feature through a relative path (move the shared code to src/lib or a package)" < <(
      grep -rnoE "(from |import\\(|import )['\"](\\.\\./)+[^'\"]*['\"]" src/features "${EXCLUDES[@]}" 2>/dev/null \
        | while IFS= read -r match; do
            file="${match%%:*}"
            rest="${match#*:}"
            spec="${rest#*:}"
            spec="${spec%?}"
            spec="${spec##*[\"\']}"
            normalize_path "${file%/*}/$spec"
            [[ "$NORMALIZED" == src/features/* ]] || continue
            from="${file#src/features/}"
            to="${NORMALIZED#src/features/}"
            [[ "${from%%/*}" == "${to%%/*}" ]] || echo "${file}:${rest%%:*} imports features/${to%%/*} from features/${from%%/*} ($spec)"
          done || true
    )
  fi

  { grep -rlE "useQuery|useMutation" src/pages --include='*.tsx' "${EXCLUDES[@]}" 2>/dev/null || true; } \
    | report "Query or mutation defined directly in a page (put it in a feature)"

  scan "TanStack mutation persistence used in a feature (the outbox owns durable writes)" \
    "resumePausedMutations|shouldDehydrateMutation|persistMutation" src/features

  scan "Capacitor imported directly in app code (use @ld/native instead)" \
    "$PLUGIN_IMPORT" src

  scan "Sentry's Capacitor SDK imported in app code (only @ld/telemetry may import it)" \
    "$SENTRY_CAPACITOR_IMPORT" src

  # A mock api (*.mock.ts) stands in for the server, so it may fail the way fetch does when the browser is offline.
  # Everything else, real apis included, asks useNetworkStatus.
  { grep -rnE "navigator\.onLine|display-mode: standalone" src "${EXCLUDES[@]}" 2>/dev/null | grep -vE "^[^:]+\.mock\.tsx?:" || true; } \
    | report "Raw connectivity check in app code (use useNetworkStatus from @ld/native/react)"

  { grep -rniE "localStorage\.setItem\(['\"][^'\"]*(token|auth|session)" src "${EXCLUDES[@]}" 2>/dev/null || true; } \
    | report "Auth tokens must not be written to localStorage"

  scan "Service worker registered outside @ld/pwa" "virtual:pwa-register|serviceWorker\.register" src

  scan "Backend code imported into a client app (only 'import type' from the app's api package is allowed)" \
    "from ['\"](payload|@payloadcms/|@ld/backend|better-auth/(node|adapters|plugins))" src

  { grep -rnE "@ld/api-[a-z0-9-]+" src "${EXCLUDES[@]}" 2>/dev/null | grep -vE "@ld/api-client|import type|export type" || true; } \
    | report "Only 'import type' is allowed from an api package"

  scan "Secret-looking value read from import.meta.env (VITE_ values are public and end up in the bundle)" \
    "import\.meta\.env\.VITE_[A-Z0-9_]*(SECRET|TOKEN|PASSWORD|PRIVATE)" src

  for env_file in .env .env.*; do
    [[ -f "$env_file" ]] || continue
    report "VITE_ variables are shipped to every user. Secrets belong in the api app's environment (${env_file})" < <(
      grep -nE "^VITE_[A-Z0-9_]*(SECRET|TOKEN|PASSWORD|PRIVATE)[A-Z0-9_]*=." "$env_file" 2>/dev/null || true
    )
  done

  if [[ -f vite.config.ts ]]; then
    report "Vite config bypasses createViteConfig" < <(
  grep -nE "from ['\"]vite-plugin-pwa['\"]" vite.config.ts 2>/dev/null || true;
)
  fi

  # Mobile UX rules (docs/mobile-ux.md). The clock and haptics rules cover every screen: each .tsx file under src/
  # (pages, components, and every feature's screens wherever they sit). The safe-area and dialog rules cover all of
  # src/. A file an app cannot fix yet is listed in its `mobile-ux-allow.txt` as "<rule> <path>"; the list may only
  # shrink, and an entry whose file no longer breaks its rule fails until it is removed.
  UX_CLOCK='Date\.now\(\)|new Date\(\)'
  UX_HAPTICS="import \{[^}]*\b(impact|notification)\b[^}]*\} from ['\"]@ld/native['\"]"
  UX_SAFE_AREA='env\(safe-area-inset-'
  UX_DIALOGS="window\.(confirm|alert|prompt)\(|(^|[^.A-Za-z0-9_$])alert\("
  SCREENS=(src --include='*.tsx' --exclude='*.test.tsx' --exclude='*.spec.tsx')
  allowed() {
    local rule="$1"
    [[ -f mobile-ux-allow.txt ]] || return 0
    grep -E "^${rule} " mobile-ux-allow.txt | cut -d' ' -f2 || true
  }
  # ux_scan rule message pattern grep-args...: like scan, minus comment lines and files allowed for the rule. Every
  # file the rule matches, allowed or not, is kept in "$FAIL_FILE.hits.<rule>" for the allow-list check below.
  ux_scan() {
    local rule="$1" message="$2" pattern="$3"
    shift 3
    [[ -d src ]] || return 0
    local allow hits="$FAIL_FILE.hits.$rule"
    allow="$(allowed "$rule")"
    : > "$hits"
    report "$message" < <(
      grep -rnE "$pattern" "$@" "${EXCLUDES[@]}" 2>/dev/null \
        | grep -vE "^[^:]+:[0-9]+:[[:space:]]*(\*|//|/\*)" \
        | while IFS= read -r line; do
            file="${line%%:*}"
            echo "$file" >> "$hits"
            if [[ -n "$allow" ]] && grep -qxF "$file" <<<"$allow"; then
              continue
            fi
            echo "$line"
          done || true
    )
  }

  ux_scan clock "Device clock read in a screen (use the server's clock: useServerNow, or now and the deadline from one response)" \
    "$UX_CLOCK" "${SCREENS[@]}"
  ux_scan haptics "Haptics called directly in a screen (go through the app's haptics preference so the Vibration switch is respected)" \
    "$UX_HAPTICS" "${SCREENS[@]}"
  ux_scan safe-area "Raw env(safe-area-inset-*) (use --safe-top/bottom/left/right from @ld/mobile-ui/safe-area.css)" \
    "$UX_SAFE_AREA" src
  ux_scan dialogs "Browser dialog used (use ConfirmDialog or a toast)" \
    "$UX_DIALOGS" src

  # The allow-list may only name files that still exist and that its rule, run again just above, still reports.
  if [[ -f mobile-ux-allow.txt ]]; then
    report "Stale mobile-ux-allow.txt entries (remove them)" < <(
      while read -r rule file; do
        [[ -z "${rule:-}" || "$rule" == \#* ]] && continue
        if [[ ! -f "$FAIL_FILE.hits.$rule" ]]; then
          echo "unknown rule: $rule $file"
        elif [[ ! -f "$file" ]]; then
          echo "the file is gone: $rule $file"
        elif ! grep -qxF "$file" "$FAIL_FILE.hits.$rule"; then
          echo "no longer breaks the rule: $rule $file"
        fi
      done < mobile-ux-allow.txt
    )
  fi

  if [[ -f capacitor.config.ts ]]; then
    report "capacitor.config.ts hardcodes server.url (use CAP_SERVER_URL for live reload only)" < <(
  grep -nE "url:\s*['\"]http" capacitor.config.ts 2>/dev/null || true;
)
  fi
fi

# ---------------------------------------------------------------------------
# Collections: an api app's, or a product's shared server package (apps/<slug>/server), which holds the collections
# every edition's api is built from. Either way they are in cms/collections.
# ---------------------------------------------------------------------------
if [[ -d cms/collections ]]; then
  for file in cms/collections/*.ts; do
    [[ -f "$file" ]] || continue
    if ! grep -qE "ownedCollection\(|groupCollection\(|architecture: public-data" "$file"; then
      echo "❌ Collection must use ownedCollection() (one user's data), groupCollection() (a group's shared data), or carry the marker '// architecture: public-data' if it holds no user data:"
      echo "$file"
      FAILED=1
    fi
  done
fi

# ---------------------------------------------------------------------------
# API apps (Next + Payload): anything with a payload.config.ts
# ---------------------------------------------------------------------------
if [[ -f payload.config.ts ]]; then
  { grep -rlE "'use client'|\"use client\"" app --include='*.ts' --include='*.tsx' "${EXCLUDES[@]}" 2>/dev/null \
      | xargs -r grep -lE "from ['\"](payload|@payloadcms/db-|@ld/backend)" 2>/dev/null \
      | xargs -r grep -L "architecture: admin-only" 2>/dev/null || true; } \
    | report "Client components must not import Payload or @ld/backend (unless marked 'architecture: admin-only')"

  { grep -rnE "NEXT_PUBLIC_[A-Z0-9_]*(SECRET|TOKEN|PASSWORD|PRIVATE)" . "${EXCLUDES[@]}" --include='*.ts' --include='*.tsx' --include='.env*' 2>/dev/null || true; } \
    | report "NEXT_PUBLIC_ values are public. Never put secrets there"

  unchecked_bulk cms app src | report "A bulk update or delete (with 'where') does not throw for a document that fails: pass its result to assertBulk"
fi

# ---------------------------------------------------------------------------
# core packages (apps/<slug>/core): pure logic shared by the app and its api
# ---------------------------------------------------------------------------
if [[ "$(basename "$APP_DIR")" == "core" && -d src ]]; then
  scan "core packages are pure TypeScript. No React, Phaser, Capacitor, Payload, browser or Node-only imports" \
    "from ['\"](react|react-dom|react-router|phaser|@capacitor/|payload|@payloadcms/|@ld/backend|@ld/native|@ld/ui|@ld/mobile-ui|node:)" src
  # Any use, called or not (`random = Math.random` as a default is as bad as a call). Comment lines are skipped, so a
  # comment can explain the rule without tripping it.
  report "core packages must be deterministic. Use the seeded random from @ld/utils/random and the now passed in, not Math.random, Date.now, performance.now, crypto randomness or new Date()" < <(
    grep -rnE "\bMath\.random\b|\bDate\.now\b|\bperformance\.now\b|\bcrypto\.(randomUUID|getRandomValues)\b|new Date\([[:space:]]*\)" src "${EXCLUDES[@]}" 2>/dev/null \
      | grep -vE "^[^:]+:[0-9]+:[[:space:]]*(\*|//|/\*)" || true
  )
fi

# ---------------------------------------------------------------------------
# Workers (Cloudflare Worker + Durable Objects, for example a realtime room server): anything with a wrangler config
# ---------------------------------------------------------------------------
if [[ -f wrangler.jsonc || -f wrangler.json || -f wrangler.toml ]]; then
  scan "Workers run in the Workers runtime. No React, Capacitor, Payload or Node-only imports" \
    "from ['\"](react|react-dom|react-router|@capacitor/|payload|@payloadcms/|@ld/backend|@ld/native|@ld/ui|@ld/mobile-ui|node:)" src

  for config in wrangler.jsonc wrangler.json wrangler.toml; do
    [[ -f "$config" ]] || continue
    report "The wrangler config is committed. Secrets are set with 'wrangler secret put' and read from .dev.vars locally (${config})" < <(
      grep -nE "^[[:space:]]*\"?[A-Za-z0-9_]*(SECRET|TOKEN|PASSWORD|PRIVATE|SALT)[A-Za-z0-9_]*\"?[[:space:]]*[:=]" "$config" 2>/dev/null || true
    )
  done
fi

# ---------------------------------------------------------------------------
# Shared packages (checked from every workspace, they are cheap)
# ---------------------------------------------------------------------------
PKG="$REPO_ROOT/packages"
unchecked_bulk "$PKG/backend/src" | report "A bulk update or delete in @ld/backend (with 'where') does not throw for a document that fails: pass its result to assertBulk"

[[ -d "$PKG/ui/src" ]] && scan "@ld/ui imports forbidden dependency" \
  "@ld/api-client|@/features|@tanstack/react-query|zustand|better-auth|payload|@capacitor/" "$PKG/ui/src"

[[ -d "$PKG/utils/src" ]] && scan "@ld/utils imports React or backend code" \
  "from 'react'|@ld/api-client|better-auth|payload" "$PKG/utils/src"

[[ -d "$PKG/forms/src" ]] && scan "@ld/forms imports forbidden dependency" \
  "@ld/api-client|better-auth|zustand|@tanstack/react-query" "$PKG/forms/src"

[[ -d "$PKG/mobile-ui/src" ]] && scan "@ld/mobile-ui imports forbidden dependency" \
  "@ld/api-client|better-auth|zustand|@tanstack/react-query|@capacitor/|@ld/native|@ld/offline" "$PKG/mobile-ui/src"

[[ -d "$PKG/native/src" ]] && scan "@ld/native imports forbidden dependency" \
  "@ld/api-client|better-auth|zustand|react-router|@ld/ui|@ld/mobile-ui" "$PKG/native/src"

[[ -d "$PKG/offline/src" ]] && scan "@ld/offline imports forbidden dependency" \
  "@ld/api-client|better-auth|@capacitor/|@ld/native|react-router|from 'react'|@tanstack/" "$PKG/offline/src"

[[ -d "$PKG/pwa/src" ]] && scan "@ld/pwa imports forbidden dependency" \
  "@ld/api-client|better-auth|zustand|@tanstack/|@capacitor/|@ld/native|react-router" "$PKG/pwa/src"

[[ -d "$PKG/app-kit/src" ]] && scan "@ld/app-kit imports forbidden dependency" \
  "zustand|@tanstack/|@capacitor/|@ld/native|@ld/backend|from ['\"]payload" "$PKG/app-kit/src"

[[ -d "$PKG/api-client/src" ]] && scan "@ld/api-client imports forbidden dependency" \
  "from 'react'|react-router|zustand|@tanstack/|@capacitor/|@ld/native|@ld/backend|from ['\"]payload" "$PKG/api-client/src"

if [[ -d "$PKG" ]]; then
  report "Capacitor plugin imported outside @ld/native or @ld/config-capacitor" < <(
  (cd "$PKG" && grep -rnE "$PLUGIN_IMPORT" . \
      --include='*.ts' --include='*.tsx' --exclude-dir=node_modules --exclude-dir=dist \
      --exclude-dir=native --exclude-dir=config-capacitor 2>/dev/null || true)
)

  report "@sentry/capacitor imported outside @ld/telemetry" < <(
  (cd "$PKG" && grep -rnE "$SENTRY_CAPACITOR_IMPORT" . \
      --include='*.ts' --include='*.tsx' --exclude-dir=node_modules --exclude-dir=dist 2>/dev/null \
      | grep -vE '^\./telemetry/' || true)
)

  report "Shared package imports from apps" < <(
  grep -rnE "from ['\"][./]*(\.\./)*apps/" "$PKG" --include='*.ts' --include='*.tsx' --exclude-dir=node_modules --exclude-dir=dist 2>/dev/null || true;
)
fi

# ---------------------------------------------------------------------------
# CI (checked from every workspace). A workflow may run only the capped smoke test (test:e2e:smoke). The full
# end-to-end suite and Lighthouse are local, in every workflow, releases included.
# ---------------------------------------------------------------------------
report "Only the smoke test runs in CI. The full end-to-end suite and Lighthouse are local (AGENTS.md, \"End-to-end tests and Lighthouse\")" < <(
  grep -rnH "" "$REPO_ROOT/.github/workflows" "$REPO_ROOT/.github/actions" 2>/dev/null \
    | grep -vE "^[^:]+:[0-9]+:[[:space:]]*#" \
    | sed -E 's/test:e2e:smoke//g' \
    | grep -iE "^[^:]+:[0-9]+:.*(test:e2e|playwright[[:space:]]+test|lighthouse)" || true
)

# ---------------------------------------------------------------------------
# File size
# ---------------------------------------------------------------------------
for dir in src tests scripts app cms; do
  [[ -d "$dir" ]] || continue
  while IFS= read -r file; do
    [[ -z "$file" ]] && continue
    lines="$(wc -l < "$file" | tr -d ' ')"
    if [[ "$lines" -gt 500 ]]; then
      echo "❌ File too large:"
      echo "$file has $lines lines"
      FAILED=1
    fi
  done < <(find "$dir" -type f \( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.sh' \) \
    ! -path '*/node_modules/*' ! -path '*/dist/*' ! -path '*/coverage/*' ! -path '*/migrations/*' \
    ! -name 'payload-types.ts' ! -name 'importMap.js' 2>/dev/null || true)
done

if [[ "$FAILED" -ne 0 || -s "$FAIL_FILE" ]]; then
  echo ""
  echo "Architecture check failed."
  exit 1
fi

echo "Architecture check passed."
