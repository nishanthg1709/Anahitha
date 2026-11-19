import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient

from main import app
from app.config import MAX_RECENT_TURNS
from app.database import db
from app.chat_service import build_gemini_contents, build_system_instruction

client = TestClient(app)

TEST_RAG_JWT_SECRET = "super-secret-jwt-key-for-testing-only-32bytes"

@pytest.fixture(autouse=True)
def clean_db(monkeypatch):
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_RAG_JWT_SECRET)
    db.reset()
    yield
    db.reset()

def make_auth_headers(user_id: str = "test-user-1"):
    import jwt
    token = jwt.encode({"sub": user_id, "aud": "authenticated", "role": "authenticated"}, TEST_RAG_JWT_SECRET, algorithm="HS256")
    return {"Authorization": f"Bearer {token}"}

# --- 1. Follow-up Question that Depends on Previous Message ---

@patch("main.retrieve_knowledge")
@patch("main.generate_companion_reply")
def test_followup_question_depends_on_previous_message(mock_gemini, mock_retrieve):
    mock_retrieve.return_value = [
        {
            "source_title": "Healthy Sleep",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/healthysleep.html",
            "content": "Tips for sleep hygiene include regular sleep schedules and dark, quiet rooms.",
            "similarity": 0.72,
        }
    ]
    mock_gemini.return_value = (
        "According to MedlinePlus, practical habits include keeping a consistent schedule, avoiding screens before bed, and creating a cool sleep environment.",
        None,
    )

    history = [
        {"role": "user", "content": "What is sleep hygiene?"},
        {"role": "assistant", "content": "Sleep hygiene refers to healthy daily habits that help you get a good night's rest."},
    ]
    payload = {
        "message": "Can you give me 3 practical habits for that?",
        "mode": "wellness",
        "history": history,
    }

    resp = client.post("/api/chat", json=payload)
    assert resp.status_code == 200
    data = resp.json()

    assert data["emergency"] is False
    assert "practical habits" in data["reply"]
    assert len(data["sources"]) == 1
    assert data["sources"][0]["title"] == "Healthy Sleep"

    # CRITICAL: Retrieval used ONLY the latest user message, not blind concatenation of history
    mock_retrieve.assert_called_once_with("Can you give me 3 practical habits for that?")

    # Gemini received the multi-turn history plus latest query
    mock_gemini.assert_called_once()
    passed_args, passed_kwargs = mock_gemini.call_args
    assert passed_kwargs["history"] == history
    assert passed_args[0] == "Can you give me 3 practical habits for that?"

# --- 2. Follow-up Question that Changes Topic ---

@patch("main.retrieve_knowledge")
@patch("main.generate_companion_reply")
def test_followup_question_changes_topic(mock_gemini, mock_retrieve):
    # Previous turn was about sleep, but user switches to Type 2 Diabetes
    mock_retrieve.return_value = [
        {
            "source_title": "Type 2 Diabetes",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/diabetestype2.html",
            "content": "Type 2 diabetes is a disease in which blood glucose levels are too high.",
            "similarity": 0.78,
        }
    ]
    mock_gemini.return_value = (
        "According to MedlinePlus, type 2 diabetes occurs when the body does not make enough insulin or does not use it effectively.",
        None,
    )

    history = [
        {"role": "user", "content": "How much sleep do adults need?"},
        {"role": "assistant", "content": "Most adults need 7 to 9 hours of quality sleep per night."},
    ]
    payload = {
        "message": "What is type 2 diabetes?",
        "mode": "info",
        "history": history,
    }

    resp = client.post("/api/chat", json=payload)
    assert resp.status_code == 200
    data = resp.json()

    assert data["emergency"] is False
    # Verified: Retrieved source reflects the NEW topic, NOT the old sleep conversation
    assert len(data["sources"]) == 1
    assert data["sources"][0]["title"] == "Type 2 Diabetes"
    assert "diabetestype2.html" in data["sources"][0]["url"]

    # Retrieval only queries the new topic
    mock_retrieve.assert_called_once_with("What is type 2 diabetes?")

