# Deploying IMS to AWS (Assignment 2)

This guide takes IMS from GitHub to two EC2 servers behind an Application Load Balancer (ALB), then load-tests it. Each part ends with the screenshots it produces for the assignment.

```
                         ┌─► EC2 ims-web-1 (AZ a) ─┐   nginx :80 ─┬─ /      → React build  (/var/www/ims-a2)
Your browser / ab ─► ALB ┤                         ├─             └─ /api/* → pm2 "ims-a2-api" :5002 ─► MongoDB Atlas
 (authorised IPs)        └─► EC2 ims-web-2 (AZ b) ─┘

git push main ─► GitHub Actions "CI/CD":  Test (GitHub-hosted) ─► Deploy to ims-web-1 ─► Deploy to ims-web-2
                                                                  (self-hosted runner on each server)
```

**What is in the repository**

| File | Purpose |
|---|---|
| `.github/workflows/ci.yml` | **Test** job: backend unit tests, API load check, frontend build. **Deploy** job: runs on each server in turn and starts the new release with pm2 |
| `deploy/setup-ec2.sh` | One-time server setup: nginx, Node.js, pm2 and the GitHub Actions runner |
| `deploy/nginx/ims.conf` | nginx site: serves the React build and forwards `/api` to the API |
| `ecosystem.config.js` | pm2 settings for the API (`ims-a2-api`, one worker per vCPU) |
| `backend/controllers/healthController.js` | `GET /api/health`: the ALB health check. It reports which instance answered and returns 503 if MongoDB is unreachable |

**Kept apart from Assignment 1.** On each server this project lives in its own folders (`~/ims-a2`, `/var/www/ims-a2`), uses its own runner (`~/actions-runner-ims-a2`), pm2 process (`ims-a2-api`) and API port (5002). An Assignment 1 project on the same server stays as it is.

Before you start, merge the branch with these files into `main`. The servers download the setup script from `main`, and only `main` deploys.

Use one AWS region for everything.

---

## Part 1: CI/CD to EC2

### 1. GitHub settings

1. **Settings → Secrets and variables → Actions → New repository secret.** Add:
   - `MONGO_URI`: the Atlas connection string from `backend/.env`
   - `JWT_SECRET`: the JWT secret from `backend/.env`

   The deploy job writes these into `.env` on both servers. Both servers must use the same `JWT_SECRET`. Otherwise a user who logs in on one server is rejected by the other.
2. **Settings → Actions → General → Approval for running fork pull request workflows → "Require approval for all external contributors".** The repository is public and the servers run its workflows, so this stops a stranger's pull request from running code on them.

### 2. Security groups

HTTP must not be open to the whole internet. The intended setup:

| Security group | Inbound rules | Used by |
|---|---|---|
| ALB group (e.g. `ims-alb-sg`) | HTTP 80 from **authorised IPs only**: yours, teammates', markers' (each as `x.x.x.x/32`) | the load balancer |
| Server group (e.g. `ims-web-sg`) | HTTP 80 from the **ALB group** (pick the security group as the source); HTTP 80 from **My IP**; SSH 22 from **My IP** | both servers |

- The rule "HTTP from the ALB group" lets the ALB's traffic and health checks reach the servers without opening them to anyone else.
- The "HTTP from My IP" rule on the servers is only for the CI/CD screenshots, which must show the server's public IP.
- Leave outbound rules as they are (all). The servers need HTTPS to GitHub and access to Atlas.

**The student account restricts creating and changing security groups.** If you can't add these rules, use the existing security groups as shown in **Module 7, Activity 7.11 (Load balancing and scaling)**. Ask the teaching team if you hit a permission error.

### 3. Servers: two new, or reuse your Assignment 1 server

Use **t3.medium**, the recommended type.

**Option A (simplest): two new instances.** Go to **EC2 → Instances → Launch instances**, once for each:

| Setting | ims-web-1 | ims-web-2 |
|---|---|---|
| AMI | Ubuntu Server 24.04 LTS (64-bit x86) | same |
| Instance type | t3.medium | t3.medium |
| Key pair | yours | same |
| Network settings → Edit → Subnet | a subnet in the first AZ (e.g. `…-2a`) | a subnet in a **different** AZ (e.g. `…-2b`) |
| Auto-assign public IP | Enable | Enable |
| Security group | the server group from step 2 | same |
| Storage | 16 GiB gp3 | same |

The ALB needs targets in at least two Availability Zones.

**Option B: reuse your Assignment 1 server as `ims-web-1`** and launch one new instance as `ims-web-2` (in a different AZ from the A1 server). The setup script leaves the Assignment 1 folder, pm2 processes and runner alone. Port 80 does switch to this project: the script takes nginx's default site off port 80 and keeps its config, so the A1 site stops answering on that server. To switch A1 back on later:

```bash
sudo rm /etc/nginx/sites-enabled/ims-a2
sudo ln -s /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default
sudo systemctl reload nginx
```

