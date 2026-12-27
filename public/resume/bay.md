# Tara \X/ Void

Hayward, CA (San Francisco Bay Area) - open to onsite / hybrid

Platform engineer focused on developer experience and developer joy, building guardrails for coding agents and LLM products that stay out of the way: sandboxed agents, LLM cost telemetry and shared CI gates. 15 years across product security, threat intelligence and production operations at Datadog, Salesforce, Yahoo, Tile and MITRE. Founder of RavenFlight, an agent-native conversion platform.

## Highlights

- LLM infrastructure: Every LLM call goes through one boundary that tags customer, feature and request for cost telemetry and provider fallback (edge serverless API).
- Agent guardrails: Containerized agent sandboxes with scoped permissions, spend controls, local hooks and a test-first loop; agent guidance (CLAUDE.md, REVIEW.md) in every repo.
- Agentic development: Brought Claude and GitHub Copilot into the product teams' workflow and used them to build Python CLI tools and GitLab CI pipelines that streamlined release management.
- CI/CD: Agent-written changes go through the same hooks and CI gates as human ones, via shared open-source workflows (voidflow).
- Platform: Self-hosted scale-to-zero GitHub runners via ARC on k3s with Flux GitOps, SOPS-encrypted secrets, network isolation and signed digest-pinned images.

## Education

University of Nebraska at Omaha - B.S. Computer Science, Minor in Psychology, magna cum laude

## Core Skills

- DevEx & CI/CD: GitHub Actions / GitLab CI (self-hosted runners), Python CLI tooling, release automation
- Platform & Infrastructure: Kubernetes (EKS, AKS, self-hosted), Helm, Docker, Terraform / OpenTofu, Ansible
- Cloud: AWS, Azure, GCP, Cloudflare, serverless, hybrid / on-prem, regulated / classified environments
- Agentic Development: Claude / Copilot with sandboxing, human-in-the-loop, cost containment
- DevSecOps & Supply Chain: review gates, release attestation, policy-as-code, secret scanning, CodeQL / Semgrep / Snyk
- Secrets & Identity: HashiCorp Vault, AWS KMS, Azure Key Vault
- Languages: Python, TypeScript / JavaScript, Ruby, Bash / Shell, SQL, Go
- Data Engineering: Postgres / SQL, high-scale processing pipelines

## Experience

### RavenFlight Industries, LLC

Apr 2026 - present, Hayward, CA (San Francisco Bay Area)
Founder & Principal Engineer (Platform, DevEx, Security)

- Built and open-sourced voidflow, shared CI/CD workflows with security, accessibility, performance and license gates as code, running 5 production sites.
- Built RavenFlight, an agent-native conversion platform that tests a business's conversion surface the way customers and their AI agents use it and ranks fixes by impact, with sandboxed model calls, cost telemetry, cross-model review, human gating and provider fallback.
- Run coding agents in capability tiers with guardrails as code (rookery): read-only agents in an OS sandbox, a safe-git allowlist, per-tier spend limits and dispatch that issue text cannot steer.
- Self-hosted scale-to-zero GitHub runners via ARC on k3s with Flux GitOps, SOPS-encrypted secrets, network isolation and signed digest-pinned images.

### Lindsay Corporation

Jan 2025 - Apr 2026, Omaha, NE
Senior DevOps Engineer

- Ran platform and DevOps for 7 product teams (about 30 developers) shipping business-critical, revenue-generating web, API and mobile apps on Azure (.NET, C#, Android, iOS).
- Cut staging builds from 6 hours to 20 minutes for a fresh branch, and 5 minutes to rebuild, with Docker layer caching and synthetic data.
- Cut production outages with deploy gates: pre-deploy validation, post-deploy smoke tests and automatic rollback.
- Owned GitLab CI/CD end to end, with Terraform, Ansible and Kubernetes running Windows and Linux containers.
- Streamlined release management with Python CLI tools and GitLab CI release pipelines, built with Claude and GitHub Copilot.

### Datadog, Inc

Jan 2022 - May 2024, San Francisco Bay Area
Senior Security Engineer (Product Security)

- Shipped a secure-by-default Go routing middleware library that blocks SSRF, adopted by Synthetics, the product that makes requests to customer-supplied URLs.
- Fixed whole classes of Postgres security issues at the source through internal Bazel, Terraform and Mako config, instead of one finding at a time.
- Contributed code directly to the Infrastructure Monitoring and Database Monitoring products.
- Reviewed authentication, database security and privacy designs for product and infrastructure teams, and contributed to the internal security research team.

### Salesforce, Inc

Feb 2019 - Jan 2022, San Francisco Bay Area
Senior Security Engineer (Threat Intelligence)

- Built and operated internal threat intelligence platform on AWS with Python, Kafka, Redis, Celery / RabbitMQ, DynamoDB and Lambda.
- Handled abuse mitigation across verticals and internal security response for product teams (CRM, Heroku, Slack).

### Yahoo / Verizon Media

Jan 2018 - Nov 2018, San Francisco Bay Area
Senior Security Engineer (Advanced Threats)

- Operated threat detection and abuse mitigation platform on AWS with Python, Django, Redis, Celery / RabbitMQ, Postgres, and Hadoop.
- Investigated and mitigated nation-state (APT) and e-crime attacks, platform abuse and account takeover; shared intelligence with vetted trust groups.

### Tile, Inc

Oct 2016 - Jan 2018, San Francisco Bay Area
Director of Security

- Led product security across mobile, cloud and embedded hardware: threat modeling, pentesting, bug bounty and threat intelligence.
- Ran the internal endpoint security and threat detection / response program.
- Implemented secrets management with HashiCorp Vault.

### MITRE Corporation

Mar 2014 - Jan 2016, McLean, VA
Senior Security Engineer (Threat Intelligence, Counter-Espionage)

- Detection engineering, incident response, malware sandboxing, and network security (C/C++, Python, Ruby, Docker, MongoDB, Cassandra, Zeek (Bro), Snort).
- Contributed to STIX, the threat-intelligence sharing format, and wrote mitigations and threat models for MITRE ATT&CK.
- Published security research in IEEE and Springer, plus classified work not listed here.

### iSIGHT Partners

May 2013 - Mar 2014, Chantilly, VA
Technical Intelligence Analyst (E-crime, Counter-Espionage, APT)

- Investigated e-crime and nation-state cyberattacks and built the investigation and forensics tooling (Python, API integrations, Splunk); published threat intelligence for Fortune 50 and US government customers.

### MITRE Corporation

Dec 2010 - May 2013, McLean, VA
Security Engineer (Security Operations, Counter-Espionage)

- Built enterprise-scale detection and incident-response tools in Python and C/C++; led e-crime, nation-state (APT) and insider-threat investigations.
- Wrote and taught courses on malware analysis, cryptography and reverse engineering; advised senior US government leadership. Held a TS/SCI clearance.

## Open Source

- voidflow (github.com/taraxvoid/voidflow): Secure-by-default CI/CD with drift checking and release gating
- rookery (github.com/taraxvoid/rookery): Tiered coding-agent personas with policy-as-code sandboxing and cost containment
- voidbox (github.com/taraxvoid/voidbox): Agentic development sandbox with strict network constraints and human-in-the-loop gates
- voidsite (github.com/taraxvoid/voidsite): Site template with security, a11y and supply-chain gates built in
- trailguide (github.com/taraxvoid/trailguide): Job-search TUI with resume tailoring via (constrained) AI
- 18xx.games (Ruby, github.com/tobymao/18xx): Top 15 contributor to an online train-company simulator
