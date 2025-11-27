#!/usr/bin/env python3
import os, sys, re

ROOT = os.path.dirname(os.path.dirname(__file__))  # repo root
FRONTEND_DIRS = ["frontend", "web", "nextjs"]
needle = "SUPABASE_SERVICE_ROLE_KEY"
found = []

for d in FRONTEND_DIRS:
    p = os.path.join(ROOT, d)
    if not os.path.exists(p):
        continue
    for root, _, files in os.walk(p):
        for f in files:
            if f.endswith((".js", ".ts", ".tsx", ".jsx", ".env", ".json")):
                fp = os.path.join(root, f)
                try:
                    with open(fp, "r", encoding="utf-8") as fh:
                        txt = fh.read()
                        if needle in txt:
                            found.append(fp)
                except Exception:
                    pass

if found:
    print("ERROR: Found SUPABASE_SERVICE_ROLE_KEY references in frontend files:")
    for x in found:
        print(" -", x)
    sys.exit(2)
print("OK: No SUPABASE_SERVICE_ROLE_KEY found in frontend folders.")
