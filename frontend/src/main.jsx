import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { AppearanceProvider } from './context/AppearanceContext.jsx'
import App from './App.jsx'
import './styles.css'
import './workspace-refinements.css'

ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><AppearanceProvider><BrowserRouter><AuthProvider><App /></AuthProvider></BrowserRouter></AppearanceProvider></React.StrictMode>)