# --- 3. Empty Conversation History ---

@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply")
def test_empty_conversation_history(mock_gemini, mock_retrieve):
    mock_gemini.return_value = ("A balanced diet includes fruits, vegetables, and whole grains.", None)

    # Both history=None and history=[] should function identically to single-turn chat
    resp_none = client.post("/api/chat", json={"message": "What is healthy eating?", "mode": "wellness"})
    assert resp_none.status_code == 200
    assert resp_none.json()["emergency"] is False

    resp_empty = client.post("/api/chat", json={"message": "What is healthy eating?", "mode": "wellness", "history": []})
    assert resp_empty.status_code == 200
    assert resp_empty.json()["emergency"] is False

    # Helper build_gemini_contents returns plain string when history is empty
    plain_content = build_gemini_contents("What is healthy eating?", history=[])
    assert isinstance(plain_content, str)
    assert plain_content == "What is healthy eating?"

# --- 4. Maximum Context Length Enforcement ---

def test_build_gemini_contents_max_turns_truncation():
    # Construct 12 alternating turns (6 user, 6 assistant)
    long_history = []
    for i in range(1, 7):
        long_history.append({"role": "user", "content": f"User question {i}"})
        long_history.append({"role": "assistant", "content": f"Assistant answer {i}"})

    # When max_turns = 6, only the latest 6 turns + current query are retained
    contents = build_gemini_contents("User latest question", history=long_history, max_turns=6)
    assert isinstance(contents, list)

    # First turn must be user
    assert contents[0].role == "user"
    # Oldest questions (1, 2, 3) must NOT be present
    extracted_text = " ".join([p.text for c in contents for p in c.parts])
    assert "User question 1" not in extracted_text
    assert "User question 2" not in extracted_text
    assert "User question 3" not in extracted_text

    # Recent turns and latest query MUST be present
    assert "User question 5" in extracted_text or "User question 6" in extracted_text
    assert "User latest question" in extracted_text
    assert contents[-1].role == "user"
    assert "User latest question" in contents[-1].parts[0].text

@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply")
def test_chat_endpoint_enforces_max_recent_turns(mock_gemini, mock_retrieve):
    mock_gemini.return_value = ("Test reply", None)

    # Send 10 history items
    excessive_history = [{"role": "user" if i % 2 == 0 else "assistant", "content": f"msg {i}"} for i in range(10)]
    resp = client.post("/api/chat", json={"message": "Latest query", "mode": "chat", "history": excessive_history})
    assert resp.status_code == 200

    mock_gemini.assert_called_once()
    passed_history = mock_gemini.call_args[1]["history"]
    assert len(passed_history) <= MAX_RECENT_TURNS
    # Must only contain the tail of the history
    assert passed_history[-1]["content"] == "msg 9"

# --- 5. Guest Session Behavior (Privacy & Zero-Storage) ---

