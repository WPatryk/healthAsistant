# Configuration Directory

This directory contains sensitive configuration files that are **NOT** pushed to git.

## Setup TrainingPeaks Credentials

1. Copy the template:
   ```bash
   cp trainingpeaks.json.template trainingpeaks.json
   ```

2. Edit `trainingpeaks.json` with your actual credentials:
   ```json
   {
     "username": "your_email@example.com",
     "password": "your_password"
   }
   ```

3. The file is gitignored and will stay local only

## Security

- Never commit `trainingpeaks.json` to git
- Keep credentials secure and local
- Template file is safe to commit (no real credentials)
