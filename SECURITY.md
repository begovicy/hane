# Security

Hane runs as local HTML, CSS and JavaScript. No network requests or remote scripts are implemented. Browser local storage is not encrypted; backups and CSV files may contain sensitive financial records. Use a trusted browser and device. CSV exports escape formula-like strings, but review files before sharing. Report vulnerabilities privately via GitHub Security. No independent security audit has been performed.

CSV imports are bounded, parsed locally and displayed as text. No imported file is uploaded. Preview selections and probable duplicate flags must be reviewed by the user.

Encrypted backup envelopes use browser Web Crypto AES-256-GCM and PBKDF2-SHA256 (600,000 iterations), with randomized salt and nonce. Only exported encrypted backups are protected. Browser storage and plaintext exports remain unencrypted. No independent cryptographic audit. Password loss is unrecoverable.
