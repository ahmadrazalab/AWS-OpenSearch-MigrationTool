import { useState, useEffect } from 'react'
import {
  Card,
  CardContent,
  Typography,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Box,
  Chip,
  TextField,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider
} from '@mui/material'
import { CloudUpload, Delete, Refresh, Add } from '@mui/icons-material'
import axios from 'axios'

const RegisterRepo = () => {
  const [endpointType, setEndpointType] = useState('')
  const [repoName, setRepoName] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingRepos, setLoadingRepos] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [repositories, setRepositories] = useState({})
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [repoToDelete, setRepoToDelete] = useState(null)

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

    if (!repoName) {
      setError('Please enter a repository name')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const response = await axios.post('/api/register-repo', {
        endpoint_type: endpointType,
        repo_name: repoName
      })
      
      setResult(response.data)
      if (response.data.success) {
        setRepoName('')
        fetchRepositories() // Refresh the list
      }
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteRepo = async (repoName) => {
    try {
      const response = await axios.delete(`/api/repositories/${endpointType}/${repoName}`)
      if (response.data.success) {
        fetchRepositories() // Refresh the list
        setResult(response.data)
      }
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
    }
    setDeleteDialogOpen(false)
    setRepoToDelete(null)
  }

  const confirmDelete = (repoName) => {
    setRepoToDelete(repoName)
    setDeleteDialogOpen(true)
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: 'text.primary' }}>
        Repository Management
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Create and manage S3 repositories for your OpenSearch clusters
      </Typography>

      <Grid container spacing={3}>
        {/* Create Repository */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom sx={{ fontWeight: 600 }}>
                Create New Repository
              </Typography>
              
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Register a new S3 repository with your OpenSearch cluster
              </Typography>

              <Box sx={{ mt: 3 }}>
                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel>Target Cluster</InputLabel>
                  <Select
                    value={endpointType}
                    label="Target Cluster"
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

                <TextField
                  fullWidth
                  label="Repository Name"
                  value={repoName}
                  onChange={(e) => setRepoName(e.target.value)}
                  placeholder="e.g., migration-repo-2024"
                  helperText="Choose a unique name for your repository"
                  sx={{ mb: 3 }}
                />

                <Button
                  variant="contained"
                  startIcon={loading ? <CircularProgress size={20} /> : <Add />}
                  onClick={handleSubmit}
                  disabled={loading || !endpointType || !repoName}
                  fullWidth
                  size="large"
                >
                  {loading ? 'Creating Repository...' : 'Create Repository'}
                </Button>
              </Box>

              {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {error}
                </Alert>
              )}

              {result && (
                <Alert severity={result.success ? 'success' : 'error'} sx={{ mt: 2 }}>
                  <Typography variant="body2" fontWeight={600}>{result.message}</Typography>
                  {result.details && (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" display="block">
                        Repository: {result.details.repo_name}
                      </Typography>
                      <Typography variant="caption" display="block">
                        Status Code: {result.details.status_code}
                      </Typography>
                    </Box>
                  )}
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Existing Repositories */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Existing Repositories
                </Typography>
                <Button
                  startIcon={loadingRepos ? <CircularProgress size={16} /> : <Refresh />}
                  onClick={fetchRepositories}
                  disabled={loadingRepos || !endpointType}
                  size="small"
                >
                  Refresh
                </Button>
              </Box>

              {!endpointType ? (
                <Alert severity="info">
                  Select a cluster to view repositories
                </Alert>
              ) : Object.keys(repositories).length === 0 ? (
                <Alert severity="info">
                  {loadingRepos ? 'Loading repositories...' : 'No repositories found'}
                </Alert>
              ) : (
                <List>
                  {Object.entries(repositories).map(([repoName, repoConfig], index) => (
                    <Box key={repoName}>
                      <ListItem>
                        <ListItemText
                          primary={repoName}
                          secondary={
                            <Box>
                              <Typography variant="caption" display="block">
                                Type: {repoConfig.type}
                              </Typography>
                              {repoConfig.settings?.bucket && (
                                <Typography variant="caption" display="block">
                                  Bucket: {repoConfig.settings.bucket}
                                </Typography>
                              )}
                            </Box>
                          }
                        />
                        <ListItemSecondaryAction>
                          <IconButton
                            edge="end"
                            onClick={() => confirmDelete(repoName)}
                            color="error"
                            size="small"
                          >
                            <Delete />
                          </IconButton>
                        </ListItemSecondaryAction>
                      </ListItem>
                      {index < Object.keys(repositories).length - 1 && <Divider />}
                    </Box>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete Repository</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the repository "{repoToDelete}"? 
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={() => handleDeleteRepo(repoToDelete)} 
            color="error" 
            variant="contained"
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default RegisterRepo
