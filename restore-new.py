import boto3
import requests
from requests_aws4auth import AWS4Auth

# ================= CONFIGURATION =================
# 1. AWS Region (e.g., us-east-1, ap-south-1)
REGION = 'ap-south-1' 
SERVICE = 'es'

# 2. Your NEW OpenSearch Domain Endpoint (Target)
HOST = 'https://vpc-oss.ap-south-1.es.amazonaws.com' 

# 3. Your Specific Migration Details
REPO_NAME = 'migration-repo'
SNAPSHOT_NAME = 'full-backup-snapshot-dec10-230'
INDICES = "*,-.*"  # Restore all indices except system indices (starting with .)

# =================================================

def trigger_restore():
    # Authenticate using your local AWS CLI credentials
    credentials = boto3.Session().get_credentials()
    awsauth = AWS4Auth(credentials.access_key, credentials.secret_key, 
                       REGION, SERVICE, session_token=credentials.token)

    # Build URL: /_snapshot/<repo>/<snapshot>/_restore
    url = f'{HOST}/_snapshot/{REPO_NAME}/{SNAPSHOT_NAME}/_restore'
    
    # Settings for the restore
    payload = {
        "indices": INDICES,  # "*,-.*" excludes system indices to prevent permission errors
        "include_global_state": False,  # Safety: Don't overwrite cluster settings
        "ignore_unavailable": True      # Safety: Don't fail if one index is missing
    }
    
    headers = {"Content-Type": "application/json"}
    
    print(f"--- STARTING RESTORE ---")
    print(f"Target: {HOST}")
    print(f"Repo:   {REPO_NAME}")
    print(f"Snap:   {SNAPSHOT_NAME}")
    print(f"Indices: {INDICES}")
    print("-" * 30)
    
    try:
        r = requests.post(url, auth=awsauth, json=payload, headers=headers)
        
        print(f"Status Code: {r.status_code}")
        print(f"Response: {r.text}")
        
        if r.status_code == 200:
            print("\n✅ SUCCESS: Restore operation initiated.")
            print("Monitor progress in Dev Tools with: GET _cat/recovery?v")
        elif r.status_code == 404:
            print("\n❌ ERROR: Repository or Snapshot not found.")
            print("Double check if the REPO_NAME is definitely correct.")
            print("Run 'GET _snapshot/_all' in Dev Tools to see valid repo names.")
        elif r.status_code == 500:
             print("\n❌ ERROR: S3 Permission Issue.")
             print("This confirms the IAM Role/S3 policy issue we discussed earlier still exists.")
        else:
            print("\n❌ FAILED. See error message above.")
            
    except Exception as e:
        print(f"Connection Error: {e}")

if __name__ == "__main__":
    trigger_restore()
