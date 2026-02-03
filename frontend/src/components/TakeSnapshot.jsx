import { useState, useEffect } from 'react'
import {
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Box,
  Chip,
  Grid
} from '@mui/material'
import { CameraAlt } from '@mui/icons-material'
import axios from 'axios'

const TakeSnapshot = () => {
  const [endpointType, setEndpointType] = useState('')
  const [selectedRepo, setSelectedRepo] = useState('')
  const [snapshotName, setSnapshotName] = useState('')
  const [indices, setIndices] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingRepos, setLoadingRepos] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [repositories, setRepositories] = useState({})

  useEffect(() => {
    if (endpointType) {
      fetchRepositories()
    }
  }, [endpointType])

  const fetchRepositories = async () => {
    if (!endpointType) return
    
    setLoadingRepos(true)
    try {
      const response = await axios.get(`/api/repositories/${endpointType}`)
      setRepositories(response.data)
      // Auto-select first repo if only one exists
      const repoNames = Object.keys(response.data)
      if (repoNames.length === 1) {
        setSelectedRepo(repoNames[0])
      }
    } catch (err) {
      console.error('Failed to fetch repositories:', err)
      setRepositories({})
    } finally {
      setLoadingRepos(false)
    }
  }

  const handleSubmit = async () => {
    if (!endpointType) {
      setError('Please select an endpoint type')
      return
    }

    if (!selectedRepo) {
      setError('Please select a repository')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const response = await axios.post('/api/take-snapshot', {
        endpoint_type: endpointType,
        repo_name: selectedRepo,
        snapshot_name: snapshotName || undefined,
        indices: indices || undefined
      })
      
      setResult(response.data)
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="h5" component="h2" gutterBottom>
          Take Snapshot
        </Typography>
        
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Create a snapshot of your indices for backup or migration purposes.
        </Typography>

        <Grid container spacing={2} sx={{ mt: 2 }}>
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel>Source Endpoint</InputLabel>
              <Select
                value={endpointType}
                label="Source Endpoint"
                onChange={(e) => setEndpointType(e.target.value)}
              >
                <MenuItem value="old">
                  <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                    <span>Source Cluster</span>
                    <Chip size="small" label="Old" sx={{ ml: 1 }} color="warning" />
                  </Box>
                </MenuItem>
                <MenuItem value="new">
                  <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                    <span>Target Cluster</span>
                    <Chip size="small" label="New" sx={{ ml: 1 }} color="success" />
                  </Box>
                </MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel>Repository</InputLabel>
              <Select
                value={selectedRepo}
                label="Repository"
                onChange={(e) => setSelectedRepo(e.target.value)}
                disabled={!endpointType || loadingRepos}
              >
                {loadingRepos ? (
                  <MenuItem disabled>
                    <CircularProgress size={20} sx={{ mr: 1 }} />
                    Loading repositories...
                  </MenuItem>
                ) : Object.keys(repositories).length === 0 ? (
                  <MenuItem disabled>No repositories found</MenuItem>
                ) : (
                  Object.keys(repositories).map((repoName) => (
                    <MenuItem key={repoName} value={repoName}>
                      {repoName}
                    </MenuItem>
                  ))
                )}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Snapshot Name"
              value={snapshotName}
              onChange={(e) => setSnapshotName(e.target.value)}
              placeholder="Leave empty to auto-generate"
              helperText="If empty, a timestamp-based name will be generated"
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Indices to Snapshot"
              value={indices}
              onChange={(e) => setIndices(e.target.value)}
              placeholder="e.g., fraudulents*,refunds-* or leave empty for default"
              helperText="Comma-separated list of index patterns. Leave empty to use default indices from .env"
            />
          </Grid>
        </Grid>

        <Box sx={{ mt: 3, mb: 3 }}>
          <Button
            variant="contained"
            startIcon={loading ? <CircularProgress size={20} /> : <CameraAlt />}
            onClick={handleSubmit}
            disabled={loading || !endpointType || !selectedRepo}
            fullWidth
          >
            {loading ? 'Taking Snapshot...' : 'Take Snapshot'}
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {result && (
          <Alert severity={result.success ? 'success' : 'error'}>
            <Typography variant="h6">{result.message}</Typography>
            {result.details && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2">
                  Snapshot Name: <strong>{result.details.snapshot_name}</strong>
                </Typography>
                <Typography variant="body2">
                  Indices: <strong>{result.details.indices}</strong>
                </Typography>
                <Typography variant="body2">
                  Status Code: {result.details.status_code}
                </Typography>
              </Box>
            )}
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}

export default TakeSnapshot
