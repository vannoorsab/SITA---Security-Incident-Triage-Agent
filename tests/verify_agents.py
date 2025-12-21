import requests
import sys

AGENTS = {
    "analyzer": "http://localhost:8001/health",
    "orchestrator": "http://localhost:8000/health",
    "attack_chain": "http://localhost:8006/docs", #/health might not be implemented, checking docs or root
    "prediction": "http://localhost:8007/docs",
    "alerting": "http://localhost:8008/docs",
    "learning": "http://localhost:8009/docs",
    # Add others as needed
}

def check_agents():
    print("Verifying SITA Agents...")
    failed = []
    for name, url in AGENTS.items():
        try:
            # simple GET
            resp = requests.get(url, timeout=2)
            if resp.status_code == 200:
                print(f"[OK] {name}")
            else:
                print(f"[FAIL] {name} (Status: {resp.status_code})")
                failed.append(name)
        except Exception as e:
            print(f"[ERR] {name} ({str(e)})")
            failed.append(name)
    
    if failed:
        sys.exit(1)
    print("All checks passed.")

if __name__ == "__main__":
    check_agents()
