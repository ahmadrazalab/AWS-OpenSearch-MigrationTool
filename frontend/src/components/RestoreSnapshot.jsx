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
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  Divider,
  FormHelperText
} from '@mui/material'
import { Restore, Refresh } from '@mui/icons-material'
import axios from 'axios'

const RestoreSnapshot = () => {
  const [selectedRepo, setSelectedRepo] = useState('')
  const [snapshotName, setSnapshotName] = useState('')
  const [indices, setIndices] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingSnapshots, setLoadingSnapshots] = useState(false)
  const [loadingRepos, setLoadingRepos] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [snapshots, setSnapshots] = useState([])
  const [repositories, setRepositories] = useState({})
  
  // New restore options
  const [restoreOption, setRestoreOption] = useState('all') // 'all', 'specific'
  const [renameOption, setRenameOption] = useState('no_rename') // 'no_rename', 'prefix', 'regex'
  const [indexPrefix, setIndexPrefix] = useState('restored_')
  const [renamePattern, setRenamePattern] = useState('')
  const [renameReplacement, setRenameReplacement] = useState('')

  const fetchRepositories = async () => {
    setLoadingRepos(true)
    try {
      const response = await axios.get('/api/repositories/old') // Source repos for restore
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

  const fetchSnapshots = async () => {
    if (!selectedRepo) return
    
    setLoadingSnapshots(true)
    try {
      const response = await axios.get(`/api/snapshots/old/${selectedRepo}`)
      setSnapshots(response.data.snapshots || [])
    } catch (err) {
      console.error('Failed to fetch snapshots:', err)
      setSnapshots([])
    } finally {
      setLoadingSnapshots(false)
    }
  }

  useEffect(() => {
    fetchRepositories()
  }, [])

  useEffect(() => {
    if (selectedRepo) {
      fetchSnapshots()
    }
  }, [selectedRepo])

  const handleSubmit = async () => {
    if (!selectedRepo) {
      setError('Please select a repository')
      return
    }

    if (!snapshotName) {
      setError('Please enter or select a snapshot name')
      return
    }

    if (restoreOption === 'specific' && !indices.trim()) {
      setError('Please specify indices to restore')
      return
    }

    if (renameOption === 'regex' && (!renamePattern || !renameReplacement)) {
      setError('Please provide both pattern and replacement for regex renaming')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const payload = {
        repo_name: selectedRepo,
        snapshot_name: snapshotName,
        restore_option: restoreOption,
        rename_option: renameOption
      }

      // Add indices if specific restore is selected
      if (restoreOption === 'specific') {
        payload.indices = indices
      }

      // Add rename options
      if (renameOption === 'prefix') {
        payload.index_prefix = indexPrefix
      } else if (renameOption === 'regex') {
        payload.rename_pattern = renamePattern
        payload.rename_replacement = renameReplacement
      }

      const response = await axios.post('/api/restore-snapshot', payload)
      
      setResult(response.data)
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
    } finally {
      setLoading(false)
    }
  }

  const selectSnapshot = (snapshot) => {
    setSnapshotName(snapshot.snapshot)
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="h5" component="h2" gutterBottom>
          Restore Snapshot
        </Typography>
        
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Restore a snapshot to the new OpenSearch cluster. This will always restore to the target cluster.
        </Typography>

        <Grid container spacing={3} sx={{ mt: 2 }}>
          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>
              Restore Configuration
            </Typography>
            
            <Box sx={{ mb: 2 }}>
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Source Repository</InputLabel>
                <Select
                  value={selectedRepo}
                  label="Source Repository"
                  onChange={(e) => setSelectedRepo(e.target.value)}
                  disabled={loadingRepos}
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

              <TextField
                fullWidth
                label="Snapshot Name"
                value={snapshotName}
                onChange={(e) => setSnapshotName(e.target.value)}
                placeholder="Enter snapshot name"
                helperText="Select from the list or enter manually"
                disabled={!selectedRepo}
              />
            </Box>

            {/* Restore Options */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                Restore Options
              </Typography>
              
              <Alert severity="info" sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight={600}>Note about system indices:</Typography>
                <Typography variant="body2">
                  System indices starting with "." (like .kibana, .security) are automatically excluded 
                  to prevent permission errors during restore operations.
                </Typography>
              </Alert>
              
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Restore Option</InputLabel>
                <Select
                  value={restoreOption}
                  label="Restore Option"
                  onChange={(e) => setRestoreOption(e.target.value)}
                >
                  <MenuItem value="all">Restore all indices (excludes system indices starting with .)</MenuItem>
                  <MenuItem value="specific">Restore specific indices</MenuItem>
                </Select>
                <FormHelperText>
                  System indices (starting with .) are automatically excluded to prevent permission errors
                </FormHelperText>
              </FormControl>

              {restoreOption === 'specific' && (
                <TextField
                  fullWidth
                  label="Specific Indices"
                  value={indices}
                  onChange={(e) => setIndices(e.target.value)}
                  placeholder="e.g., fraudulents*,refunds-*"
                  helperText="Comma-separated list of index patterns to restore"
                  sx={{ mb: 2 }}
                />
              )}
            </Box>

            {/* Rename Options */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                Rename Restored Indices
              </Typography>
              
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Rename Option</InputLabel>
                <Select
                  value={renameOption}
                  label="Rename Option"
                  onChange={(e) => setRenameOption(e.target.value)}
                >
                  <MenuItem value="no_rename">Do not rename</MenuItem>
                  <MenuItem value="prefix">Add prefix to restored index names</MenuItem>
                  <MenuItem value="regex">Rename using regular expression (Advanced)</MenuItem>
                </Select>
              </FormControl>

              {renameOption === 'prefix' && (
                <TextField
                  fullWidth
                  label="Index Name Prefix"
                  value={indexPrefix}
                  onChange={(e) => setIndexPrefix(e.target.value)}
                  placeholder="restored_"
                  helperText="A prefix will be added to any restored index names"
                  sx={{ mb: 2 }}
                />
              )}

              {renameOption === 'regex' && (
                <Box>
                  <TextField
                    fullWidth
                    label="Rename Pattern (Regex)"
                    value={renamePattern}
                    onChange={(e) => setRenamePattern(e.target.value)}
                    placeholder="(.+)"
                    helperText="Regular expression pattern to match index names"
                    sx={{ mb: 2 }}
                  />
                  <TextField
                    fullWidth
                    label="Replacement Pattern"
                    value={renameReplacement}
                    onChange={(e) => setRenameReplacement(e.target.value)}
                    placeholder="restored_$1"
                    helperText="Replacement pattern using capture groups ($1, $2, etc.)"
                    sx={{ mb: 2 }}
                  />
                </Box>
              )}
            </Box>

            <Box sx={{ mb: 3 }}>
              <Chip 
                label="Target: New OpenSearch Cluster" 
                color="primary" 
                variant="outlined" 
                sx={{ mb: 2 }}
              />
              <Button
                variant="contained"
                startIcon={loading ? <CircularProgress size={20} /> : <Restore />}
                onClick={handleSubmit}
                disabled={loading || !selectedRepo || !snapshotName}
                fullWidth
              >
                {loading ? 'Restoring Snapshot...' : 'Restore Snapshot'}
              </Button>
            </Box>
          </Grid>

          <Grid item xs={12} md={6}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ flexGrow: 1 }}>
                Available Snapshots
              </Typography>
              <Button
                startIcon={loadingSnapshots ? <CircularProgress size={16} /> : <Refresh />}
                onClick={fetchSnapshots}
                disabled={loadingSnapshots}
                size="small"
              >
                Refresh
              </Button>
            </Box>

            <Card variant="outlined" sx={{ maxHeight: 300, overflow: 'auto' }}>
              {snapshots.length === 0 ? (
                <Box sx={{ p: 2, textAlign: 'center' }}>
                  <Typography color="text.secondary">
                    {loadingSnapshots ? 'Loading snapshots...' : 'No snapshots found'}
                  </Typography>
                </Box>
              ) : (
                <List dense>
                  {snapshots.map((snapshot, index) => (
                    <Box key={snapshot.snapshot}>
                      <ListItemButton onClick={() => selectSnapshot(snapshot)}>
                        <ListItemText
                          primary={snapshot.snapshot}
                          secondary={
                            <Box>
                              <Typography variant="caption">
                                State: {snapshot.state}
                              </Typography>
                              {snapshot.start_time && (
                                <Typography variant="caption" display="block">
                                  Started: {new Date(snapshot.start_time).toLocaleString()}
                                </Typography>
                              )}
                            </Box>
                          }
                        />
                      </ListItemButton>
                      {index < snapshots.length - 1 && <Divider />}
                    </Box>
                  ))}
                </List>
              )}
            </Card>
          </Grid>
        </Grid>

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}

        {result && (
          <Alert severity={result.success ? 'success' : 'error'} sx={{ mt: 2 }}>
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

export default RestoreSnapshot
