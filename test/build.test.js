var fs = require('fs');
var os = require('os');
var path = require('path');
var $ = require('jquery');
var pkg = require('../package.json');
var build = require('../scripts/build');

describe('Build', function () {

    var outputDirectory;
    var files;

    beforeAll(function () {
        outputDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'waitforimages-'));

        return build.build(outputDirectory, new Date(2020, 0, 2)).then(function (result) {
            files = result;
        });
    });

    afterAll(function () {
        fs.rmSync(outputDirectory, { recursive: true, force: true });
    });

    test('formats dates as yyyy-mm-dd', function () {
        expect(build.formatDate(new Date(2020, 0, 2))).toBe('2020-01-02');
    });

    test('the full build is the source with the release banner', function () {
        var source = fs.readFileSync(
            path.join(__dirname, '..', 'src', 'jquery.waitforimages.js'),
            'utf8'
        );
        var banner =
            '/*! waitForImages jQuery Plugin - v' + pkg.version + ' - 2020-01-02\n' +
            '* https://github.com/alexanderdickson/waitForImages\n' +
            '* Copyright (c) 2020 Alex Dickson; Licensed MIT */\n';

        expect(fs.readFileSync(files.full, 'utf8')).toBe(banner + source);
    });

    test('the minified build has its banner and is smaller', function () {
        var full = fs.readFileSync(files.full, 'utf8');
        var minified = fs.readFileSync(files.minified, 'utf8');

        expect(minified.indexOf('/*! waitForImages jQuery Plugin 2020-01-02 */\n')).toBe(0);
        expect(minified.length).toBeLessThan(full.length / 2);
    });

    test('the minified build registers a working plugin', function (done) {
        var original = $.fn.waitForImages;
        delete $.fn.waitForImages;

        // Run it the way a `script` element would: no module system, with
        // jQuery available as a global.
        new Function('jQuery', fs.readFileSync(files.minified, 'utf8'))($);

        expect(typeof $.fn.waitForImages).toBe('function');
        expect($.fn.waitForImages).not.toBe(original);

        $('<div />').waitForImages(function () {
            $.fn.waitForImages = original;
            done();
        });
    });

});