### 4. MongoDB Atlas

**Atlas → Network Access → Add IP Address.** Add both servers' public IPv4 addresses. A server's public IP changes whenever you stop and start it, so add the new IP each time.

### 5. Set up each server (once)

1. SSH in: `ssh -i path/to/key.pem ubuntu@<public-ip>`
2. In GitHub go to **Settings → Actions → Runners → New self-hosted runner → Linux**. Copy only the token from the `./config.sh --url … --token XXXX` line. Do not run GitHub's commands, because the script does it. A token lasts one hour, so get a fresh one for each server.
3. Run:
   ```bash
   curl -fsSLO https://raw.githubusercontent.com/zulu149/IFQ636_A1_IMS/main/deploy/setup-ec2.sh
   bash setup-ec2.sh ims-web-1 <token>     # on the second server: ims-web-2 and a new token
   ```
   If the script lists other nginx sites that are still enabled (likely on a reused A1 server), move aside any that serve port 80, as it shows.

When both are done, **Settings → Actions → Runners** shows `ims-web-1` and `ims-web-2` as **Idle**.

### 6. Deploy

If the run started by your merge is still waiting for runners, it carries on by itself once they are online. Otherwise go to **Actions → CI/CD → Run workflow** (branch `main`). Any later push or merge to `main` also deploys. The run goes **Test → Deploy to ims-web-1 → Deploy to ims-web-2**. Pull requests run only the Test job.

Check the result:
- From your computer, open `http://<public-ip-1>/` and `http://<public-ip-2>/` and log in.
- On a server, run `pm2 status`. `ims-a2-api` should be `online` with two rows (one per vCPU on t3.medium). On a reused server, your A1 processes are listed too.

### Screenshots: CI/CD

- [ ] **Workflow YAML:** `.github/workflows/ci.yml` open in GitHub or VS Code.
- [ ] **pm2 status:** the SSH terminal after `pm2 status`.
- [ ] **Test job:** open the run, then the **Test** job, with every step and its tick or cross visible.
- [ ] **Four or more browser screenshots** at `http://<public-ip>/…` with the address bar visible. For example: login page, admin invoice list, invoice detail or new invoice form, customer invoice or payment view, users page, activity log.

---

## Part 2: Load balancer

### 7. Target group

**EC2 → Target groups → Create target group**

- Target type **Instances**, name `ims-tg`, protocol **HTTP**, port **80**, default VPC, protocol version HTTP1
- Health checks: protocol HTTP, path **`/api/health`**. Under **Advanced**: healthy threshold 2, unhealthy threshold 2, timeout 5 s, interval 10 s, success code 200
- **Next.** Select both instances, port 80, **Include as pending below**, then **Create target group**

### 8. Application Load Balancer

**EC2 → Load balancers → Create load balancer → Application Load Balancer**

- Name `ims-alb`, scheme **Internet-facing**, IP address type IPv4
- Network mapping: default VPC, and tick the two AZs your servers are in
- Security groups: the ALB group from step 2 (or the one Activity 7.11 uses)
- Listener **HTTP : 80 → Forward to `ims-tg`**
- **Create**, then wait 2 to 3 minutes until **State = Active**

### 9. Show traffic reaching both servers

Copy the DNS name from the load balancer's **Details** tab. Run these from your own computer, since the ALB only accepts authorised IPs.

- **Browser:** open `http://<ALB-DNS>/api/health` and refresh a few times. `instanceId` and `availabilityZone` change between your two servers. Also open `http://<ALB-DNS>/` and log in. The full app works through the ALB.
- **curl** (Git Bash or WSL):
  ```bash
  ALB=<ALB-DNS>
  for i in $(seq 1 10); do curl -s http://$ALB/api/health; echo; done
  curl -sI http://$ALB/ | grep -i x-served-by   # run it a few times: shows which server sent the page
  ```

### Screenshots: load balancer

- [ ] **EC2 → Instances:** both servers **Running** with 2/2 status checks.
- [ ] **Target groups → `ims-tg` → Targets:** both **healthy**.
- [ ] **Load balancers → `ims-alb`:** State **Active** with the DNS name visible.
- [ ] **Responses from both servers:** the curl loop output, or browser refreshes of `/api/health` showing both instance IDs.

---

## Part 3: Load testing

### 10. Set up CloudWatch before testing

1. **Detailed monitoring** (1-minute data), if your account allows it. For each instance: **Actions → Monitor and troubleshoot → Manage detailed monitoring → Enable**. Without it, EC2 reports CPU as 5-minute averages, so make the heavy test 10 minutes (`-t 600`) for it to show. Turn it off afterwards.
2. **CPU alarm**, which is the "event" the load test triggers: **CloudWatch → Alarms → Create alarm → Select metric → EC2 → Per-Instance Metrics →** `CPUUtilization` for ims-web-1.
   - Statistic Average, period **1 minute** (5 minutes without detailed monitoring), condition **Greater than 10**, 1 out of 1 datapoints
   - Notification: optional (an SNS topic with your email). Otherwise remove it.
   - Name `ims-web-1-high-cpu`. Repeat for ims-web-2.

   An idle t3.medium sits around 1% CPU. If the heavy run never crosses 10%, lower the threshold and run it again.

