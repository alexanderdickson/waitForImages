const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
    {
        ignores: ['dist/', 'node_modules/']
    },
    js.configs.recommended,
    {
        rules: {
            curly: 'error',
            'no-caller': 'error',
            'no-unused-vars': ['error', { args: 'none' }]
        }
    },
    {
        // The plugin itself ships as written, so it stays ES5.
        files: ['src/**/*.js'],
        languageOptions: {
            ecmaVersion: 5,
            sourceType: 'script',
            globals: {
                ...globals.browser,
                Promise: 'readonly',
                jQuery: 'readonly',
                waitForImages: 'readonly',
                define: 'readonly',
                module: 'writable',
                exports: 'readonly',
                require: 'readonly'
            }
        }
    },
    {
        files: ['test/**/*.js'],
        languageOptions: {
            sourceType: 'commonjs',
            globals: {
                ...globals.browser,
                ...globals.node,
                ...globals.jest
            }
        }
    },
    {
        files: ['scripts/**/*.js', '*.config.js'],
        languageOptions: {
            sourceType: 'commonjs',
            globals: globals.node
        }
    }
];
