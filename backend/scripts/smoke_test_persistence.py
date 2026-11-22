#!/usr/bin/env python3
"""
Live Persistence Smoke Test for ANAHITHA Supabase PostgreSQL Backend.

PURPOSE:
Performs an isolated, end-to-end, and 100% reversible verification of
the Supabase database adapter against live Supabase PostgREST tables.

SAFETY INVARIANTS:
1. Synthetic Identity: Uses a non-human synthetic UID ('synth_smoke_<hex>')
   and an RFC 2606 reserved domain ('@synthetic.invalid.test') that can never
   collide with or represent a real user.
2. Isolated Operations: All inserts, queries, and deletions filter strictly
   by the synthetic UID. No other user's records can ever be touched.
3. Unconditional Cleanup: The teardown sequence runs inside a `finally` block,
   guaranteeing complete cleanup even if assertions fail or unhandled errors occur.
4. Zero Secret Leakage: API keys, tokens, and database URLs are never printed.
5. Explicit Activation: Requires the '--live' flag. Running without arguments
   defaults to safe help/usage output or requires '--dry-run'.

USAGE:
  # Safe dry-run (in-memory, zero network calls):
  python scripts/smoke_test_persistence.py --dry-run

  # Live execution (requires explicit operator authorization):
  python scripts/smoke_test_persistence.py --live
"""

import os
import sys
import uuid
import time
import argparse
from pathlib import Path
from typing import Dict, Any, Optional

# Ensure backend root is on sys.path
BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from dotenv import load_dotenv

# Load backend/.env
ENV_PATH = BASE_DIR / ".env"
load_dotenv(dotenv_path=ENV_PATH)

from app.config import (
    get_supabase_url,
    get_supabase_service_role_key,
    is_supabase_service_configured,
)
from app.database import (
    SupabaseChatDatabase,
    DatabaseError,
    DatabaseConfigurationError,
)


def generate_synthetic_identity() -> Dict[str, str]:
    """Generates a clearly isolated synthetic test identity."""
    unique_suffix = uuid.uuid4().hex[:12]
    uid = f"synth_smoke_{unique_suffix}"
    email = f"{uid}@synthetic.invalid.test"
    display_name = f"Synthetic Smoke Probe ({unique_suffix[:6]})"
    return {
        "uid": uid,
        "email": email,
        "display_name": display_name,
    }