### 11. Run Apache Benchmark from your computer

The ALB only accepts authorised IPs, so run `ab` from your own machine. AWS CloudShell connects from an AWS address the ALB will refuse.

- **Docker Desktop** (running): prefix each command with `docker run --rm httpd:alpine`, as below.
- **WSL / Ubuntu**: `sudo apt install apache2-utils`, then use the commands without the prefix.

```bash
# Baseline: 2,000 requests, 10 at a time
docker run --rm httpd:alpine ab -n 2000 -c 10 -l http://<ALB-DNS>/api/health

# Higher load: 100 at a time for 3 minutes (-n is only an upper limit; -t sets the duration)
docker run --rm httpd:alpine ab -t 180 -n 1000000 -c 100 -l http://<ALB-DNS>/api/health
```

- `-l` is needed because the two servers return different instance IDs, and so different response lengths. Without it, `ab` counts every length change as a "failed request".
- `/api/health` goes through the ALB, nginx and Node on both servers without writing to the database, so the test measures the web tier.
- From home, network latency to the region limits how fast one machine can send requests. Mention this when you discuss the results.
- Note the start and end times of each run so you can find them on the CloudWatch graph.

### 12. Record and compare

Copy these from each `ab` output:

| Metric (from `ab` output) | Baseline (c=10) | Higher load (c=100) |
|---|---|---|
| Complete requests | | |
| Requests per second | | |
| Time per request (mean): what one user waits | | |
| Time per request (mean, across all concurrent requests) | | |
| Failed requests | | |
| Non-2xx responses (only shown if any) | | |
| 95% of requests served within (ms) | | |

### Screenshots: load testing

- [ ] **Both `ab` runs:** the terminal output, including the summary block.
- [ ] **CloudWatch CPU:** **Metrics → All metrics → EC2 → Per-Instance Metrics →** tick `CPUUtilization` for both servers. On **Graphed metrics** set the period to 1 minute, and pick a time range covering both runs. Both lines rising together also shows the load was shared.
- [ ] **Events:** the alarm's **History** tab showing "OK → In alarm" during the heavy run (and back to OK afterwards).
- [ ] Optional: the `ims-tg` **Monitoring** tab (Request count per target, Target response time).

The written explanation (3 to 5 sentences) should cover:
- **How traffic was distributed:** round robin across both targets, from the curl output and both CPU lines.
- **How increased load was handled:** the change in requests per second, time per request and failed requests.
- **Reliability:** two AZs; a failing health check removes a server; rolling deploys keep one server serving.
- **Cost-effectiveness:** two t3.medium plus the ALB, against what the measured load needed.

---

## Access for teammates and markers

The app doesn't need to be public all the time. Either:
- **Add their IPs** to the ALB group's HTTP rule while they need access, or
- **Use an SSH tunnel** to one server. This needs only SSH access (port 22 from their IP) and the key file:
  ```bash
  ssh -i path/to/key.pem -N -L 8080:localhost:80 ubuntu@<public-ip>
  ```
  Leave it running and open `http://localhost:8080/`. Press Ctrl+C to close it.

## Troubleshooting

| Symptom | Check |
|---|---|
| Deploy job stuck on "Waiting for a runner" | The runner is offline or its label is wrong. On the server: `cd ~/actions-runner-ims-a2 && sudo ./svc.sh status` |
| "/api/health did not return 200" in the deploy log | `pm2 logs ims-a2-api --lines 50` on the server. Usually the server's IP is missing from Atlas Network Access, or `MONGO_URI` is wrong |
| `nginx -t` fails with "duplicate default server" | Another enabled site also claims port 80. `ls /etc/nginx/sites-enabled` and move the other one aside |
| Target **unhealthy** in `ims-tg` | `curl -i http://localhost/api/health` on the server. Check that the server group allows HTTP from the ALB group |
| ALB returns 502 | nginx or the API is down: `sudo systemctl status nginx`, `pm2 status` |
| Browser can't reach the ALB or a server | Your IP has changed or isn't in the security group. Check with `curl ifconfig.me` and update the rule |
| Logged out when moving between servers | Both servers need the same `JWT_SECRET`. It comes from the one GitHub secret, so re-run the workflow |

## Keep costs down

- **Between sessions:** stop both instances. On start, nginx, pm2 (with the API) and the runner all come back by themselves. The public IPs change, so update Atlas Network Access and use the new IPs.
- **When the assignment is done:**
  1. Delete `ims-alb`, then `ims-tg`.
  2. Delete the CloudWatch alarms and turn off detailed monitoring.
  3. Stop or terminate the instances.
  4. Remove the two runners under **Settings → Actions → Runners** if the servers are terminated.
