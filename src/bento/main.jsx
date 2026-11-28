import React from 'react'
import ReactDOM from 'react-dom/client'
import BentoApp from './BentoApp.jsx'
import './bento.css'

// Project pages read this so "Back to Portfolio" returns here, not to the classic site.
try { sessionStorage.setItem('portfolioHome', '/bento.html#work') } catch (e) {}

ReactDOM.createRoot(document.getElementById('bento-root')).render(<BentoApp />)
