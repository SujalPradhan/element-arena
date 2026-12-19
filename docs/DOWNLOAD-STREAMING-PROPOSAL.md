# Proposed package delivery fix

Applied during the user-requested combined-build deployment so the native installers can be tried. Static responses above 32 MiB now stream in chunks; small-file behavior remains unchanged. A complete local 33 MiB GET/hash check passes. See RELEASE.md for the post-deployment full-file results. The proposal and original failure analysis below are historical.

The 0.6 graphics assets increase the APK to 36,299,608 bytes and Mac ZIP to 37,657,186 bytes. Live HEAD requests succeed, but actual GETs return 500. Cloud Run documents a 32 MiB limit for non-streamed HTTP/1 responses, exempting chunked/streamed delivery: https://docs.cloud.google.com/run/quotas . The current server always sends Content-Length. Full media downloads are below the limit and work.

Proposed change in server.js: replace the single unconditional Content-Length entry in the static response headers with the following conditional. This retains the existing file read stream and only uses chunked transfer for files over 32 MiB. No gameplay, room or protocol changes.

```js
...(fs.statSync(file).size > 32 * 1024 * 1024
  ? { "Transfer-Encoding": "chunked" }
  : { "Content-Length": fs.statSync(file).size }),
```

After approval: apply the header change, exercise complete local large-file GETs and small/missing files, commit locally and redeploy the existing GCP service. Rerun tools/verify-downloads.mjs against public full-file hashes and the live multiplayer smoke check. Record the new runtime source/revision and remove the failed-delivery status only once those checks pass. GitHub remains unpublished.
