const os = require('os');

const IMDS = 'http://169.254.169.254/latest';
const TIMEOUT_MS = 1000;

// Reads one value from the EC2 instance metadata service (IMDSv2).
const readMetadata = async (path, token) => {
    const res = await fetch(`${IMDS}/meta-data/${path}`, {
        headers: { 'X-aws-ec2-metadata-token': token },
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Metadata ${path} returned ${res.status}`);
    return res.text();
};

// Identifies the server answering requests: the EC2 instance id and availability
// zone on AWS, and only the hostname anywhere else (local machine, CI).
const lookup = async () => {
    const info = { instanceId: null, availabilityZone: null, host: os.hostname() };
    try {
        const tokenRes = await fetch(`${IMDS}/api/token`, {
            method: 'PUT',
            headers: { 'X-aws-ec2-metadata-token-ttl-seconds': '60' },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!tokenRes.ok) throw new Error(`Metadata token returned ${tokenRes.status}`);
        const token = await tokenRes.text();
        info.instanceId = await readMetadata('instance-id', token);
        info.availabilityZone = await readMetadata('placement/availability-zone', token);
    } catch {
        // Not on EC2, or metadata is turned off: the hostname is enough.
    }
    return info;
};

let cached;

// The answer cannot change while the process runs, so it is looked up once.
const get = () => {
    cached = cached || lookup();
    return cached;
};

module.exports = { get, lookup };
