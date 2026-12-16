# External evidence gates

Live identity requires an OIDC tenant, redirect registration and test accounts. Staging needs approved Worker, D1 and private storage bindings. Hosted inference needs an approved processing service and budget. Mail delivery needs a verified sender. Human annotation and pilot outcomes require consenting independent participants. Local fixtures cannot establish any of these outcomes.

The public Hugging Face metadata endpoint for Xenova/mobilebert-uncased-mnli returned HTTP 403 in this workspace. The inspected cqz-ai package downloads its weights separately. No external NLI weights were verified. Recheck model access and licensing before enabling external inference. Existing packaged MiniLM is for retrieval.
