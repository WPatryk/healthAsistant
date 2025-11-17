#!/usr/bin/env python3
"""
TrainingPeaks Workout Scraper

Automatically logs into TrainingPeaks and scrapes weekly workout data.
"""

import json
import sys
import os
from datetime import datetime, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError

# Project root
PROJECT_ROOT = Path(__file__).parent.parent.parent
CONFIG_FILE = PROJECT_ROOT / "config" / "trainingpeaks.json"
DATA_DIR = PROJECT_ROOT / "data" / "training" / "plans"


def load_credentials():
    """Load TrainingPeaks credentials from config file."""
    if not CONFIG_FILE.exists():
        print(f"ERROR: Credentials file not found at {CONFIG_FILE}", file=sys.stderr)
        print("Please copy config/trainingpeaks.json.template to config/trainingpeaks.json", file=sys.stderr)
        print("and fill in your credentials.", file=sys.stderr)
        sys.exit(1)

    with open(CONFIG_FILE, 'r') as f:
        return json.load(f)


def parse_date(date_str):
    """Parse various date formats."""
    # Try different formats
    formats = [
        "%Y-%m-%d",
        "%m/%d/%Y",
        "%d/%m/%Y",
        "%B %d, %Y",
        "%b %d, %Y"
    ]

    for fmt in formats:
        try:
            return datetime.strptime(date_str, fmt)
        except ValueError:
            continue

    raise ValueError(f"Could not parse date: {date_str}")


def get_week_dates(week_start_date):
    """Get all 7 days of the week starting from given date."""
    start = parse_date(week_start_date)
    return [start + timedelta(days=i) for i in range(7)]


def scrape_trainingpeaks(week_start_date, headless=True):
    """
    Scrape TrainingPeaks for the specified week.

    Args:
        week_start_date: String date in format YYYY-MM-DD (Monday of the week)
        headless: Run browser in headless mode (default True)

    Returns:
        Dictionary with workout data for the week
    """
    creds = load_credentials()
    week_dates = get_week_dates(week_start_date)

    with sync_playwright() as p:
        print("Launching browser...")
        browser = p.chromium.launch(headless=headless)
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

            # Check if already logged in or need to login
            if "login" in page.url.lower() or page.locator('input[type="email"], input[name="username"]').count() > 0:
                print("Logging in...")

                # Fill in username
                page.fill('input[type="email"], input[name="username"]', creds['username'])
                page.wait_for_timeout(1000)

                # Fill in password
                page.fill('input[type="password"], input[name="password"]', creds['password'])
                page.wait_for_timeout(1000)

                # Click login button
                page.click('button[type="submit"], input[type="submit"], button:has-text("Log In")')

                # Wait for navigation after login
                print("Waiting for login to complete...")
                page.wait_for_load_state('networkidle', timeout=30000)
                page.wait_for_timeout(3000)

            # Navigate to calendar
            print(f"Navigating to calendar...")
            calendar_url = creds.get('calendar_url', 'https://home.trainingpeaks.com/athlete/calendar')
            page.goto(calendar_url, wait_until='networkidle')
            page.wait_for_timeout(3000)

            # Navigate to the correct week
            # This part is TrainingPeaks-specific and may need adjustment based on their UI
            print(f"Finding workouts for week starting {week_start_date}...")

            workouts = []
            day_names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

            for i, (date, day_name) in enumerate(zip(week_dates, day_names)):
                date_str = date.strftime('%Y-%m-%d')
                print(f"  Checking {day_name} ({date_str})...")

                # Try to find workouts for this day
                # NOTE: These selectors are generic and will need to be adjusted
                # based on actual TrainingPeaks DOM structure

                # Option 1: Try to find by date attribute
                day_selector = f'[data-date="{date_str}"], [data-day="{date_str}"]'

                # Option 2: Try to find by calendar grid position
                # TrainingPeaks likely uses a calendar grid where we can find specific days

                # For now, create a placeholder structure
                # This will need to be filled in after inspecting the actual TrainingPeaks DOM
                workouts.append({
                    'day': day_name,
                    'date': date_str,
                    'workouts': []  # Will be populated by actual scraping
                })

            # IMPORTANT: The actual scraping logic depends on TrainingPeaks' DOM structure
            # You'll need to inspect the page and update the selectors

            print("\n" + "="*60)
            print("NOTE: Automatic scraping requires TrainingPeaks DOM inspection")
            print("="*60)
            print("\nFor now, please:")
            print("1. Review the browser window (set headless=False to see it)")
            print("2. Manually inspect the calendar structure")
            print("3. Update the scraping selectors in this script")
            print("\nAlternative: Copy-paste workouts manually using /import-trainer-plan")

            # Take screenshot for debugging
            screenshot_path = PROJECT_ROOT / "trainingpeaks_calendar.png"
            page.screenshot(path=str(screenshot_path))
            print(f"\nScreenshot saved to: {screenshot_path}")

        except PlaywrightTimeoutError as e:
            print(f"ERROR: Timeout during scraping: {e}", file=sys.stderr)
            return None
        except Exception as e:
            print(f"ERROR: {e}", file=sys.stderr)
            import traceback
            traceback.print_exc()
            return None
        finally:
            browser.close()

    return {
        'week_start_date': week_start_date,
        'week_end_date': week_dates[-1].strftime('%Y-%m-%d'),
        'workouts': workouts,
        'note': 'Automatic scraping requires DOM inspection - see script for details'
    }


def save_workout_data(data, week_start_date):
    """Save scraped workout data to JSON file."""
    if not data:
        return None

    DATA_DIR.mkdir(parents=True, exist_ok=True)

    filename = DATA_DIR / f"trainer-plan-{week_start_date}.json"

    with open(filename, 'w') as f:
        json.dump(data, f, indent=2)

    print(f"\nWorkout data saved to: {filename}")
    return filename


def main():
    """Main entry point."""
    if len(sys.argv) < 2:
        print("Usage: python trainingpeaks_scraper.py <week_start_date>")
        print("Example: python trainingpeaks_scraper.py 2025-11-18")
        print("\nweek_start_date should be a Monday in format YYYY-MM-DD")
        sys.exit(1)

    week_start_date = sys.argv[1]
    headless = '--headless' in sys.argv or '-h' in sys.argv

    print(f"Scraping TrainingPeaks for week starting: {week_start_date}")
    print(f"Headless mode: {headless}\n")

    data = scrape_trainingpeaks(week_start_date, headless=headless)

    if data:
        save_workout_data(data, week_start_date)
        print("\n✓ Done!")
    else:
        print("\n✗ Scraping failed")
        sys.exit(1)


if __name__ == "__main__":
    main()
