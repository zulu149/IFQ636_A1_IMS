const path = require('path');

module.exports = {
    apps: [
        {
            name: 'ims-a2-api',
            cwd: path.join(__dirname, 'backend'),
            script: 'server.js',
            exec_mode: 'cluster',
            instances: 'max',
            env: { NODE_ENV: 'production' },
            filter_env: ['GITHUB_', 'RUNNER_', 'ACTIONS_', 'INPUT_'],
        },
    ],
};
