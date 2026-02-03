import { useState } from 'react'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import { CssBaseline, AppBar, Toolbar, Typography, Container, Tabs, Tab, Box, Chip, Paper } from '@mui/material'
import { Storage, CameraAlt, Restore, Dashboard } from '@mui/icons-material'
import DashboardHome from './components/Dashboard'
import RegisterRepo from './components/RegisterRepo'
import TakeSnapshot from './components/TakeSnapshot'
import RestoreSnapshot from './components/RestoreSnapshot'
import AuthDiagnostics from './components/AuthDiagnostics'
import './App.css'

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#2563eb', // Modern blue
      light: '#60a5fa',
      dark: '#1d4ed8',
    },
    secondary: {
      main: '#7c3aed', // Purple accent
      light: '#a78bfa',
      dark: '#5b21b6',
    },
    success: {
      main: '#10b981',
      light: '#34d399',
      dark: '#047857',
    },
    warning: {
      main: '#f59e0b',
      light: '#fbbf24',
      dark: '#d97706',
    },
    error: {
      main: '#ef4444',
      light: '#f87171',
      dark: '#dc2626',
    },
    background: {
      default: '#f8fafc',
      paper: '#ffffff',
    },
    text: {
      primary: '#1e293b',
      secondary: '#64748b',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 700,
      letterSpacing: '-0.025em',
    },
    h5: {
      fontWeight: 600,
      letterSpacing: '-0.025em',
    },
    h6: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          border: '1px solid #e2e8f0',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 8,
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          },
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          fontSize: '0.875rem',
        },
      },
    },
  },
})

function TabPanel(props) {
  const { children, value, index, ...other } = props

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  )
}

function App() {
  const [value, setValue] = useState(0)

  const handleChange = (event, newValue) => {
    setValue(newValue)
  }

  const tabs = [
    { label: "Dashboard", icon: <Dashboard />, component: <DashboardHome /> },
    { label: "Register Repository", icon: <Storage />, component: <RegisterRepo /> },
    { label: "Take Snapshot", icon: <CameraAlt />, component: <TakeSnapshot /> },
    { label: "Restore Snapshot", icon: <Restore />, component: <RestoreSnapshot /> },
  ]

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="static" elevation={0} sx={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderBottom: '1px solid #e2e8f0'
      }}>
        <Toolbar sx={{ minHeight: '80px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
            <Storage sx={{ mr: 2, fontSize: 32 }} />
            <Box>
              <Typography variant="h5" component="div" sx={{ fontWeight: 700, color: 'white' }}>
                OpenSearch Migration Tool
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                Manage repositories, snapshots, and migrations with ease
              </Typography>
            </Box>
          </Box>
          <Chip 
            label="Production Ready" 
            sx={{ 
              bgcolor: 'rgba(255,255,255,0.2)', 
              color: 'white',
              fontWeight: 600
            }} 
          />
        </Toolbar>
      </AppBar>
      
      <Container maxWidth="xl" sx={{ mt: 3, mb: 4 }}>
        <Paper elevation={0} sx={{ 
          borderRadius: 3, 
          overflow: 'hidden',
          border: '1px solid #e2e8f0'
        }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#fafafb' }}>
            <Tabs 
              value={value} 
              onChange={handleChange} 
              aria-label="migration tabs"
              sx={{ 
                '& .MuiTab-root': { 
                  minHeight: 64,
                  px: 3
                }
              }}
            >
              {tabs.map((tab, index) => (
                <Tab 
                  key={index}
                  icon={tab.icon}
                  iconPosition="start"
                  label={tab.label}
                  sx={{ 
                    '&.Mui-selected': { 
                      color: 'primary.main',
                      fontWeight: 600
                    }
                  }}
                />
              ))}
            </Tabs>
          </Box>
          
          {tabs.map((tab, index) => (
            <TabPanel key={index} value={value} index={index}>
              {tab.component}
            </TabPanel>
          ))}
        </Paper>
      </Container>
    </ThemeProvider>
  )
}

export default App
