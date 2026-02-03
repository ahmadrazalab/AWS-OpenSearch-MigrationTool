
import boto3
import requests
from requests_aws4auth import AWS4Auth

# --- CONFIGURATION ---
region = 'ap-south-1'  # Change to your region
service = 'es'

credentials = boto3.Session().get_credentials()
awsauth = AWS4Auth(
    credentials.access_key,
    credentials.secret_key,
    region,
    service,
    session_token=credentials.token
)

# The OpenSearch Endpoint
host = 'https://vpc-oss-.ap-south-1.es.amazonaws.com'

repo_name = 'opensearch-index-backup'
repo_path = f'_snapshot/{repo_name}'

role_arn = 'arn:aws:iam::xxxx:role/OpenSearch-Role'
bucket_name = 'opensearch-index-backup'

url = f'{host}/{repo_path}'

payload = {
    "type": "s3",
    "settings": {
        "bucket": bucket_name,
        "base_path": "oss-prod-pgdataoss-snaps",
        "region": region,
        "role_arn": role_arn
    }
}

headers = {"Content-Type": "application/json"}

r = requests.put(url, auth=awsauth, json=payload, headers=headers)

print(f"Status: {r.status_code}")
print(r.text)