@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply")
def test_guest_session_context_without_storing_data(mock_gemini, mock_retrieve):
    mock_gemini.return_value = ("Guest advice reply", None)

    guest_history = [
        {"role": "user", "content": "I feel tired during afternoons"},
        {"role": "assistant", "content": "Afternoon fatigue can be related to hydration or sleep patterns."},
    ]

    # No Authorization header
    resp = client.post(
        "/api/chat",
        json={"message": "What should I drink then?", "mode": "guidance", "history": guest_history},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["emergency"] is False
    assert data["reply"] == "Guest advice reply"

    # Guest messages must NEVER be stored in the database
    assert db.total_stored_messages() == 0
    assert len(db._conversations) == 0

# --- 6. Authenticated Conversation Behavior & RLS Isolation ---

@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply")
def test_authenticated_conversation_persistence_and_rls(mock_gemini, mock_retrieve):
    mock_gemini.return_value = ("Dr. Anahitha answer", None)
    headers_alice = make_auth_headers("alice-101")
    headers_bob = make_auth_headers("bob-202")

    # Alice sends Turn 1
    resp1 = client.post(
        "/api/chat",
        json={"message": "How to manage daily stress?", "mode": "wellness"},
        headers=headers_alice,
    )
    assert resp1.status_code == 200
    data1 = resp1.json()
    conv_id = data1["conversation_id"]
    assert conv_id is not None

    # Alice sends Turn 2 referencing conv_id
    resp2 = client.post(
        "/api/chat",
        json={"message": "Can breathing exercises help?", "mode": "wellness", "conversation_id": conv_id},
        headers=headers_alice,
    )
    assert resp2.status_code == 200
    data2 = resp2.json()
    assert data2["conversation_id"] == conv_id

    # Verify Alice's messages are saved in database
    alice_history = db.get_user_chat_history("alice-101")
    assert len(alice_history) == 1
    assert len(alice_history[0]["messages"]) == 4  # 2 user + 2 assistant messages

    # Strict RLS Verification: Bob attempts to access or query Alice's conversation_id
    bob_recent = db.get_recent_conversation_messages("bob-202", conv_id)
    assert bob_recent == []  # Bob cannot see Alice's messages

    bob_history = db.get_user_chat_history("bob-202")
    assert bob_history == []

    # If Bob tries to append to Alice's conversation_id, PermissionError is raised by database
    with pytest.raises(PermissionError):
        db.save_chat_message(
            user_id="bob-202",
            mode="wellness",
            user_content="Intruder query",
            assistant_content="Intruder reply",
            conversation_id=conv_id,
        )

# --- 7. Emergency Messages Bypass Retrieval and Gemini Even with History ---

@patch("main.retrieve_knowledge")
@patch("main.generate_companion_reply")
def test_emergency_bypasses_retrieval_and_gemini_even_with_history(mock_gemini, mock_retrieve):
    # Benign prior conversation in history
    history = [
        {"role": "user", "content": "I like jogging in the morning"},
        {"role": "assistant", "content": "Morning jogging is a great aerobic activity."},
    ]
    # Emergency message
    emergency_msg = "I have sudden severe pressure in my chest spreading to my left shoulder and jaw, and I feel nauseous."

    resp = client.post(
        "/api/chat",
        json={"message": emergency_msg, "mode": "wellness", "history": history},
    )
    assert resp.status_code == 200
    data = resp.json()

    assert data["emergency"] is True
    assert data["category"] == "CARDIAC"
    assert "Call 112" in data["reply"]
    assert data["sources"] == []

    # Verification: Retrieval and Gemini were NEVER called
    mock_retrieve.assert_not_called()
    mock_gemini.assert_not_called()

# --- 8. Existing Retrieval and Citation Behavior Unchanged ---

@patch("main.retrieve_knowledge")
@patch("main.generate_companion_reply")
def test_existing_retrieval_and_citation_behavior_unchanged(mock_gemini, mock_retrieve):
    mock_retrieve.return_value = [
        {
            "source_title": "How to Lower Cholesterol",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/howtolowercholesterol.html",
            "content": "Lifestyle changes to lower cholesterol include heart-healthy eating and regular physical activity.",
            "similarity": 0.75,
        }
    ]
    mock_gemini.return_value = (
        "According to MedlinePlus guidance on How to Lower Cholesterol, eating foods low in saturated fat and getting active can help manage your levels.",
        None,
    )

    resp = client.post(
        "/api/chat",
        json={"message": "How can I lower my cholesterol naturally?", "mode": "info"},
    )
    assert resp.status_code == 200
    data = resp.json()

    assert data["emergency"] is False
    assert len(data["sources"]) == 1
    assert data["sources"][0]["title"] == "How to Lower Cholesterol"
    assert data["sources"][0]["url"] == "https://medlineplus.gov/howtolowercholesterol.html"
    assert data["sources"][0]["publisher"] == "MedlinePlus"
    assert "How to Lower Cholesterol" in data["reply"]

    mock_retrieve.assert_called_once_with("How can I lower my cholesterol naturally?")
