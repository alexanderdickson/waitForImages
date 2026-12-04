// Publishes to npm the tagged releases that were never published there.
//
// For each git tag that is a version number and isn't on npm, this exports
// the tag's files to a temporary directory, writes a package.json for that
// version, and runs `npm publish` under the `legacy` dist-tag so `latest`
// doesn't move.
//
// By default nothing is published: npm runs with `--dry-run` and prints what
// it would upload.
//
// Usage:
//   node scripts/publish-missing-versions.js              Dry run, every missing version.
//   node scripts/publish-missing-versions.js 1.6.4 2.3.0  Dry run, only these versions.
//   node scripts/publish-missing-versions.js --publish    Publish for real.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const DIST_TAG = 'legacy';
const VERSION = /^\d+\.\d+\.\d+$/;

function compareVersions(a, b) {
    const left = a.split('.').map(Number);
    const right = b.split('.').map(Number);

    for (let i = 0; i < 3; i++) {
        if (left[i] !== right[i]) {
            return left[i] - right[i];
        }
    }

    return 0;
}

// The version tags that aren't published, oldest first.
function missingVersions(tags, published) {
    return tags
        .filter(function (tag) {
            return VERSION.test(tag) && !published.includes(tag);
        })
        .sort(compareVersions);
}

// The file a tag's package should point to as `main`.
function mainFile(name, files) {
    return [
        'dist/' + name + '.js',
        'src/' + name + '.js',
        name + '.js'
    ].find(function (candidate) {
        return files.includes(candidate);
    });
}

// The package.json to publish a tag with.
//
// The tags' own package.json files can't be used as they are: the earliest
// tags don't have one, and a few carry the previous release's version number.
// So this takes the project details from the current package.json, and the
// version and file layout from the tag.
function packageJsonFor(version, files, current) {
    const main = mainFile(current.name, files);

    if (!main) {
        throw new Error('No plugin file found in ' + version + '.');
    }

    const publish = files.filter(function (file) {
        return file === main ||
            /^(dist|src)\//.test(file) ||
            /^(README|LICENSE)/i.test(file);
    });

    return {
        title: current.title,
        name: current.name,
        version: version,
        description: 'Provides callbacks for image loading events',
        main: './' + main,
        author: current.author,
        homepage: current.homepage,
        bugs: current.bugs,
        repository: current.repository,
        license: current.license,
        files: publish
    };
}

function git(args, options) {
    return execFileSync('git', args, Object.assign({ cwd: root }, options));
}

function npm(args, options) {
    return execFileSync('npm', args, Object.assign({ cwd: root }, options));
}

function listTags() {
    return git(['tag']).toString().split('\n').filter(Boolean);
}

function listPublished(name) {
    const versions = JSON.parse(npm(['view', name, 'versions', '--json']).toString());

    // npm prints a bare string when there is only one version.
    return [].concat(versions);
}

function listFiles(tag) {
    return git(['ls-tree', '-r', '--name-only', tag]).toString().split('\n').filter(Boolean);
}

// Exports a tag's files into a new temporary directory, with the
// package.json to publish it with.
function prepare(version, current) {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), current.name + '-' + version + '-'));
    const archive = git(['archive', '--format=tar', version], { maxBuffer: 1024 * 1024 * 64 });

    execFileSync('tar', ['-x', '-C', directory], { input: archive });

    fs.writeFileSync(
        path.join(directory, 'package.json'),
        JSON.stringify(packageJsonFor(version, listFiles(version), current), null, 2) + '\n'
    );

    return directory;
}

function main(args) {
    const publish = args.includes('--publish');
    const only = args.filter(function (arg) {
        return VERSION.test(arg);
    });
    const current = require(path.join(root, 'package.json'));

    let versions = missingVersions(listTags(), listPublished(current.name));

    if (only.length) {
        versions = versions.filter(function (version) {
            return only.includes(version);
        });
    }

    if (!versions.length) {
        console.log('Nothing to publish: every tagged version asked for is on npm.');
        return;
    }

    console.log(
        (publish ? 'Publishing' : 'Dry run for') + ' ' + versions.length +
        ' version(s) under the "' + DIST_TAG + '" dist-tag: ' + versions.join(', ')
    );

    versions.forEach(function (version) {
        const directory = prepare(version, current);

        try {
            console.log('\n== ' + version);
            npm(
                ['publish', '--tag', DIST_TAG].concat(publish ? [] : ['--dry-run']),
                { cwd: directory, stdio: 'inherit' }
            );
        } finally {
            fs.rmSync(directory, { recursive: true, force: true });
        }
    });

    if (!publish) {
        console.log('\nNothing was published. Run again with --publish to publish.');
    }
}

module.exports = { compareVersions, missingVersions, mainFile, packageJsonFor };

if (require.main === module) {
    main(process.argv.slice(2));
}
