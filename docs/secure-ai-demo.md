# Secure AI walkthrough

1. Start a demo session. Show the checking and savings balances, transfer a small amount, inspect both ledger entries and freeze the synthetic card.
2. Open AI Security Lab, keep Demo selected and run the sensitive-data fixture. Inspect the masked customer identifier, timestamp, request ID and Simulated source. Demo mode makes no external calls.
3. Configure credentials, sign in as an authenticated member and switch to Live. Select the provider and a model returned by discovery. Run discovery, inventory, inspection and runtime to create benign, observable requests. The dedicated discovery call is also real provider traffic.
4. Run the sensitive and injection scenarios. The injection fixture sends a literal training marker. Detection depends on the policy and inspection capabilities of the deployed product. No secret or real customer information is required.
5. In Administration, choose audit or enforce. Set specific allowed models or use the unauthorized fixture to exercise the application's restricted-model branch. An audit violation continues to simulation or the provider. An enforcement denial returns a local decision without sending inference traffic.
6. Independently inspect the Aqua console for the matching workload, provider destination and UTC time window. Use the app request ID to correlate application logs. Record the Aqua event or policy identifier separately if available. The app has no Aqua telemetry connector. A provider 401, quota error or transport failure does not establish an Aqua enforcement event.
7. Reset the workspace in Administration after the walkthrough. Reset replaces balances, history, profile, card and model settings for everyone sharing this instance.
