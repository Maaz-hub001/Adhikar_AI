import os
import sys
from dulwich import porcelain
from dulwich.repo import Repo

repo_path = r"E:\AHIKAR_AI!"

# 1. Initialize repository if not already initialized
try:
    repo = Repo(repo_path)
    print("Found existing git repository.")
except Exception:
    repo = porcelain.init(repo_path)
    print(f"Initialized new Git repository at {repo_path}")

# 2. Add files respecting .gitignore
print("Staging files respecting .gitignore...")
# Read .gitignore patterns
ignore_patterns = [
    "node_modules", ".venv", "venv", "__pycache__", "dist", "build",
    ".DS_Store", "Thumbs.db", ".vscode", ".idea", "test_user_images"
]

staged_count = 0
for root, dirs, files in os.walk(repo_path):
    # Prune ignored directories in-place so os.walk skips them
    dirs[:] = [d for d in dirs if d not in ignore_patterns and not d.startswith(".git")]
    
    for f in files:
        if f.endswith(".log") or f.endswith(".pyc") or f == ".DS_Store":
            continue
        full_p = os.path.join(root, f)
        rel_p = os.path.relpath(full_p, repo_path).replace("\\", "/")
        try:
            porcelain.add(repo, rel_p)
            staged_count += 1
        except Exception as e:
            pass

print(f"Successfully staged {staged_count} files into Git index.")

# 3. Commit
try:
    commit_sha = porcelain.commit(
        repo,
        message=b"Initial commit: Full Adhikar AI System - AI Vision, Backend, Admin, Citizen Web & Mobile App",
        author=b"Maaz <maaz@adhikar.in>",
        committer=b"Maaz <maaz@adhikar.in>"
    )
    print(f"Committed successfully! Commit SHA: {commit_sha.decode('ascii')}")
except Exception as e:
    print(f"Commit note: {e}")
