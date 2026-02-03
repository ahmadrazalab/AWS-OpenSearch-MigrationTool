import { useState, useEffect } from 'react'
import {
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  CircularProgress,
  Box,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider
} from '@mui/material'
import { CheckCircle, Error, Warning, Refresh } from '@mui/icons-material'
import axios from 'axios'

const AuthDiagnostics = () => {
  const [loading, setLoading] = useState(false)
  const [authData, setAuthData] = useState(null)

  const checkAuth = async () => {
    setLoading(true)
    try {
      const response = await axios.get('/api/check-auth')
      setAuthData(response.data)
    } catch (err) {
      setAuthData({
        aws_auth: false,
        error: err.message,
        opensearch_connectivity: {}
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    checkAuth()
  }, [])

  const getStatusIcon = (status) => {
    if (status === true || status === 200) return <CheckCircle color="success" />
    if (status === false || status >= 400) return <Error color="error" />
    return <Warning color="warning" />
  }

  const getStatusColor = (status) => {
    if (status === true || status === 200) return 'success'
    if (status === false || status >= 400) return 'error'
    return 'warning'
  }

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            System Diagnostics
          </Typography>
          <Button
            startIcon={loading ? <CircularProgress size={16} /> : <Refresh />}
            onClick={checkAuth}
            disabled={loading}
            size="small"
          >
            Refresh
          </Button>
        </Box>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : authData ? (
          <>
            {/* AWS Authentication Status */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" gutterBottom>
                AWS Authentication
              </Typography>
              <List dense>
                <ListItem>
                  <ListItemIcon>
                    {getStatusIcon(authData.aws_auth)}
                  </ListItemIcon>
                  <ListItemText
                    primary={authData.aws_auth ? 'AWS Credentials Valid' : 'AWS Authentication Failed'}
                    secondary={
                      authData.aws_auth && authData.identity ? (
                        <Box>
                          <Typography variant="caption">
                            User: {authData.identity.Arn}
                          </Typography>
                          <br />
                          <Typography variant="caption">
                            Account: {authData.identity.Account}
                          </Typography>
                        </Box>
                      ) : (
                        authData.error
                      )
                    }
                  />
                </ListItem>
              </List>

              {!authData.aws_auth && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    AWS Configuration Required
                  </Typography>
                  <Typography variant="body2">
                    Run one of these commands to configure AWS CLI:
                  </Typography>
                  <Box sx={{ mt: 1, fontFamily: 'monospace', fontSize: '0.85rem' }}>
                    • aws configure<br />
                    • export AWS_PROFILE=your-profile-name<br />
                    • Set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY environment variables
                  </Box>
                </Alert>
              )}
            </Box>

            <Divider sx={{ my: 2 }} />

            {/* OpenSearch Connectivity */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" gutterBottom>
                OpenSearch Connectivity
              </Typography>
              <List dense>
                {Object.entries(authData.opensearch_connectivity).map(([type, conn]) => (
                  <ListItem key={type}>
                    <ListItemIcon>
                      {getStatusIcon(conn.accessible)}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {type === 'old' ? 'Old OpenSearch Cluster' : 'New OpenSearch Cluster'}
                          <Chip 
                            size="small" 
                            label={type === 'old' ? 'Source' : 'Target'} 
                            color={type === 'old' ? 'secondary' : 'primary'}
                          />
                        </Box>
                      }
                      secondary={
                        conn.accessible ? (
                          `Status: ${conn.status} - Connected successfully`
                        ) : (
                          <Box>
                            <Typography variant="caption" color="error">
                              Status: {conn.status || 'Connection failed'}
                            </Typography>
                            {conn.error && (
                              <Typography variant="caption" display="block" color="error">
                                Error: {conn.error}
                              </Typography>
                            )}
                          </Box>
                        )
                      }
                    />
                  </ListItem>
                ))}
              </List>

              {authData.aws_auth && Object.values(authData.opensearch_connectivity).some(conn => !conn.accessible) && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    OpenSearch Permission Issues
                  </Typography>
                  <Typography variant="body2">
                    The current AWS user may not have sufficient permissions for OpenSearch operations. 
                    Required permissions include:
                  </Typography>
                  <Box sx={{ mt: 1, fontFamily: 'monospace', fontSize: '0.85rem' }}>
                    • es:ESHttpGet<br />
                    • es:ESHttpPost<br />
                    • es:ESHttpPut<br />
                    • es:ESHttpDelete<br />
                    • es:ESHttpHead
                  </Box>
                </Alert>
              )}
            </Box>
          </>
        ) : (
          <Alert severity="error">
            Failed to load diagnostics information
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}

export default AuthDiagnostics
