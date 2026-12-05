#!/bin/bash
# GIT_ASKPASS helper — prints the github token from credentials file.
# Never echoes anything else. Token is NOT logged by git.
# Called by git as: <script> "Username for '...':" and <script> "Password for '...':"
python3 -c "import json; print(json.load(open('/home/z/my-project/scripts/.credentials.json'))['github_token'])"
