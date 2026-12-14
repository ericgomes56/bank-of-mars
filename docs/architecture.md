# Architecture

A single Node.js 24 service serves a compiled React application, handles authenticated JSON requests and calls upstream AI providers. Vite builds the browser bundle. Provider credentials exist only in the server environment. Provider base URLs are operator configuration. Session cookies contain random opaque identifiers, expire after eight hours and require HTTPS. A restart signs users out.

The installation represents one shared synthetic customer. Guest and authenticated sessions see the same funds, profile and card. Guest sessions can change demo banking data. Only password-authenticated members can use live inference. Only administrators can change model policy, inspect historical metadata or restore the seeded workspace.

Money uses integer cents. A transfer locks the workspace, checks funds, records balanced entries and commits once. Replay a transfer using the same request ID and amount to get the same result. Compose uses PostgreSQL over a local Unix socket. Kubernetes defaults to SQLite on a persistent volume. Supply DATABASE_URL through the application Secret to use an existing PostgreSQL instance. Use a single replica because sessions live in process memory.

The provider layer handles discovery, request serialization and response normalization. No assistant tools can execute banking actions. The application returns request evidence to the current session and retains up to 100 redacted metadata records. Free-text prompts and provider response bodies are excluded from persistent history. Credentials, headers and raw provider error bodies are excluded from request logs.
