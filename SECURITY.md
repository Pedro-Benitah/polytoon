# Security policy

polytoon generates geometry in memory and writes GLB files only where its caller tells it to. It makes no
network requests and handles no credentials. The demo page loads three.js from jsDelivr with a pinned
version.

If you find a security problem (for example a crafted option that makes the generator hang or write
outside the target path), please report it privately through
[GitHub security advisories](https://github.com/Pedro-Benitah/polytoon/security/advisories/new) instead
of a public issue. Only the latest release receives fixes.
