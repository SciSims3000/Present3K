import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { LiveClassroom } from './components/LiveClassroom';
const joinCode = new URLSearchParams(window.location.search).get('join');

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode>{joinCode!==null?<LiveClassroom joinCode={joinCode} onExit={()=>{window.location.href=window.location.pathname;}}/>:<App />}</React.StrictMode>);
