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

    test('the core build is the source with the release banner', function () {
        var source = fs.readFileSync(
            path.join(__dirname, '..', 'src', 'waitforimages.js'),
            'utf8'
        );
        var banner =
            '/*! waitForImages - v' + pkg.version + ' - 2020-01-02\n' +
            '* https://github.com/alexanderdickson/waitForImages\n' +
            '* Copyright (c) 2020 Alex Dickson; Licensed MIT */\n';

        expect(fs.readFileSync(files.waitforimages.full, 'utf8')).toBe(banner + source);
    });

    test('the plugin build has the release banner', function () {
        var banner =
            '/*! waitForImages jQuery Plugin - v' + pkg.version + ' - 2020-01-02\n' +
            '* https://github.com/alexanderdickson/waitForImages\n' +
            '* Copyright (c) 2020 Alex Dickson; Licensed MIT */\n';

        expect(fs.readFileSync(files[pkg.name].full, 'utf8').indexOf(banner)).toBe(0);
    });

    test('the minified builds have their banners and are smaller', function () {
        var titles = {
            'waitforimages': 'waitForImages',
            'jquery.waitforimages': 'waitForImages jQuery Plugin'
        };

        Object.keys(titles).forEach(function (name) {
            var full = fs.readFileSync(files[name].full, 'utf8');
            var minified = fs.readFileSync(files[name].minified, 'utf8');

            expect(minified.indexOf('/*! ' + titles[name] + ' 2020-01-02 */\n')).toBe(0);
            expect(minified.length).toBeLessThan(full.length / 2);
        });
    });

    // Runs a built file the way a `script` element would: no module system,
    // with only the given globals available.
    var runAsScript = function (file, globals) {
        var names = Object.keys(globals);
        var values = names.map(function (name) {
            return globals[name];
        });

        Function.apply(null, names.concat(fs.readFileSync(file, 'utf8')))
            .apply(globals.self, values);
    };

    ['full', 'minified'].forEach(function (kind) {

        test('the ' + kind + ' plugin build works with only jQuery loaded', function (done) {
            var original = $.fn.waitForImages;
            delete $.fn.waitForImages;

            runAsScript(files[pkg.name][kind], { jQuery: $ });

            expect(typeof $.fn.waitForImages).toBe('function');
            expect($.fn.waitForImages).not.toBe(original);

            $('<div />').waitForImages(function () {
                $.fn.waitForImages = original;
                done();
            });
        });

        test('the ' + kind + ' plugin build works as a CommonJS module', function () {
            var module = { exports: {} };
            var required = [];

            runAsScript(files[pkg.name][kind], {
                module: module,
                exports: module.exports,
                require: function (id) {
                    required.push(id);
                    return $;
                }
            });

            expect(required).toEqual(['jquery']);
        });

        test('the ' + kind + ' core build sets a global and needs no jQuery', function () {
            var self = {};

            runAsScript(files.waitforimages[kind], { self: self });

            expect(typeof self.waitForImages).toBe('function');

            return self.waitForImages(document.createElement('div')).then(function (results) {
                expect(results).toEqual([]);
            });
        });

    });

});