def run_persistence_smoke_test(
    live: bool = False,
    db_instance: Optional[SupabaseChatDatabase] = None,
) -> Dict[str, Any]:
    """
    Executes the persistence smoke test sequence.

    Args:
        live: If True, operates against the live Supabase instance.
              If False, operates in hermetic test mode (no remote network calls).
        db_instance: Optional custom SupabaseChatDatabase instance (used for testing).

    Returns:
        Dict containing execution metrics, results, and cleanup verification.
    """
    mode_label = "LIVE SUPABASE POSTGRESQL" if live else "OFFLINE TEST HARNESS (DRY RUN)"
    print(f"\n{'='*70}")
    print(f"ANAHITHA PERSISTENCE SMOKE TEST: {mode_label}")
    print(f"{'='*70}")

    if live:
        if not is_supabase_service_configured():
            raise DatabaseConfigurationError(
                "Cannot run live smoke test: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY "
                "must be configured in backend/.env"
            )
        db = db_instance or SupabaseChatDatabase(test_mode=False)
    else:
        db = db_instance or SupabaseChatDatabase(test_mode=True)

    identity = generate_synthetic_identity()
    synth_uid = identity["uid"]
    synth_email = identity["email"]
    synth_display_name = identity["display_name"]

    print(f"[*] Synthetic User ID   : {synth_uid}")
    print(f"[*] Synthetic Email     : {synth_email}")
    print(f"[*] Timestamp           : {time.strftime('%Y-%m-%d %H:%M:%S UTC', time.gmtime())}")
    print(f"{'-'*70}")

    test_conv_id: Optional[str] = None
    step_results = {}
    cleanup_successful = False
    start_total_time = time.time()

    try:
        # Step 1: Profile Auto-Creation
        t0 = time.time()
        print("[Step 1/6] Auto-creating synthetic profile via get_user_profile()...", end=" ", flush=True)
        profile = db.get_user_profile(synth_uid, default_email=synth_email)
        assert profile is not None, "Profile returned None"
        assert profile["id"] == synth_uid, f"Profile ID mismatch: {profile.get('id')}"
        assert profile["email"] == synth_email, f"Profile email mismatch: {profile.get('email')}"
        step1_ms = (time.time() - t0) * 1000
        step_results["step1_create_profile"] = {"status": "PASS", "latency_ms": round(step1_ms, 1)}
        print(f"PASS ({round(step1_ms, 1)} ms)")

        # Step 2: Profile Update
        t0 = time.time()
        print("[Step 2/6] Updating profile display name via update_user_profile()...", end=" ", flush=True)
        updated_profile = db.update_user_profile(synth_uid, display_name=synth_display_name)
        assert updated_profile["display_name"] == synth_display_name, "Updated display name mismatch"
        step2_ms = (time.time() - t0) * 1000
        step_results["step2_update_profile"] = {"status": "PASS", "latency_ms": round(step2_ms, 1)}
        print(f"PASS ({round(step2_ms, 1)} ms)")

        # Step 3: Atomic Exchange Persistence
        t0 = time.time()
        print("[Step 3/6] Persisting turn atomically via save_chat_message()...", end=" ", flush=True)
        user_msg = "[SMOKE-TEST-PROBE] User query verifying Supabase PostgreSQL persistence."
        assistant_msg = "[SMOKE-TEST-PROBE] Dr. Anahitha response confirming persistence integrity."
        test_conv_id = db.save_chat_message(
            user_id=synth_uid,
            mode="chat",
            user_content=user_msg,
            assistant_content=assistant_msg,
            is_emergency=False,
        )
        assert test_conv_id is not None, "save_chat_message returned None conversation_id"
        assert isinstance(test_conv_id, str) and len(test_conv_id) > 10, "Invalid conversation ID returned"
        step3_ms = (time.time() - t0) * 1000
        step_results["step3_save_turn"] = {"status": "PASS", "latency_ms": round(step3_ms, 1), "conv_id": test_conv_id}
        print(f"PASS ({round(step3_ms, 1)} ms) [Conv ID: {test_conv_id}]")

        # Step 4: History and Message Chronological Retrieval
        t0 = time.time()
        print("[Step 4/6] Retrieving user conversation history and messages...", end=" ", flush=True)
        history = db.get_user_chat_history(synth_uid)
        assert isinstance(history, list), "Chat history must be a list"
        matching_conv = next((c for c in history if c["id"] == test_conv_id), None)
        assert matching_conv is not None, f"Created conversation {test_conv_id} not found in user history"
        assert len(matching_conv.get("messages", [])) == 2, "Expected exactly 2 messages in conversation"
        assert matching_conv["messages"][0]["sender"] == "user", "Message 0 sender must be 'user'"
        assert matching_conv["messages"][0]["content"] == user_msg, "Message 0 content mismatch"
        assert matching_conv["messages"][1]["sender"] == "anahitha", "Message 1 sender must be 'anahitha'"
        assert matching_conv["messages"][1]["content"] == assistant_msg, "Message 1 content mismatch"

        # Also verify get_recent_conversation_messages
        recent = db.get_recent_conversation_messages(synth_uid, test_conv_id, limit=6)
        assert len(recent) == 2, "get_recent_conversation_messages expected 2 messages"
        step4_ms = (time.time() - t0) * 1000
        step_results["step4_retrieve_history"] = {"status": "PASS", "latency_ms": round(step4_ms, 1)}
        print(f"PASS ({round(step4_ms, 1)} ms)")

        # Step 5: Conversation Deletion
        t0 = time.time()
        print("[Step 5/6] Deleting specific conversation via delete_conversation()...", end=" ", flush=True)
        del_ok = db.delete_conversation(synth_uid, test_conv_id)
        assert del_ok is True, "delete_conversation returned False"
        history_after_del = db.get_user_chat_history(synth_uid)
        assert not any(c["id"] == test_conv_id for c in history_after_del), "Conversation still exists in history"
        step5_ms = (time.time() - t0) * 1000
        step_results["step5_delete_conversation"] = {"status": "PASS", "latency_ms": round(step5_ms, 1)}
        print(f"PASS ({round(step5_ms, 1)} ms)")

    finally:
        # Step 6: Mandatory Unconditional Cleanup
        t0 = time.time()
        print("[Step 6/6] Purging all synthetic user data via delete_user_data()...", end=" ", flush=True)
        try:
            db.delete_user_data(synth_uid)
            # Post-cleanup verification: confirm zero lingering conversations
            remaining_convs = db.get_user_chat_history(synth_uid)
            assert len(remaining_convs) == 0, f"Lingering conversations found: {remaining_convs}"
            cleanup_successful = True
            step6_ms = (time.time() - t0) * 1000
            step_results["step6_cleanup_and_verify"] = {"status": "PASS", "latency_ms": round(step6_ms, 1)}
            print(f"PASS ({round(step6_ms, 1)} ms)")
        except Exception as cleanup_err:
            print(f"FAILED: {cleanup_err}")
            step_results["step6_cleanup_and_verify"] = {"status": "FAILED", "error": str(cleanup_err)}

    total_duration_ms = (time.time() - start_total_time) * 1000

    all_passed = all(
        res.get("status") == "PASS" for res in step_results.values()
    ) and cleanup_successful

    print(f"{'-'*70}")
    print(f"[*] Total Smoke Test Time : {round(total_duration_ms, 1)} ms")
    print(f"[*] Cleanup Guaranteed    : {'YES' if cleanup_successful else 'FAILED'}")
    print(f"[*] Overall Smoke Result  : {'SUCCESS' if all_passed else 'FAILURE'}")
    print(f"{'='*70}\n")

    return {
        "success": all_passed,
        "cleanup_successful": cleanup_successful,
        "total_duration_ms": round(total_duration_ms, 1),
        "steps": step_results,
        "synthetic_identity": identity,
    }


def main():
    parser = argparse.ArgumentParser(
        description="ANAHITHA Supabase Persistence Smoke Test",
        epilog="Default safety: running without flags displays help and takes no action.",
    )
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument(
        "--dry-run",
        action="store_true",
        help="Run hermetic smoke test in test mode (in-memory, zero network calls).",
    )
    group.add_argument(
        "--live",
        action="store_true",
        help="Execute smoke test against live Supabase PostgreSQL instance (requires explicit operator authorization).",
    )

    args = parser.parse_args()

    if args.dry_run:
        result = run_persistence_smoke_test(live=False)
        sys.exit(0 if result["success"] else 1)

    if args.live:
        confirm = os.getenv("ANAHITHA_CONFIRM_LIVE_SMOKE_TEST", "").strip().lower()
        if confirm != "true":
            print(
                "\n[SAFETY HALT] Live execution requires the environment variable:\n"
                "  export ANAHITHA_CONFIRM_LIVE_SMOKE_TEST=true\n"
                "This ensures the live smoke test is never executed accidentally.\n"
            )
            sys.exit(2)

        result = run_persistence_smoke_test(live=True)
        sys.exit(0 if result["success"] else 1)


if __name__ == "__main__":
    main()
