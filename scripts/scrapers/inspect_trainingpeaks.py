#!/usr/bin/env python3
"""
TrainingPeaks DOM Inspector

Opens TrainingPeaks in a browser and keeps it open for manual inspection.
Use this to find the correct CSS selectors for workout elements.
"""

import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

PROJECT_ROOT = Path(__file__).parent.parent.parent
CONFIG_FILE = PROJECT_ROOT / "config" / "trainingpeaks.json"


def load_credentials():
    """Load TrainingPeaks credentials from config file."""
    if not CONFIG_FILE.exists():
        print(f"ERROR: Credentials file not found at {CONFIG_FILE}", file=sys.stderr)
        print("Please copy config/trainingpeaks.json.template to config/trainingpeaks.json", file=sys.stderr)
        print("and fill in your credentials.", file=sys.stderr)
        sys.exit(1)

    with open(CONFIG_FILE, 'r') as f:
        return json.load(f)


def inspect_trainingpeaks():
    """Open TrainingPeaks and keep browser open for inspection."""
    creds = load_credentials()

    with sync_playwright() as p:
        print("Launching browser...")
        print("\nInstructions:")
        print("1. Browser will open and log you into TrainingPeaks")
        print("2. Navigate to your calendar if not already there")
        print("3. Right-click on workout elements and choose 'Inspect'")
        print("4. Note down the CSS selectors/classes used for:")
        print("   - Calendar day containers")
        print("   - Workout titles")
        print("   - Workout descriptions")
        print("   - Workout duration/details")
        print("5. Press Ctrl+C in this terminal when done\n")

        browser = p.chromium.launch(headless=False)  # Non-headless for inspection
        context = browser.new_context(
            viewport={'width': 1920, 'height': 1080},
            user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        )
        page = context.new_page()

        try:
            # Navigate to TrainingPeaks
            print(f"Navigating to {creds['base_url']}...")
            page.goto(creds['base_url'], wait_until='networkidle')
            page.wait_for_timeout(2000)

            # Login if needed
            if "login" in page.url.lower() or page.locator('input[type="email"], input[name="username"]').count() > 0:
                print("Logging in...")

                page.fill('input[type="email"], input[name="username"]', creds['username'])
                page.wait_for_timeout(1000)

                page.fill('input[type="password"], input[name="password"]', creds['password'])
                page.wait_for_timeout(1000)

                page.click('button[type="submit"], input[type="submit"], button:has-text("Log In")')

                print("Waiting for login to complete...")
                page.wait_for_load_state('networkidle', timeout=30000)
                page.wait_for_timeout(3000)

            # Navigate to calendar
            print(f"Navigating to calendar...")
            calendar_url = creds.get('calendar_url', 'https://home.trainingpeaks.com/athlete/calendar')
            page.goto(calendar_url, wait_until='networkidle')
            page.wait_for_timeout(2000)

            print("\n" + "="*60)
            print("Browser is now open. Inspect the DOM and note the selectors.")
            print("Press Ctrl+C when done to close the browser.")
            print("="*60 + "\n")

            # Keep browser open until user presses Ctrl+C
            try:
                input("Press Enter to close browser...")
            except KeyboardInterrupt:
                print("\nClosing browser...")

        finally:
            browser.close()

    print("Done!")


if __name__ == "__main__":
    inspect_trainingpeaks()
