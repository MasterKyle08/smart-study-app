# Configure Google Cloud Monitoring on Oracle

The deployed app reads `GCP_PROJECT_ID` and inline `GCP_SERVICE_ACCOUNT_JSON` from the server `.env`. A Windows credential-file path is not available inside Docker. The Oracle preflight rejects `GOOGLE_APPLICATION_CREDENTIALS` and `GCP_SERVICE_ACCOUNT_FILE` paths; leave both empty.

Use the Google project that owns your **free Gemma API key**. Enable the [Cloud Monitoring API](https://docs.cloud.google.com/monitoring/api/enable-api) there and grant the service account [Monitoring Viewer (`roles/monitoring.viewer`)](https://docs.cloud.google.com/monitoring/access-control). The downloaded JSON must be a service-account key, with `type` equal to `service_account`.

## 1. Upload the private JSON

In PuTTY:

```bash
cd /home/ubuntu/smart-study-app
mkdir -p .deploy
chmod 700 .deploy
```

In FileZilla, upload the downloaded JSON to that project's `.deploy` directory and name it **gcp-service-account.json**. Keep it out of `public`, source control, and chat. `.deploy` is preserved by deployment.

## 2. Import its settings without pasting the private key

Run this block in PuTTY from the server project directory. It backs up the current `.env`, preserves its other settings, and adds compact JSON using literal single quoting. It expects existing monitoring values to be blank or single-line values.

```bash
chmod 600 .deploy/gcp-service-account.json
cp -p .env ".deploy/env-before-monitoring-$(date +%Y%m%d-%H%M%S)"
python3 - <<'PY'
import json
import re
from pathlib import Path

key = json.loads(Path('.deploy/gcp-service-account.json').read_text(encoding='utf-8-sig'))
required = ['project_id', 'client_email', 'private_key']
if key.get('type') != 'service_account' or not all(isinstance(key.get(k), str) and key[k] for k in required):
    raise SystemExit('Expected a Google service-account key JSON file.')
if not re.fullmatch(r'[a-z][a-z0-9-]{4,61}[a-z0-9]', key['project_id']):
    raise SystemExit('Invalid service-account project ID.')
encoded = json.dumps(key, separators=(',', ':')).replace("'", r'\u0027')
settings = {
    'GCP_PROJECT_ID': key['project_id'],
    'GCP_SERVICE_ACCOUNT_JSON': "'" + encoded + "'",
    'GCP_MONITORING_CACHE_SECONDS': '90',
    'GOOGLE_APPLICATION_CREDENTIALS': '',
    'GCP_SERVICE_ACCOUNT_FILE': '',
}
env = Path('.env')
text = env.read_text(encoding='utf-8-sig')
names = '|'.join(re.escape(name) for name in settings)
text = re.sub(r'(?m)^[ \t]*(?:export[ \t]+)?(?:' + names + r')[ \t]*=.*(?:\n|$)', '', text)
text = text.rstrip() + '\n' + '\n'.join(name + '=' + value for name, value in settings.items()) + '\n'
env.write_text(text, encoding='utf-8')
env.chmod(0o600)
print('Monitoring settings imported. Credential values were not displayed.')
PY
```

The script selects the JSON's `project_id`. If you deliberately created the service account in a different project, change only `GCP_PROJECT_ID` in `.env` to the project owning the free Gemma key and grant the service account Monitoring Viewer on that target project.

## 3. Apply and check

```bash
sudo docker compose up -d --no-deps --force-recreate --wait --wait-timeout 180 app
sudo docker compose exec -T app node -e 'const m=require("./backend/services/gcpMonitoring"); console.log("Monitoring configuration loaded:",m.configured())'
```

Expect `Monitoring configuration loaded: true`. This confirms loading/parsing, not IAM permission or successful metric retrieval. Sign in, unlock **Admin**, then open **Usage → Google Cloud Monitoring** to verify the actual API result. A plain restart does not load changed environment values.

If it says permission denied, check the service account's role on the monitored project and that the Monitoring API is enabled. If it shows no data, confirm the project matches the free API key; monitoring can lag behind requests and the app caches results for 90 seconds. This is a request-count cross-check, not a live remaining-quota reading or an increase in Google quota.

Keep a private copy of the final server `.env` if you later replace it through FileZilla; otherwise uploading an older `.env.oracle` will remove these new settings. Download it privately without committing or pasting its contents.
