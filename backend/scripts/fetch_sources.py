#!/usr/bin/env python3
"""
Fetch official medical and wellness reference articles for ANAHITHA Knowledge Base.
Sources: MedlinePlus (U.S. National Library of Medicine / NIH) and WHO.
Saves:
- knowledge_base/documents/<topic>.txt
- knowledge_base/sources.csv
"""

import os
import csv
import re
import time
import urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DOCS_DIR = os.path.join(BASE_DIR, "knowledge_base", "documents")
SOURCES_CSV = os.path.join(BASE_DIR, "knowledge_base", "sources.csv")
MEDLINEPLUS_TERMS = "https://medlineplus.gov/about/using/usingcontent/"

TOPICS = [
    {
        "file": "staying_hydrated.txt",
        "title": "Water in Diet",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/ency/article/002471.htm",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "sleep.txt",
        "title": "Healthy Sleep",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/healthysleep.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "high_blood_pressure_basics.txt",
        "title": "How to Prevent High Blood Pressure",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/howtopreventhighbloodpressure.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "common_cold.txt",
        "title": "Common Cold",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/commoncold.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "healthy_eating.txt",
        "title": "Nutrition",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/nutrition.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "managing_stress.txt",
        "title": "Stress and Stress Management",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/stress.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "physical_activity.txt",
        "title": "Exercise and Physical Fitness",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/exerciseandphysicalfitness.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "type_2_diabetes_basics.txt",
        "title": "Type 2 Diabetes",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/diabetestype2.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "headaches.txt",
        "title": "Headache",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/headache.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "back_pain.txt",
        "title": "Back Pain",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/backpain.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "seasonal_flu.txt",
        "title": "Flu (Influenza)",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/flu.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "handwashing_and_hygiene.txt",
        "title": "Germs and Hygiene",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/germsandhygiene.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "vitamins_and_minerals.txt",
        "title": "Vitamins",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/ency/article/002399.htm",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "healthy_weight.txt",
        "title": "Weight Control",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/weightcontrol.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "anxiety_basics.txt",
        "title": "Anxiety",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/anxiety.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
    {
        "file": "cholesterol.txt",
        "title": "How to Lower Cholesterol",
        "publisher": "MedlinePlus",
        "url": "https://medlineplus.gov/howtolowercholesterol.html",
        "terms_url": MEDLINEPLUS_TERMS,
    },
]

class CleanTextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text_parts = []
        self.skip_depth = 0

    def handle_starttag(self, tag, attrs):
        attrs_dict = dict(attrs)
        tag_id = attrs_dict.get("id", "").lower()
        tag_class = attrs_dict.get("class", "").lower()

        # Tags and classes to skip (menus, ads, social shares, footers, breadcrumbs)
        if (
            tag in ("script", "style", "nav", "header", "footer", "aside", "form")
            or "nav" in tag_class
            or "share" in tag_class
            or "breadcrumb" in tag_class
            or "mplus-footer" in tag_class
            or "mplus-header" in tag_class
        ):
            self.skip_depth += 1
        elif tag in ("p", "h1", "h2", "h3", "h4", "li", "br", "div", "section", "article"):
            self.text_parts.append("\n")

    def handle_endtag(self, tag):
        if tag in ("script", "style", "nav", "header", "footer", "aside", "form"):
            if self.skip_depth > 0:
                self.skip_depth -= 1
        elif tag in ("p", "h1", "h2", "h3", "h4", "li", "div", "section", "article"):
            self.text_parts.append("\n")

    def handle_data(self, data):
        if self.skip_depth == 0:
            self.text_parts.append(data)

    def get_clean_text(self):
        raw = "".join(self.text_parts)
        lines = [line.strip() for line in raw.split("\n")]
        cleaned = "\n".join(line for line in lines if line)
        # Remove common web UI artifacts
        cleaned = re.sub(r"To use the sharing features on this page, please enable JavaScript\.", "", cleaned)
        cleaned = re.sub(r"Return to top of page", "", cleaned, flags=re.I)
        cleaned = re.sub(r"Follow MedlinePlus.*", "", cleaned, flags=re.I)
        cleaned = re.sub(r"Sign up for the My MedlinePlus newsletter.*", "", cleaned, flags=re.I)
        return cleaned.strip()

def fetch_and_save_all():
    os.makedirs(DOCS_DIR, exist_ok=True)
    today_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    csv_rows = []
    file_stats = []

    print("Fetching and processing 16 official trusted health reference pages...")
    headers = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"}

    for item in TOPICS:
        url = item["url"]
        filename = item["file"]
        filepath = os.path.join(DOCS_DIR, filename)

        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=15) as resp:
            if resp.status != 200:
                raise RuntimeError(f"Failed to fetch {url}: HTTP {resp.status}")
            html = resp.read().decode("utf-8", errors="ignore")

        # Extract main article content
        match = re.search(r"<article[^>]*>(.*?)</article>", html, re.DOTALL | re.IGNORECASE)
        if not match:
            match = re.search(r'<div id="mplus-content"[^>]*>(.*?)</div>\s*<!--\s*end\s*mplus-content', html, re.DOTALL | re.IGNORECASE)
        if not match:
            match = re.search(r'<main[^>]*>(.*?)</main>', html, re.DOTALL | re.IGNORECASE)

        raw_content = match.group(1) if match else html

        extractor = CleanTextExtractor()
        extractor.feed(raw_content)
        cleaned_text = extractor.get_clean_text()

        # Add header metadata at top of article
        header = f"# {item['title']}\nSource: {item['publisher']} ({url})\nDate Saved: {today_iso}\nTerms of Reuse: {item['terms_url']}\n\n"
        full_document = header + cleaned_text

        with open(filepath, "w", encoding="utf-8") as f:
            f.write(full_document)

        char_count = len(full_document)
        file_stats.append((filename, item["title"], char_count, filepath))

        csv_rows.append({
            "file": filename,
            "title": item["title"],
            "publisher": item["publisher"],
            "url": url,
            "date_saved": today_iso,
            "terms_url": item["terms_url"],
        })

        time.sleep(0.5)

    # Write sources.csv
    with open(SOURCES_CSV, "w", newline="", encoding="utf-8") as csvfile:
        fieldnames = ["file", "title", "publisher", "url", "date_saved", "terms_url"]
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(csv_rows)

    print("\n" + "=" * 80)
    print("ALL 16 DOCUMENTS SUCCESSFULLY FETCHED AND SAVED")
    print(f"Sources metadata saved to: {SOURCES_CSV}")
    print("=" * 80)
    print(f"{'Filename':<35} | {'Character Count':<16} | {'Title'}")
    print("-" * 80)
    for fname, title, ccount, _ in file_stats:
        print(f"{fname:<35} | {ccount:<16} | {title}")
    print("=" * 80)

    # Show first 300 characters of three files
    sample_files = [file_stats[0], file_stats[1], file_stats[5]]
    print("\n--- FIRST 300 CHARACTERS OF THREE SAMPLE FILES ---\n")
    for fname, title, _, fpath in sample_files:
        print(f"File: {fname} ({title})")
        with open(fpath, "r", encoding="utf-8") as f:
            preview = f.read(300)
            print(preview)
        print("-" * 60)

if __name__ == "__main__":
    fetch_and_save_all()

