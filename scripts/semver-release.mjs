#!/usr/bin/env node
/**
 * Conventional Commits Semantic Versioning release script for Accord.
 *
 * Parses git commits since the latest vX.Y.Z tag, computes the next SemVer
 * version, updates package.json, src-tauri/tauri.conf.json, src-tauri/Cargo.toml,
 * and CHANGELOG.md, and emits GitHub Actions outputs.
 *
 * Flags:
 *   --dry-run          Print computed version and changelog without writing files
 *   --bump=<mode>      auto | patch | minor | major (default: auto)
 *   --always-release   Fallback to a patch bump if unreleased commits exist on main
 *                      even when none are feat/fix/breaking
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const ALWAYS_RELEASE = args.includes('--always-release');
const bumpArg = args.find((a) => a.startsWith('--bump='));
const FORCE_BUMP = bumpArg ? bumpArg.split('=')[1] : 'auto';

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)$/;
const CONVENTIONAL_RE = /^([a-z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/;
const BREAKING_FOOTER_RE = /^BREAKING[- ]CHANGE:\s*(.+)$/im;

function runGit(cmd) {
  return execSync(cmd, { cwd: ROOT, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function getLatestTag() {
  try {
    const tags = runGit("git tag --list 'v*.*.*' --sort=-v:refname")
      .split('\n')
      .map((t) => t.trim())
      .filter((t) => SEMVER_RE.test(t));
    return tags[0] || null;
  } catch {
    return null;
  }
}

function getCurrentVersion(latestTag) {
  if (latestTag) {
    const m = latestTag.match(SEMVER_RE);
    if (m) return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
  const m = String(pkg.version || '0.1.0').match(SEMVER_RE);
  if (!m) return { major: 0, minor: 1, patch: 0 };
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

function getCommitsSince(latestTag) {
  const range = latestTag ? `${latestTag}..HEAD` : 'HEAD';
  let raw = '';
  try {
    raw = runGit(`git log ${range} --format=%H%x1f%s%x1f%b%x1e`);
  } catch {
    return [];
  }
  if (!raw) return [];

  return raw
    .split('\x1e')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [hash = '', subject = '', body = ''] = entry.split('\x1f');
      return {
        hash: hash.trim(),
        shortHash: hash.trim().slice(0, 7),
        subject: subject.trim(),
        body: body.trim(),
      };
    })
    .filter((c) => c.subject && !/^chore\(release\):/i.test(c.subject));
}

function parseConventionalCommit(commit) {
  const match = commit.subject.match(CONVENTIONAL_RE);
  if (!match) {
    return null;
  }
  const [, rawType, scope = '', bang = '', description] = match;
  const type = rawType.toLowerCase();
  const breakingMatch = commit.body.match(BREAKING_FOOTER_RE);
  const breaking = Boolean(bang) || Boolean(breakingMatch);
  const breakingNote = breakingMatch ? breakingMatch[1].trim() : description.trim();

  return {
    ...commit,
    type,
    scope: scope.trim(),
    description: description.trim(),
    breaking,
    breakingNote,
  };
}

function determineBump(parsedCommits, allCommits) {
  if (FORCE_BUMP === 'major' || FORCE_BUMP === 'minor' || FORCE_BUMP === 'patch') {
    return FORCE_BUMP;
  }

  let bump = null;
  for (const c of parsedCommits) {
    if (c.breaking) return 'major';
    if (c.type === 'feat') {
      bump = 'minor';
    } else if ((c.type === 'fix' || c.type === 'perf' || c.type === 'refactor') && !bump) {
      bump = 'patch';
    }
  }

  if (!bump && ALWAYS_RELEASE && allCommits.length > 0) {
    return 'patch';
  }

  return bump;
}

function applyBump(current, bump) {
  if (bump === 'major') return `${current.major + 1}.0.0`;
  if (bump === 'minor') return `${current.major}.${current.minor + 1}.0`;
  return `${current.major}.${current.minor}.${current.patch + 1}`;
}

function formatLine(c) {
  const scopePrefix = c.scope ? `**${c.scope}**: ` : '';
  return `- ${scopePrefix}${c.description} (\`${c.shortHash}\`)`;
}

function buildReleaseNotes(nextVersion, parsedCommits, nonConventionalCommits) {
  const today = new Date().toISOString().slice(0, 10);
  const breaking = parsedCommits.filter((c) => c.breaking);
  const features = parsedCommits.filter((c) => c.type === 'feat');
  const fixes = parsedCommits.filter((c) => c.type === 'fix');
  const improvements = parsedCommits.filter(
    (c) => c.type === 'perf' || c.type === 'refactor'
  );
  const otherConventional = parsedCommits.filter(
    (c) =>
      !c.breaking &&
      c.type !== 'feat' &&
      c.type !== 'fix' &&
      c.type !== 'perf' &&
      c.type !== 'refactor'
  );

  const sections = [];
  if (breaking.length > 0) {
    sections.push(
      '### Breaking Changes\n\n' +
        breaking
          .map((c) => {
            const scopePrefix = c.scope ? `**${c.scope}**: ` : '';
            return `- ${scopePrefix}${c.breakingNote} (\`${c.shortHash}\`)`;
          })
          .join('\n')
    );
  }
  if (features.length > 0) {
    sections.push('### Features\n\n' + features.map(formatLine).join('\n'));
  }
  if (fixes.length > 0) {
    sections.push('### Bug Fixes\n\n' + fixes.map(formatLine).join('\n'));
  }
  if (improvements.length > 0) {
    sections.push(
      '### Performance & Refactoring\n\n' + improvements.map(formatLine).join('\n')
    );
  }

  const otherLines = [
    ...otherConventional.map(formatLine),
    ...nonConventionalCommits.map((c) => `- ${c.subject} (\`${c.shortHash}\`)`),
  ];

  if (otherLines.length > 0) {
    sections.push('### Other Changes\n\n' + otherLines.join('\n'));
  }

  if (sections.length === 0) {
    sections.push('### Maintenance\n\n- Maintenance release');
  }

  const body = sections.join('\n\n');
  const sectionMarkdown = `## [${nextVersion}] - ${today}\n\n${body}`;
  return { sectionMarkdown, body };
}

function updatePackageJson(nextVersion) {
  const filePath = path.join(ROOT, 'package.json');
  const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  content.version = nextVersion;
  fs.writeFileSync(filePath, `${JSON.stringify(content, null, 2)}\n`, 'utf-8');
}

function updateTauriConf(nextVersion) {
  const filePath = path.join(ROOT, 'src-tauri', 'tauri.conf.json');
  if (!fs.existsSync(filePath)) return;
  const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  content.version = nextVersion;
  fs.writeFileSync(filePath, `${JSON.stringify(content, null, 2)}\n`, 'utf-8');
}

function updateCargoToml(nextVersion) {
  const filePath = path.join(ROOT, 'src-tauri', 'Cargo.toml');
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf-8');
  const updated = raw.replace(
    /(\[package\][\s\S]*?^version\s*=\s*")([^"]+)(")/m,
    `$1${nextVersion}$3`
  );
  fs.writeFileSync(filePath, updated, 'utf-8');
}

function updateChangelog(sectionMarkdown) {
  const filePath = path.join(ROOT, 'CHANGELOG.md');
  const defaultHeader =
    '# Changelog\n\nAll notable changes to Accord are documented in this file.\nVersions follow [Semantic Versioning](https://semver.org/) and are generated automatically from [Conventional Commits](https://www.conventionalcommits.org/).\n';

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, `${defaultHeader}\n${sectionMarkdown}\n`, 'utf-8');
    return;
  }

  const existing = fs.readFileSync(filePath, 'utf-8');
  const firstReleaseIdx = existing.search(/^##\s+\[/m);
  if (firstReleaseIdx === -1) {
    fs.writeFileSync(
      filePath,
      `${existing.trimEnd()}\n\n${sectionMarkdown}\n`,
      'utf-8'
    );
    return;
  }

  const prefix = existing.slice(0, firstReleaseIdx).trimEnd();
  const rest = existing.slice(firstReleaseIdx);
  fs.writeFileSync(filePath, `${prefix}\n\n${sectionMarkdown}\n\n${rest}`, 'utf-8');
}

function writeGitHubOutputs(outputs) {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (!outputPath) return;
  const lines = Object.entries(outputs).map(([k, v]) => `${k}=${v}`);
  fs.appendFileSync(outputPath, `${lines.join('\n')}\n`, 'utf-8');
}

// Main execution
const latestTag = getLatestTag();
const current = getCurrentVersion(latestTag);
const currentVersionStr = `${current.major}.${current.minor}.${current.patch}`;
const commits = getCommitsSince(latestTag);

const parsedCommits = [];
const nonConventionalCommits = [];
for (const commit of commits) {
  const parsed = parseConventionalCommit(commit);
  if (parsed) {
    parsedCommits.push(parsed);
  } else {
    nonConventionalCommits.push(commit);
  }
}

const bump = determineBump(parsedCommits, commits);

if (!bump) {
  console.log(
    `No unreleased commits since ${latestTag ?? 'initial commit'} (current: v${currentVersionStr}).`
  );
  writeGitHubOutputs({
    released: 'false',
    version: currentVersionStr,
    tag: `v${currentVersionStr}`,
    bump: 'none',
  });
  process.exit(0);
}

const nextVersion = applyBump(current, bump);
const nextTag = `v${nextVersion}`;
const { sectionMarkdown, body } = buildReleaseNotes(
  nextVersion,
  parsedCommits,
  nonConventionalCommits
);

console.log(`Semantic release: v${currentVersionStr} -> ${nextTag} (${bump} bump)`);
console.log(
  `Processed ${parsedCommits.length} conventional commit(s) and ${nonConventionalCommits.length} other commit(s).`
);

if (DRY_RUN) {
  console.log('\n--- Dry-Run Changelog Preview ---\n');
  console.log(sectionMarkdown);
  process.exit(0);
}

updatePackageJson(nextVersion);
updateTauriConf(nextVersion);
updateCargoToml(nextVersion);
updateChangelog(sectionMarkdown);
fs.writeFileSync(path.join(ROOT, 'release-notes.md'), `${body}\n`, 'utf-8');

writeGitHubOutputs({
  released: 'true',
  version: nextVersion,
  tag: nextTag,
  bump,
});
