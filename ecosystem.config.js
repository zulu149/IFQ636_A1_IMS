// pm2 process file for the API on each EC2 server.
// The deploy job in .github/workflows/ci.yml copies it to /home/ubuntu/ims-a2 and runs
// `pm2 startOrReload ecosystem.config.js`.
const path = require('path');

module.exports = {
    apps: [
        {
            // Named apart from any Assignment 1 process on the same server.
            name: 'ims-a2-api',
            cwd: path.join(__dirname, 'backend'),
            script: 'server.js',
            // One worker per vCPU. `pm2 reload` replaces them one at a time, so a
            // deployment does not drop requests.
            exec_mode: 'cluster',
            instances: 'max',
            env: { NODE_ENV: 'production' },
            // Keep the GitHub Actions runner's own variables out of the app.
            filter_env: ['GITHUB_', 'RUNNER_', 'ACTIONS_', 'INPUT_'],
        },
    ],
};
