import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Landing on the classic home means project back links should return to it.
if (window.location.pathname === '/') {
  try { sessionStorage.removeItem('portfolioHome') } catch (e) {}
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
