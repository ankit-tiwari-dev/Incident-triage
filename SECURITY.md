# Security policy

## Report a vulnerability privately

Do not open a public issue. Open the **Security** tab of this repository and choose [**Report a vulnerability**](https://github.com/ankit-tiwari-dev/Incident-triage/security/advisories/new). Only the maintainer sees the report.

Include what an attacker can do, the steps or request that shows it, and the commit you tested.

## What counts

- Getting past input validation, for example with a crafted search string or request body.
- Making the API read or change data outside the incidents collection.
- A secret exposed by the API, the logs or the client.

The app has no sign-in, and the README says so. That anyone who can reach the API can change incidents is a known limit, not a vulnerability. Do not expose it to the internet as it is.

## Supported versions

Fixes go into `main`. There are no older supported releases.
