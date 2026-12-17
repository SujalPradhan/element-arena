# GCP preview deployment

The preview uses a separate Cloud Run service named `element-arena`. The browser renders all graphics locally. The server simulates rooms and distributes authoritative state over secure WebSockets.

## Deployment command

For the native preview, first export both Godot archives and run `node tools/stage-native.mjs`. Native archives are Git-ignored and must be staged before a source deployment. The live release/download verification record is in RELEASE.md.

Run from this repository after tests, asset validation and a production build pass:

```sh
GCP_PROJECT_ID=$(gcloud config get-value project)
APP_REVISION=$(git rev-parse HEAD)
gcloud run deploy element-arena \
  --project "$GCP_PROJECT_ID" \
  --region us-central1 \
  --source . \
  --allow-unauthenticated \
  --cpu 1 --memory 512Mi \
  --max 1 --max-instances 1 --min-instances 0 \
  --concurrency 80 --timeout 3600 \
  --session-affinity \
  --set-env-vars "APP_REVISION=$APP_REVISION" \
  --startup-probe 'httpGet.path=/health,httpGet.port=8080,periodSeconds=5,timeoutSeconds=2,failureThreshold=12' \
  --quiet
```

The Dockerfile performs a clean dependency install, rebuilds Sculta assets, builds the browser bundle, creates Brotli/gzip copies and removes development dependencies. Prebuilt BoneDry character output is committed; the deployment does not download a native authoring tool.

The health response includes the source revision. Static asset responses include MIME types, encoding negotiation and cache policy; missing models return 404 rather than an HTML page.

## Bounds and limitations

- The deliberate one-instance limit keeps this preview's in-memory rooms together. Session affinity alone is not a scaling solution.
- Cloud Run may restart a container. Rooms are ephemeral and are lost on a restart/deploy; the client returns to a fresh-room flow when a room expires.
- WebSockets can reconnect for 20 seconds without consuming another player slot. A room holds at most four players.
- Active connections consume billed service resources. Min instances is zero and service/revision maximums are one; no GPU instance is used.
- Do not change other Cloud Run services, IAM roles, account settings or existing deployments.

## Verify and roll back

Read `/health`, confirm its revision, check the page and models, create/join a room over WSS, then verify four-client combat and reconnect behavior. Record separately whether checks were automated protocol clients, browser tabs or physical devices.

To inspect the current service:

```sh
gcloud run services describe element-arena --region us-central1 \
  --format='yaml(status.url,status.latestReadyRevisionName,status.traffic)'
gcloud run revisions list --service element-arena --region us-central1
```

To roll back, use a specific previously verified revision, then recheck health and the invite flow:

```sh
gcloud run services update-traffic element-arena --region us-central1 \
  --to-revisions PREVIOUS_VERIFIED_REVISION=100
```

There is no previous verified deployment before the first release. Do not claim a rollback was tested until a second revision and a traffic switch have actually been exercised.
