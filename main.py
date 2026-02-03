from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import boto3
import requests
from requests_aws4auth import AWS4Auth
import os
from dotenv import load_dotenv
import json
from datetime import datetime
import subprocess
import sys

# Load environment variables
load_dotenv()

app = FastAPI(title="OpenSearch Migration Tool", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models for request/response
class RegisterRepoRequest(BaseModel):
    endpoint_type: str  # "old" or "new"
    repo_name: Optional[str] = None
    
class TakeSnapshotRequest(BaseModel):
    endpoint_type: str  # "old" or "new"
    repo_name: str
    snapshot_name: Optional[str] = None
    indices: Optional[str] = None

class RestoreSnapshotRequest(BaseModel):
    repo_name: str
    snapshot_name: str
    indices: Optional[str] = None
    restore_option: str = "all"  # "all" or "specific"
    rename_option: str = "no_rename"  # "no_rename", "prefix", "regex"
    index_prefix: Optional[str] = None
    rename_pattern: Optional[str] = None
    rename_replacement: Optional[str] = None

class OperationResponse(BaseModel):
    success: bool
    message: str
    details: Optional[dict] = None

# Helper function to get AWS authentication
def get_aws_auth():
    region = os.getenv('REGION', 'ap-south-1')
    service = os.getenv('SERVICE', 'es')
    
    try:
        # Get AWS credentials from the environment
        session = boto3.Session()
        credentials = session.get_credentials()
        
        if not credentials:
            raise Exception("No AWS credentials found. Please configure AWS CLI with 'aws configure' or set environment variables.")
        
        if not credentials.access_key:
            raise Exception("AWS access key not found in credentials.")
            
        return AWS4Auth(
            credentials.access_key,
            credentials.secret_key,
            region,
            service,
            session_token=credentials.token
        )
    except Exception as e:
        raise Exception(f"Failed to get AWS authentication: {str(e)}")

# Helper function to get OpenSearch host based on type
def get_opensearch_host(endpoint_type: str):
    if endpoint_type == "old":
        return os.getenv('OLD_OPENSEARCH_HOST')
    elif endpoint_type == "new":
        return os.getenv('NEW_OPENSEARCH_HOST')
    else:
        raise ValueError("endpoint_type must be 'old' or 'new'")

@app.post("/api/register-repo", response_model=OperationResponse)
async def register_repository(request: RegisterRepoRequest):
    """Register S3 repository with OpenSearch cluster"""
    try:
        awsauth = get_aws_auth()
        host = get_opensearch_host(request.endpoint_type)
        
        # Use repo_name from request or default
        repo_name = getattr(request, 'repo_name', None) or 'migration-repo'
        url = f'{host}/_snapshot/{repo_name}'
        
        payload = {
            "type": "s3",
            "settings": {
                "bucket": os.getenv('BUCKET_NAME'),
                "region": os.getenv('REGION'),
                "role_arn": os.getenv('ROLE_ARN')
            }
        }
        
        headers = {"Content-Type": "application/json"}
        response = requests.put(url, auth=awsauth, json=payload, headers=headers)
        
        if response.status_code in [200, 201]:
            return OperationResponse(
                success=True,
                message=f"Repository '{repo_name}' registered successfully on {request.endpoint_type} cluster",
                details={"status_code": response.status_code, "repo_name": repo_name, "response": response.json()}
            )
        else:
            return OperationResponse(
                success=False,
                message=f"Failed to register repository: {response.text}",
                details={"status_code": response.status_code}
            )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/take-snapshot", response_model=OperationResponse)
async def take_snapshot(request: TakeSnapshotRequest):
    """Take a snapshot of specified indices"""
    try:
        awsauth = get_aws_auth()
        host = get_opensearch_host(request.endpoint_type)
        
        repo_name = request.repo_name
        
        # Generate snapshot name if not provided
        if not request.snapshot_name:
            timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
            snapshot_name = f"{os.getenv('DEFAULT_SNAPSHOT_PREFIX', 'snapshot')}-{timestamp}"
        else:
            snapshot_name = request.snapshot_name
            
        url = f'{host}/_snapshot/{repo_name}/{snapshot_name}'
        
        payload = {}
        if request.indices:
            payload["indices"] = request.indices
        else:
            payload["indices"] = os.getenv('DEFAULT_INDICES', '*')
            
        payload["include_global_state"] = False
        payload["ignore_unavailable"] = True
        
        headers = {"Content-Type": "application/json"}
        response = requests.put(url, auth=awsauth, json=payload, headers=headers)
        
        if response.status_code in [200, 201]:
            return OperationResponse(
                success=True,
                message=f"Snapshot '{snapshot_name}' initiated successfully",
                details={
                    "snapshot_name": snapshot_name,
                    "indices": payload["indices"],
                    "status_code": response.status_code,
                    "response": response.json()
                }
            )
        else:
            return OperationResponse(
                success=False,
                message=f"Failed to take snapshot: {response.text}",
                details={"status_code": response.status_code}
            )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/restore-snapshot", response_model=OperationResponse)
async def restore_snapshot(request: RestoreSnapshotRequest):
    """Restore a snapshot to the new OpenSearch cluster"""
    try:
        awsauth = get_aws_auth()
        host = get_opensearch_host("new")  # Always restore to new cluster
        
        repo_name = request.repo_name
        url = f'{host}/_snapshot/{repo_name}/{request.snapshot_name}/_restore'
        
        payload = {
            "include_global_state": False,
            "ignore_unavailable": True
        }
        
        # Handle restore options
        if request.restore_option == "specific" and request.indices:
            payload["indices"] = request.indices
        elif request.restore_option == "all":
            # Restore all indices except system indices (those starting with .)
            # This prevents permission errors with system indices
            payload["indices"] = "*,-.*"
        else:
            # Fallback to default indices
            payload["indices"] = os.getenv('DEFAULT_INDICES', '*')
        
        # Handle rename options
        if request.rename_option == "prefix" and request.index_prefix:
            payload["rename_pattern"] = "(.+)"
            payload["rename_replacement"] = f"{request.index_prefix}$1"
        elif request.rename_option == "regex" and request.rename_pattern and request.rename_replacement:
            payload["rename_pattern"] = request.rename_pattern
            payload["rename_replacement"] = request.rename_replacement
        
        headers = {"Content-Type": "application/json"}
        response = requests.post(url, auth=awsauth, json=payload, headers=headers)
        
        if response.status_code in [200, 201]:
            return OperationResponse(
                success=True,
                message=f"Snapshot '{request.snapshot_name}' restore initiated successfully",
                details={
                    "snapshot_name": request.snapshot_name,
                    "restore_option": request.restore_option,
                    "rename_option": request.rename_option,
                    "indices": payload.get("indices", "All indices"),
                    "rename_pattern": payload.get("rename_pattern"),
                    "rename_replacement": payload.get("rename_replacement"),
                    "status_code": response.status_code,
                    "response": response.json()
                }
            )
        else:
            return OperationResponse(
                success=False,
                message=f"Failed to restore snapshot: {response.text}",
                details={"status_code": response.status_code}
            )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/snapshots/{endpoint_type}/{repo_name}")
async def list_snapshots(endpoint_type: str, repo_name: str):
    """List all snapshots in the repository"""
    try:
        awsauth = get_aws_auth()
        host = get_opensearch_host(endpoint_type)
        
        url = f'{host}/_snapshot/{repo_name}/_all'
        response = requests.get(url, auth=awsauth)
        
        if response.status_code == 200:
            return response.json()
        else:
            raise HTTPException(status_code=response.status_code, detail=response.text)
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/repositories/{endpoint_type}")
async def list_repositories(endpoint_type: str):
    """List all repositories in the OpenSearch cluster"""
    try:
        awsauth = get_aws_auth()
        host = get_opensearch_host(endpoint_type)
        
        url = f'{host}/_snapshot'
        response = requests.get(url, auth=awsauth)
        
        if response.status_code == 200:
            return response.json()
        else:
            raise HTTPException(status_code=response.status_code, detail=response.text)
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/repositories/{endpoint_type}/{repo_name}")
async def delete_repository(endpoint_type: str, repo_name: str):
    """Delete a repository from the OpenSearch cluster"""
    try:
        awsauth = get_aws_auth()
        host = get_opensearch_host(endpoint_type)
        
        url = f'{host}/_snapshot/{repo_name}'
        response = requests.delete(url, auth=awsauth)
        
        if response.status_code in [200, 201]:
            return OperationResponse(
                success=True,
                message=f"Repository '{repo_name}' deleted successfully from {endpoint_type} cluster",
                details={"status_code": response.status_code}
            )
        else:
            return OperationResponse(
                success=False,
                message=f"Failed to delete repository: {response.text}",
                details={"status_code": response.status_code}
            )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/environment")
async def get_environment_info():
    """Get environment configuration information"""
    return {
        "region": os.getenv('REGION'),
        "bucket_name": os.getenv('BUCKET_NAME'),
        "role_arn": os.getenv('ROLE_ARN'),
        "default_snapshot_prefix": os.getenv('DEFAULT_SNAPSHOT_PREFIX'),
        "default_indices": os.getenv('DEFAULT_INDICES'),
        "old_opensearch_host": os.getenv('OLD_OPENSEARCH_HOST'),
        "new_opensearch_host": os.getenv('NEW_OPENSEARCH_HOST')
    }

@app.get("/api/cluster-stats/{endpoint_type}")
async def get_cluster_stats(endpoint_type: str):
    """Get detailed cluster statistics and health information"""
    try:
        awsauth = get_aws_auth()
        host = get_opensearch_host(endpoint_type)
        
        # Get cluster stats
        stats_url = f'{host}/_cluster/stats'
        health_url = f'{host}/_cluster/health'
        
        stats_response = requests.get(stats_url, auth=awsauth)
        health_response = requests.get(health_url, auth=awsauth)
        
        result = {}
        
        if stats_response.status_code == 200:
            result['stats'] = stats_response.json()
        else:
            result['stats_error'] = f"Failed to get stats: {stats_response.text}"
            
        if health_response.status_code == 200:
            result['health'] = health_response.json()
        else:
            result['health_error'] = f"Failed to get health: {health_response.text}"
            
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

@app.get("/api/check-auth")
async def check_authentication():
    """Check AWS authentication and OpenSearch connectivity"""
    try:
        # Test AWS credentials
        session = boto3.Session()
        credentials = session.get_credentials()
        
        if not credentials:
            return {
                "aws_auth": False,
                "error": "No AWS credentials found. Please run 'aws configure' or set AWS environment variables.",
                "opensearch_connectivity": {}
            }
        
        # Get caller identity
        sts = session.client('sts')
        identity = sts.get_caller_identity()
        
        # Test OpenSearch connectivity
        awsauth = get_aws_auth()
        connectivity = {}
        
        for endpoint_type in ["old", "new"]:
            try:
                host = get_opensearch_host(endpoint_type)
                url = f'{host}/_cluster/health'
                response = requests.get(url, auth=awsauth, timeout=10)
                connectivity[endpoint_type] = {
                    "status": response.status_code,
                    "accessible": response.status_code == 200,
                    "error": None if response.status_code == 200 else response.text
                }
            except Exception as e:
                connectivity[endpoint_type] = {
                    "status": None,
                    "accessible": False,
                    "error": str(e)
                }
        
        return {
            "aws_auth": True,
            "identity": identity,
            "opensearch_connectivity": connectivity
        }
        
    except Exception as e:
        return {
            "aws_auth": False,
            "error": str(e),
            "opensearch_connectivity": {}
        }

# Serve React app
app.mount("/", StaticFiles(directory="frontend/dist", html=True), name="static")

@app.exception_handler(404)
async def not_found_handler(request: Request, exc):
    """Serve React app for any route not handled by API"""
    return FileResponse("frontend/dist/index.html")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
