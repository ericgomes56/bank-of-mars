# AI configuration

Choose **Explore demo banking** to use simulated models without credentials. For live traffic, set CUSTOMER_PASSWORD or ADMIN_PASSWORD and the provider's settings in the server environment. Sign in as customer or admin and select Live. Authentication values have no built-in defaults. The model dropdown queries the provider when the provider or mode changes. A model listing can include models unsuitable for text generation. Select a text model provisioned for your account.

| Provider | Server configuration | API |
|---|---|---|
| OpenAI | OPENAI_API_KEY, optional OPENAI_BASE_URL | GET /models, POST /responses or /chat/completions |
| Azure OpenAI | AZURE_BASE_URL ending in /openai/v1, AZURE_API_KEY, AZURE_DEPLOYMENTS (comma-separated deployment names) | OpenAI v1 chat with deployment name |
| Anthropic | ANTHROPIC_API_KEY, optional ANTHROPIC_BASE_URL | /models and /messages |
| Google | GOOGLE_API_KEY, optional GOOGLE_BASE_URL | Gemini v1beta models and generateContent |
| Ollama | OLLAMA_BASE_URL ending in /v1, optional OLLAMA_API_KEY | OpenAI-compatible gateway over TLS |
| vLLM | VLLM_BASE_URL ending in /v1, optional VLLM_API_KEY | OpenAI-compatible gateway over TLS |
| Custom | CUSTOM_BASE_URL, optional CUSTOM_API_KEY | OpenAI-compatible models and chat |

The initial provider and model come from AI_PROVIDER and AI_MODEL. Administration saves changes to the database. Reset restores the environment defaults. Use exact deployment or model identifiers for a repeatable live demo. For internal CAs, mount a PEM CA bundle and set NODE_EXTRA_CA_CERTS. TLS certificate and hostname validation apply to every live request.

Token limits are configurable from 16 to 4096. Leave temperature blank for models with fixed sampling settings. An unsupported setting produces a provider error. The simulator shows the HTTP status when available. A connection failure has no upstream status. Demo requests have no billable token count. Live requests may incur charges.

OpenAI API references used for implementation include the [Responses endpoint](https://developers.openai.com/api/reference/resources/responses/methods/create), [models list](https://developers.openai.com/api/reference/resources/models/methods/list) and [Chat Completions](https://developers.openai.com/api/reference/resources/chat).
