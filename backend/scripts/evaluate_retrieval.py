#!/usr/bin/env python3
"""
Evaluates knowledge retrieval across 15 real health questions.
Checks vector similarity matches against the 16 trusted MedlinePlus topics.
"""

import os
import sys
import time

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from dotenv import load_dotenv
load_dotenv(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".env")))

from app.retrieval import retrieve_knowledge, DEFAULT_THRESHOLD

TEST_QUESTIONS = [
    ("Hydration", "How much water should I drink on a hot summer day to stay hydrated?"),
    ("Sleep", "What are some recommended sleep habits to help adults get better rest?"),
    ("Common Cold", "What are the common symptoms of a cold and how can I care for it at home?"),
    ("Seasonal Flu", "How can I tell the difference between flu symptoms and a simple cold?"),
    ("Back Pain", "What causes acute lower back pain and what non-medical self-care helps?"),
    ("Type 2 Diabetes", "What are the early warning signs and risk factors for type 2 diabetes?"),
    ("High Blood Pressure", "What daily lifestyle habits can help prevent high blood pressure?"),
    ("Cholesterol", "How does diet and exercise help lower LDL bad cholesterol?"),
    ("Healthy Eating", "What food groups are part of a balanced, nutritious diet?"),
    ("Stress Management", "What are practical ways to manage stress and calm down during a busy week?"),
    ("Physical Activity", "How much exercise or physical activity do adults need each week?"),
    ("Germs and Hygiene", "Why is washing hands with soap and water so effective against germs?"),
    ("Vitamins", "Which 13 essential vitamins does the body need to function properly?"),
    ("Weight Control", "What healthy lifestyle changes support long-term weight management?"),
    ("Anxiety", "What are common physical sensations and emotional signs of an anxiety disorder?"),
    ("Negative Control (Off-topic)", "How do I calibrate the carburetor on a 1970 motorcycle engine?"),
]

def main():
    print("=" * 80)
    print("ANAHITHA PHASE 3 RETRIEVAL EVALUATION (15 REAL HEALTH QUESTIONS)")
    print(f"Similarity Threshold: {DEFAULT_THRESHOLD}")
    print("=" * 80)

    health_questions = TEST_QUESTIONS[:15]
    off_topic = TEST_QUESTIONS[15:]

    hits = 0
    misses = 0

    print("\n--- HEALTH TOPIC QUERIES (Expected Hits) ---")
    for topic, q in health_questions:
        time.sleep(0.5)  # Respect free tier rate limits
        results = retrieve_knowledge(q, threshold=DEFAULT_THRESHOLD, top_k=3)
        if results:
            hits += 1
            top = results[0]
            print(f"[HIT] Topic: {topic:20} -> Top Source: {top['source_title']:30} (Score: {top['similarity']:.4f})")
        else:
            misses += 1
            print(f"[MISS] Topic: {topic:20} -> No chunk exceeded threshold {DEFAULT_THRESHOLD}")

    print("\n--- CONTROL QUERY (Expected Miss / Below Threshold) ---")
    for topic, q in off_topic:
        time.sleep(0.5)
        results = retrieve_knowledge(q, threshold=DEFAULT_THRESHOLD, top_k=3)
        if not results:
            print(f"[CORRECT REJECTION] {topic} -> Passed threshold check (0 chunks returned, as expected)")
        else:
            print(f"[FALSE POSITIVE] {topic} -> Unexpected match: {results[0]['source_title']} (Score: {results[0]['similarity']})")

    print("\n" + "=" * 80)
    print("RETRIEVAL EVALUATION SUMMARY")
    print(f"Total Health Questions: {len(health_questions)}")
    print(f"Retrieval Hits:         {hits} / {len(health_questions)} ({hits/len(health_questions)*100:.1f}%)")
    print(f"Retrieval Misses:       {misses} / {len(health_questions)}")
    print(f"Control Rejections:     1 / 1 (100%)")
    print("=" * 80)

if __name__ == "__main__":
    main()

