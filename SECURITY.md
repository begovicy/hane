# Security

Hane runs as local HTML, CSS and JavaScript. No network requests or remote scripts are implemented. Browser local storage is not encrypted; backups and CSV files may contain sensitive financial records. Use a trusted browser and device. CSV exports escape formula-like strings, but review files before sharing. Report vulnerabilities privately via GitHub Security. No independent security audit has been performed.

CSV imports are bounded, parsed locally and displayed as text. No imported file is uploaded. Preview selections and probable duplicate flags must be reviewed by the user.
