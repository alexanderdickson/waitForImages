// Builds `dist/` from `src/`. For each of the two builds it writes a readable
// file with the release banner, and a minified version.
//
// - `waitforimages.js` is the core, which doesn't need jQuery.
// - `jquery.waitforimages.js` is the jQuery plugin with the core included, so
//   it still works as a single `script` element after jQuery.
//
// Usage: node scripts/build.js [output directory]

const fs = require('fs');
const path = require('path');
const { minify } = require('terser');

const root = path.join(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));

const builds = [
    { name: 'waitforimages', title: 'waitForImages' },
    { name: pkg.name, title: pkg.title }
];

function pad(number) {
    return String(number).padStart(2, '0');
}

function formatDate(date) {
    return [
        date.getFullYear(),
        pad(date.getMonth() + 1),
        pad(date.getDate())
    ].join('-');
}

function banners(title, date) {
    const today = formatDate(date);

    return {
        full: '/*! ' + title + ' - v' + pkg.version + ' - ' + today + '\n' +
            '* ' + pkg.homepage + '\n' +
            '* Copyright (c) ' + date.getFullYear() + ' ' + pkg.author.name + ';' +
            ' Licensed ' + pkg.license + ' */\n',
        minified: '/*! ' + title + ' ' + today + ' */\n'
    };
}

function readSource(name) {
    return fs.readFileSync(path.join(root, 'src', name + '.js'), 'utf8');
}

function indent(source) {
    return source.replace(/^(?=.)/gm, '    ');
}

// Wraps a source file so that its module wrapper takes the CommonJS route,
// and evaluates to what it exports.
function asModule(source) {
    return '(function () {\n' +
        '    var module = { exports: {} };\n' +
        '    var exports = module.exports;\n' +
        '    var define;\n' +
        indent(source.trim()) + '\n' +
        '    return module.exports;\n' +
        '}())';
}

// The jQuery plugin and the core in one file, depending only on jQuery.
function bundlePlugin() {
    return ';(function (factory) {\n' +
        '    if (typeof define === \'function\' && define.amd) {\n' +
        '        // AMD. Register as an anonymous module.\n' +
        '        define([\'jquery\'], factory);\n' +
        '    } else if (typeof exports === \'object\') {\n' +
        '        // CommonJS / nodejs module\n' +
        '        module.exports = factory(require(\'jquery\'));\n' +
        '    } else {\n' +
        '        // Browser globals\n' +
        '        factory(jQuery);\n' +
        '    }\n' +
        '}(function (jQuery) {\n' +
        '    var core = ' + indent(asModule(readSource('waitforimages'))).trim() + ';\n' +
        '\n' +
        '    var require = function (id) {\n' +
        '        return id === \'jquery\' ? jQuery : core;\n' +
        '    };\n' +
        '\n' +
        '    return ' + indent(asModule(readSource(pkg.name))).trim() + ';\n' +
        '}));\n';
}

function sourceFor(name) {
    return name === pkg.name ? bundlePlugin() : readSource(name);
}

async function build(outputDirectory, date) {
    const files = {};

    fs.mkdirSync(outputDirectory, { recursive: true });

    for (const { name, title } of builds) {
        const source = sourceFor(name);
        const banner = banners(title, date || new Date());
        const minified = await minify(source, {
            compress: true,
            mangle: true
        });

        files[name] = {
            full: path.join(outputDirectory, name + '.js'),
            minified: path.join(outputDirectory, name + '.min.js')
        };

        fs.writeFileSync(files[name].full, banner.full + source);
        fs.writeFileSync(files[name].minified, banner.minified + minified.code);
    }

    return files;
}

module.exports = { build, banners, formatDate };

if (require.main === module) {
    build(path.resolve(process.argv[2] || path.join(root, 'dist')))
        .then(function (files) {
            Object.values(files).forEach(function (pair) {
                Object.values(pair).forEach(function (file) {
                    console.log('Wrote ' + path.relative(root, file));
                });
            });
        })
        .catch(function (error) {
            console.error(error);
            process.exitCode = 1;
        });
}
