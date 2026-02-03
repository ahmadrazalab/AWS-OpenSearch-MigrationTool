#!/bin/bash

# Test AWS credentials and permissions
echo "🔍 Testing AWS Credentials and OpenSearch Permissions"
echo "=================================================="

# Check current AWS identity
echo "Current AWS Identity:"
aws sts get-caller-identity

echo ""
echo "Available AWS Profiles:"
aws configure list-profiles

echo ""
echo "To use a different AWS profile, run:"
echo "export AWS_PROFILE=<profile-name>"
echo "or"
echo "aws configure --profile <profile-name>"

echo ""
echo "Required IAM permissions for OpenSearch operations:"
echo "- es:ESHttpGet"
echo "- es:ESHttpPost" 
echo "- es:ESHttpPut"
echo "- es:ESHttpDelete"
echo "- es:ESHttpHead"

echo ""
echo "Testing OpenSearch connectivity..."

# Test connectivity to both clusters
NEW_HOST="https://vpc-.ap-south-1.es.amazonaws.com"
OLD_HOST="https://search-.ap-south-1.es.amazonaws.com"

echo "Testing NEW cluster connectivity..."
curl -s -o /dev/null -w "Status: %{http_code}\n" "$NEW_HOST"

echo "Testing OLD cluster connectivity..."  
curl -s -o /dev/null -w "Status: %{http_code}\n" "$OLD_HOST"
