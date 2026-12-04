// The jQuery plugin's tests run once per supported jQuery major version.
// `jquery-3` is an npm alias for the latest jQuery 3 release.
//
// The core's tests run in a project where loading jQuery throws, to prove the
// core works without it.
const coreTests = ['<rootDir>/test/waitforimages.test.js'];

module.exports = {
    projects: [
        {
            displayName: 'no jQuery',
            testEnvironment: 'jsdom',
            testMatch: coreTests,
            moduleNameMapper: {
                '^jquery$': '<rootDir>/test/helpers/no-jquery.js'
            }
        },
        {
            displayName: 'jQuery 4',
            testEnvironment: 'jsdom',
            testPathIgnorePatterns: ['/node_modules/'].concat(coreTests)
        },
        {
            displayName: 'jQuery 3',
            testEnvironment: 'jsdom',
            testPathIgnorePatterns: ['/node_modules/'].concat(coreTests),
            moduleNameMapper: {
                '^jquery$': 'jquery-3'
            }
        }
    ]
};
