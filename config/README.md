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

## Setup intervals.icu API Key

1. Copy the template:
   ```bash
   cp intervals.json.template intervals.json
   ```

2. Get your API key and athlete ID:
   - Log in to [intervals.icu](https://intervals.icu)
   - Go to Settings (gear icon)
   - Scroll down to "Developer Settings" section
   - Click "Generate API Key" and copy it
   - Your athlete ID is in the URL: `https://intervals.icu/athlete/{YOUR_ID}`

3. Edit `intervals.json` with your credentials:
   ```json
   {
     "api_key": "your_actual_api_key_here",
     "athlete_id": "123456",
     "base_url": "https://intervals.icu/api/v1"
   }
   ```

4. The file is gitignored and will stay local only

## Security

- Never commit `trainingpeaks.json` or `intervals.json` to git
- Keep credentials secure and local
- Template files are safe to commit (no real credentials)
