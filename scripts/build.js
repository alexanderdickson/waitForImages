// Builds `dist/` from `src/`: a copy of the source with the release banner,
// and a minified version.
//
// Usage: node scripts/build.js [output directory]

const fs = require('fs');
const path = require('path');
const { minify } = require('terser');

const root = path.join(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));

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

function banners(date) {
    const today = formatDate(date);

    return {
        full: '/*! ' + pkg.title + ' - v' + pkg.version + ' - ' + today + '\n' +
            '* ' + pkg.homepage + '\n' +
            '* Copyright (c) ' + date.getFullYear() + ' ' + pkg.author.name + ';' +
            ' Licensed ' + pkg.license + ' */\n',
        minified: '/*! ' + pkg.title + ' ' + today + ' */\n'
    };
}

async function build(outputDirectory, date) {
    const source = fs.readFileSync(
        path.join(root, 'src', pkg.name + '.js'),
        'utf8'
    );
    const banner = banners(date || new Date());
    const minified = await minify(source, {
        compress: true,
        mangle: true
    });

    fs.mkdirSync(outputDirectory, { recursive: true });

    const files = {
        full: path.join(outputDirectory, pkg.name + '.js'),
        minified: path.join(outputDirectory, pkg.name + '.min.js')
    };

    fs.writeFileSync(files.full, banner.full + source);
    fs.writeFileSync(files.minified, banner.minified + minified.code);

    return files;
}

module.exports = { build, banners, formatDate };

if (require.main === module) {
    build(path.resolve(process.argv[2] || path.join(root, 'dist')))
        .then(function (files) {
            Object.values(files).forEach(function (file) {
                console.log('Wrote ' + path.relative(root, file));
            });
        })
        .catch(function (error) {
            console.error(error);
            process.exitCode = 1;
        });
}
