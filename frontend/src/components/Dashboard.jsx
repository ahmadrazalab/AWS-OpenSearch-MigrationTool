import { useState, useEffect } from 'react'
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Box,
  Chip,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Divider,
  Button,
  Alert,
  CircularProgress,
  Paper
} from '@mui/material'
import {
  Storage,
  Cloud,
  AccountTree,
  Settings,
  Security,
  CheckCircle,
  Error,
  Warning,
  Info
} from '@mui/icons-material'
import axios from 'axios'

const Dashboard = () => {
  const [envInfo, setEnvInfo] = useState(null)
  const [authStatus, setAuthStatus] = useState(null)
  const [clusterStats, setClusterStats] = useState({ old: null, new: null })
  const [loading, setLoading] = useState(true)
  const [loadingClusterStats, setLoadingClusterStats] = useState(false)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      const [envResponse, authResponse] = await Promise.all([
        axios.get('/api/environment'),
        axios.get('/api/check-auth')
      ])
      
      setEnvInfo(envResponse.data)
      setAuthStatus(authResponse.data)
      
      // Fetch cluster stats if authentication is working
      if (authResponse.data.aws_auth) {
        fetchClusterStats()
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchClusterStats = async () => {
    setLoadingClusterStats(true)
    try {
      const [oldStats, newStats] = await Promise.all([
        axios.get('/api/cluster-stats/old').catch(err => ({ error: err.message })),
        axios.get('/api/cluster-stats/new').catch(err => ({ error: err.message }))
      ])
      
      setClusterStats({
        old: oldStats.data || oldStats,
        new: newStats.data || newStats
      })
    } catch (error) {
      console.error('Failed to fetch cluster stats:', error)
    } finally {
      setLoadingClusterStats(false)
    }
  }

  const formatBytes = (bytes) => {
    if (!bytes) return '0 B'
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`
  }

  const getHealthColor = (status) => {
    switch (status) {
      case 'green': return 'success'
      case 'yellow': return 'warning'
      case 'red': return 'error'
      default: return 'info'
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return 'success'
      case 'error': return 'error'
      case 'warning': return 'warning'
      default: return 'info'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return <CheckCircle />
      case 'error': return <Error />
      case 'warning': return <Warning />
      default: return <Info />
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: 'text.primary' }}>
          Migration Dashboard
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Monitor your OpenSearch migration environment and system status
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Environment Configuration */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  <Settings />
                </Avatar>
                <Typography variant="h6" fontWeight={600}>
                  Environment Configuration
                </Typography>
              </Box>

              <List dense>
                <ListItem>
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: 'secondary.light', width: 32, height: 32 }}>
                      <Cloud sx={{ fontSize: 18 }} />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary="AWS Region"
                    secondary={envInfo?.region || 'ap-south-1'}
                  />
                </ListItem>

                <ListItem>
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: 'warning.light', width: 32, height: 32 }}>
                      <Storage sx={{ fontSize: 18 }} />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary="S3 Bucket"
                    secondary={envInfo?.bucket_name || 'opensearch-index-backup-cashfree-co-in'}
                  />
                </ListItem>

                <ListItem>
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: 'success.light', width: 32, height: 32 }}>
                      <AccountTree sx={{ fontSize: 18 }} />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary="Default Snapshot Prefix"
                    secondary={envInfo?.default_snapshot_prefix || 'full-backup-snapshot'}
                  />
                </ListItem>

                <ListItem>
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: 'info.light', width: 32, height: 32 }}>
                      <AccountTree sx={{ fontSize: 18 }} />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary="Default Indices"
                    secondary={envInfo?.default_indices || 'fraudulents*, refunds-*'}
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* System Status */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Avatar sx={{ bgcolor: 'success.main', mr: 2 }}>
                  <Security />
                </Avatar>
                <Typography variant="h6" fontWeight={600}>
                  System Status
                </Typography>
              </Box>

              {authStatus ? (
                <Box>
                  <Alert 
                    severity={getStatusColor(authStatus.aws_auth?.status)} 
                    icon={getStatusIcon(authStatus.aws_auth?.status)}
                    sx={{ mb: 2 }}
                  >
                    <Typography variant="body2" fontWeight={600}>
                      AWS Authentication: {authStatus.aws_auth?.message}
                    </Typography>
                    {authStatus.aws_auth?.details?.identity && (
                      <Typography variant="caption" display="block">
                        Identity: {authStatus.aws_auth.details.identity}
                      </Typography>
                    )}
                  </Alert>

                  {authStatus.opensearch_clusters && Object.entries(authStatus.opensearch_clusters).map(([key, cluster]) => (
                    <Alert 
                      key={key}
                      severity={getStatusColor(cluster.status)} 
                      icon={getStatusIcon(cluster.status)}
                      sx={{ mb: 1 }}
                    >
                      <Typography variant="body2" fontWeight={600}>
                        {key === 'old' ? 'Source' : 'Target'} Cluster: {cluster.message}
                      </Typography>
                    </Alert>
                  ))}
                </Box>
              ) : (
                <Alert severity="info">
                  Click "Refresh Status" to check system connectivity
                </Alert>
              )}

              <Button
                variant="outlined"
                onClick={fetchDashboardData}
                sx={{ mt: 2 }}
                fullWidth
              >
                Refresh Status
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Cluster Statistics */}
        {(clusterStats.old || clusterStats.new) && (
          <>
            {/* Source Cluster Stats */}
            {clusterStats.old && !clusterStats.old.error && (
              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Avatar sx={{ bgcolor: 'warning.main', mr: 2 }}>
                          <Storage />
                        </Avatar>
                        <Box>
                          <Typography variant="h6" fontWeight={600}>
                            Source Cluster
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {clusterStats.old.stats?.cluster_name || 'Old OpenSearch'}
                          </Typography>
                        </Box>
                      </Box>
                      {clusterStats.old.health?.status && (
                        <Chip 
                          label={clusterStats.old.health.status.toUpperCase()} 
                          color={getHealthColor(clusterStats.old.health.status)}
                          size="small"
                          sx={{ fontWeight: 600 }}
                        />
                      )}
                    </Box>

                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                          <Typography variant="h4" fontWeight={700} color="primary.main">
                            {clusterStats.old.stats?.indices?.count || 0}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Indices
                          </Typography>
                        </Box>
                      </Grid>
                      <Grid item xs={6}>
                        <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                          <Typography variant="h4" fontWeight={700} color="success.main">
                            {clusterStats.old.stats?.indices?.docs?.count || 0}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Documents
                          </Typography>
                        </Box>
                      </Grid>
                      <Grid item xs={6}>
                        <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                          <Typography variant="body1" fontWeight={600} color="info.main">
                            {formatBytes(clusterStats.old.stats?.indices?.store?.size_in_bytes)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Store Size
                          </Typography>
                        </Box>
                      </Grid>
                      <Grid item xs={6}>
                        <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                          <Typography variant="body1" fontWeight={600} color="secondary.main">
                            {clusterStats.old.stats?.nodes?.count?.total || 0}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Nodes
                          </Typography>
                        </Box>
                      </Grid>
                    </Grid>

                    {clusterStats.old.stats?.nodes?.jvm && (
                      <Box sx={{ mt: 2, p: 2, bgcolor: 'info.50', borderRadius: 1 }}>
                        <Typography variant="body2" fontWeight={600} gutterBottom>
                          JVM Memory
                        </Typography>
                        <Typography variant="caption" display="block">
                          Heap Used: {formatBytes(clusterStats.old.stats.nodes.jvm.mem.heap_used_in_bytes)}
                        </Typography>
                        <Typography variant="caption" display="block">
                          Heap Max: {formatBytes(clusterStats.old.stats.nodes.jvm.mem.heap_max_in_bytes)}
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            )}

            {/* Target Cluster Stats */}
            {clusterStats.new && !clusterStats.new.error && (
              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Avatar sx={{ bgcolor: 'success.main', mr: 2 }}>
                          <Storage />
                        </Avatar>
                        <Box>
                          <Typography variant="h6" fontWeight={600}>
                            Target Cluster
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {clusterStats.new.stats?.cluster_name || 'New OpenSearch'}
                          </Typography>
                        </Box>
                      </Box>
                      {clusterStats.new.health?.status && (
                        <Chip 
                          label={clusterStats.new.health.status.toUpperCase()} 
                          color={getHealthColor(clusterStats.new.health.status)}
                          size="small"
                          sx={{ fontWeight: 600 }}
                        />
                      )}
                    </Box>

                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                          <Typography variant="h4" fontWeight={700} color="primary.main">
                            {clusterStats.new.stats?.indices?.count || 0}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Indices
                          </Typography>
                        </Box>
                      </Grid>
                      <Grid item xs={6}>
                        <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                          <Typography variant="h4" fontWeight={700} color="success.main">
                            {clusterStats.new.stats?.indices?.docs?.count || 0}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Documents
                          </Typography>
                        </Box>
                      </Grid>
                      <Grid item xs={6}>
                        <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                          <Typography variant="body1" fontWeight={600} color="info.main">
                            {formatBytes(clusterStats.new.stats?.indices?.store?.size_in_bytes)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Store Size
                          </Typography>
                        </Box>
                      </Grid>
                      <Grid item xs={6}>
                        <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                          <Typography variant="body1" fontWeight={600} color="secondary.main">
                            {clusterStats.new.stats?.nodes?.count?.total || 0}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Nodes
                          </Typography>
                        </Box>
                      </Grid>
                    </Grid>

                    {clusterStats.new.stats?.nodes?.jvm && (
                      <Box sx={{ mt: 2, p: 2, bgcolor: 'info.50', borderRadius: 1 }}>
                        <Typography variant="body2" fontWeight={600} gutterBottom>
                          JVM Memory
                        </Typography>
                        <Typography variant="caption" display="block">
                          Heap Used: {formatBytes(clusterStats.new.stats.nodes.jvm.mem.heap_used_in_bytes)}
                        </Typography>
                        <Typography variant="caption" display="block">
                          Heap Max: {formatBytes(clusterStats.new.stats.nodes.jvm.mem.heap_max_in_bytes)}
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            )}

            {/* Cluster Stats Loading/Error States */}
            {loadingClusterStats && (
              <Grid item xs={12}>
                <Alert severity="info" icon={<CircularProgress size={20} />}>
                  Loading cluster statistics...
                </Alert>
              </Grid>
            )}

            {(clusterStats.old?.error || clusterStats.new?.error) && (
              <Grid item xs={12}>
                <Alert severity="warning">
                  Some cluster statistics could not be loaded. Check authentication and connectivity.
                </Alert>
              </Grid>
            )}
          </>
        )}

        {/* Refresh Cluster Stats Button */}
        <Grid item xs={12}>
          <Button
            variant="outlined"
            onClick={fetchClusterStats}
            disabled={loadingClusterStats}
            startIcon={loadingClusterStats ? <CircularProgress size={16} /> : <Storage />}
          >
            {loadingClusterStats ? 'Loading Cluster Stats...' : 'Refresh Cluster Statistics'}
          </Button>
        </Grid>


      </Grid>
    </Box>
  )
}

export default Dashboard
