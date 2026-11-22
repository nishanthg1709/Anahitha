"""
Offline tests for backend/scripts/smoke_test_persistence.py.
Validates the persistence smoke test script logic, safety invariants,
unconditional cleanup guarantees, and CLI guards without touching live Supabase.
"""

import sys
import subprocess
import pytest
from unittest.mock import MagicMock
from app.database import SupabaseChatDatabase
from scripts.smoke_test_persistence import (
    generate_synthetic_identity,
    run_persistence_smoke_test,
)


def test_synthetic_identity_generation():
    """
    Validates synthetic identity format:
    - UID must start with synth_smoke_
    - Email must use RFC 2606 reserved invalid.test domain
    - Successive calls must generate unique identities
    """
    id1 = generate_synthetic_identity()
    id2 = generate_synthetic_identity()

    assert id1["uid"].startswith("synth_smoke_")
    assert id2["uid"].startswith("synth_smoke_")
    assert id1["uid"] != id2["uid"]

    assert id1["email"].endswith("@synthetic.invalid.test")
    assert id2["email"].endswith("@synthetic.invalid.test")
    assert id1["email"] != id2["email"]

    assert "Synthetic Smoke Probe" in id1["display_name"]


def test_dry_run_smoke_test_execution():
    """
    Validates that run_persistence_smoke_test(live=False) runs hermetically
    in-memory through all 6 steps and succeeds with complete cleanup.
    """
    result = run_persistence_smoke_test(live=False)

    assert result["success"] is True
    assert result["cleanup_successful"] is True

    steps = result["steps"]
    assert "step1_create_profile" in steps and steps["step1_create_profile"]["status"] == "PASS"
    assert "step2_update_profile" in steps and steps["step2_update_profile"]["status"] == "PASS"
    assert "step3_save_turn" in steps and steps["step3_save_turn"]["status"] == "PASS"
    assert "step4_retrieve_history" in steps and steps["step4_retrieve_history"]["status"] == "PASS"
    assert "step5_delete_conversation" in steps and steps["step5_delete_conversation"]["status"] == "PASS"
    assert "step6_cleanup_and_verify" in steps and steps["step6_cleanup_and_verify"]["status"] == "PASS"


def test_smoke_test_cleanup_guarantee_on_step_failure():
    """
    Validates that the cleanup block (Step 6) executes unconditionally
    even if an intermediate step raises an exception.
    """
    db = SupabaseChatDatabase(test_mode=True)
    cleanup_called = False
    original_delete = db.delete_user_data

    def tracked_delete(uid: str):
        nonlocal cleanup_called
        cleanup_called = True
        return original_delete(uid)

    db.delete_user_data = tracked_delete

    # Force an error in update_user_profile
    def failing_update(uid: str, display_name: str):
        raise RuntimeError("Simulated failure during profile update")

    db.update_user_profile = failing_update

    with pytest.raises(RuntimeError, match="Simulated failure during profile update"):
        run_persistence_smoke_test(live=False, db_instance=db)

    # Cleanup MUST have executed in the finally block
    assert cleanup_called is True


def test_cli_requires_flag_and_safety_halt(monkeypatch):
    """
    Validates CLI safety guards:
    - Running without flags fails (requires --dry-run or --live).
    - Running --live without ANAHITHA_CONFIRM_LIVE_SMOKE_TEST=true halts safely with code 2.
    """
    # 1. No flags -> argparse exits with code 2
    cmd_no_args = [sys.executable, "scripts/smoke_test_persistence.py"]
    res = subprocess.run(cmd_no_args, capture_output=True, text=True, cwd=".")
    assert res.returncode == 2
    assert "one of the arguments --dry-run --live is required" in res.stderr

    # 2. --live without ANAHITHA_CONFIRM_LIVE_SMOKE_TEST=true -> exits with code 2 (SAFETY HALT)
    monkeypatch.delenv("ANAHITHA_CONFIRM_LIVE_SMOKE_TEST", raising=False)
    cmd_live = [sys.executable, "scripts/smoke_test_persistence.py", "--live"]
    res_live = subprocess.run(cmd_live, capture_output=True, text=True, cwd=".")
    assert res_live.returncode == 2
    assert "[SAFETY HALT]" in res_live.stdout
