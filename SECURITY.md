# Security

Use synthetic data exclusively. The application models one shared customer, includes a guest banking mode by default, and has no connection to payment networks. Restrict access at the network boundary for customer workshops. Set ENABLE_DEMO_MODE=false to require password authentication and disable simulated requests.

Use Kubernetes Secrets, managed secret injection or a private local .env file for credentials. Store private keys and credentials outside version control. Rotate provider credentials and restart the app after Secret changes. The frontend receives provider metadata and responses. Persisted history excludes response text and free-form prompts. Administrator access exposes shared synthetic workspace settings and request metadata.

Report vulnerabilities privately to the repository owner through GitHub private vulnerability reporting if enabled. Exclude credentials and customer data from reports.
