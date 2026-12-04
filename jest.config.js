// The suite runs once per supported jQuery major version. `jquery-3` is an
// npm alias for the latest jQuery 3 release.
module.exports = {
    projects: [
        {
            displayName: 'jQuery 4',
            testEnvironment: 'jsdom'
        },
        {
            displayName: 'jQuery 3',
            testEnvironment: 'jsdom',
            moduleNameMapper: {
                '^jquery$': 'jquery-3'
            }
        }
    ]
};
