import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const directories = [
    'site/',
    'src/',
    'tests/apps/',
    'tests/site/',
];

const files = new Set([
    '.github/workflows/site.yml',
    'CHANGELOG.md',
    'DOCUMENTATION.md',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'scripts/build.js',
    'scripts/directives.mjs',
    'scripts/site-changes.mjs',
    'tests/site-content.test.js',
    'tsconfig.json',
]);

function packageNeedsSiteBuild(before, after) {
    for (const field of [
        'dependencies',
        'devDependencies',
        'exports',
        'imports',
        'main',
        'module',
        'optionalDependencies',
        'overrides',
        'packageManager',
        'peerDependencies',
        'pnpm',
        'sideEffects',
        'type',
        'types',
        'version',
    ]) {
        if (JSON.stringify(before[field]) !== JSON.stringify(after[field])) return true;
    }
    for (const script of ['build', 'site:prepare', 'site:build', 'site:dev', 'site:preview', 'test:site']) {
        if (before.scripts?.[script] !== after.scripts?.[script]) return true;
    }
    return false;
}

export function needsSiteBuild(paths, packages) {
    const packageChanged = paths.includes('package.json') &&
        (!packages || packageNeedsSiteBuild(packages.before, packages.after));
    return paths.some(path =>
        files.has(path) ||
        directories.some(directory => path.startsWith(directory)) ||
        /^vite\.config\./.test(path)) || packageChanged;
}

function changedPaths(base, head) {
    return execFileSync('git', ['diff', '--name-only', '--diff-filter=ACMRD', base, head], {
        encoding: 'utf8',
    }).trim().split('\n').filter(Boolean);
}

function packageAt(ref) {
    return JSON.parse(execFileSync('git', ['show', `${ref}:package.json`], { encoding: 'utf8' }));
}

const invokedDirectly = process.argv[1] &&
    resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
    const [base, head] = process.argv.slice(2);
    if (!base || !head)
        throw new Error('Usage: node scripts/site-changes.mjs <base> <head>');
    if (/^0+$/.test(base)) {
        console.log('site_changed=true');
    } else {
        const paths = changedPaths(base, head);
        const packages = paths.includes('package.json') ? {
            before: packageAt(base),
            after: packageAt(head),
        } : undefined;
        const siteChanged = needsSiteBuild(paths, packages);
        console.error(siteChanged
            ? `Site validation required for:\n${paths.filter(path => needsSiteBuild([path])).join('\n')}`
            : 'No site-relevant files changed; website validation is skipped.');
        console.log(`site_changed=${siteChanged}`);
    }
}
