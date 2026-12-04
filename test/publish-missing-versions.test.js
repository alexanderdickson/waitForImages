var publishing = require('../scripts/publish-missing-versions');

var current = {
    title: 'waitForImages jQuery Plugin',
    name: 'jquery.waitforimages',
    version: '2.4.0',
    author: { name: 'Alex Dickson' },
    homepage: 'https://github.com/alexanderdickson/waitForImages',
    bugs: { url: 'https://github.com/alexanderdickson/waitForImages/issues' },
    repository: { type: 'git', url: 'https://github.com/alexanderdickson/waitForImages' },
    license: 'MIT',
    scripts: { prepublishOnly: 'npm test' },
    devDependencies: { jest: '^30.0.0' }
};

describe('Finding the versions missing from npm', function () {

    test('lists tags that are not published, oldest first', function () {
        expect(publishing.missingVersions(
            ['2.4.0', '1.10.0', '2.3.0', '1.9.0', '2.2.0'],
            ['2.2.0', '2.4.0']
        )).toEqual(['1.9.0', '1.10.0', '2.3.0']);
    });

    test('ignores tags that are not version numbers', function () {
        expect(publishing.missingVersions(
            ['v2.5.0', 'latest', '2.5.0-beta.1', '2.5.0'],
            []
        )).toEqual(['2.5.0']);
    });

    test('finds nothing when everything is published', function () {
        expect(publishing.missingVersions(['2.2.0', '2.4.0'], ['2.2.0', '2.4.0'])).toEqual([]);
    });

});

describe('The package.json for an old version', function () {

    var modernLayout = [
        '.travis.yml',
        'Gruntfile.js',
        'LICENSE-MIT',
        'README.md',
        'dist/jquery.waitforimages.js',
        'dist/jquery.waitforimages.min.js',
        'libs/jquery/jquery.js',
        'package.json',
        'src/jquery.waitforimages.js',
        'test/waitforimages.html'
    ];

    test('uses the tag as the version, whatever the current version is', function () {
        expect(publishing.packageJsonFor('2.3.0', modernLayout, current).version).toBe('2.3.0');
    });

    test('keeps the project details', function () {
        var result = publishing.packageJsonFor('2.3.0', modernLayout, current);

        expect(result.name).toBe('jquery.waitforimages');
        expect(result.license).toBe('MIT');
        expect(result.repository).toEqual(current.repository);
    });

    test('points main at the built file when there is one', function () {
        expect(publishing.packageJsonFor('2.3.0', modernLayout, current).main)
            .toBe('./dist/jquery.waitforimages.js');
    });

    test('points main at the single file of the earliest releases', function () {
        var files = ['.gitignore', 'README.md', 'jquery.waitforimages.js'];
        var result = publishing.packageJsonFor('1.3.0', files, current);

        expect(result.main).toBe('./jquery.waitforimages.js');
        expect(result.files).toEqual(['README.md', 'jquery.waitforimages.js']);
    });

    test('only publishes the plugin, the README and the license', function () {
        expect(publishing.packageJsonFor('2.3.0', modernLayout, current).files).toEqual([
            'LICENSE-MIT',
            'README.md',
            'dist/jquery.waitforimages.js',
            'dist/jquery.waitforimages.min.js',
            'src/jquery.waitforimages.js'
        ]);
    });

    test('leaves out scripts and dependencies, so nothing runs on publish', function () {
        var result = publishing.packageJsonFor('2.3.0', modernLayout, current);

        expect(result.scripts).toBeUndefined();
        expect(result.devDependencies).toBeUndefined();
    });

    test('refuses a tag that has no plugin file', function () {
        expect(function () {
            publishing.packageJsonFor('0.0.1', ['README.md'], current);
        }).toThrow('No plugin file found in 0.0.1.');
    });

});
