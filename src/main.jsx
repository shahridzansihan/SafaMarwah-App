import React, {Component} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './styles/app.css';
import './styles/react.css';
import './styles/buttons.css';

class ErrorBoundary extends Component {
  state = {failed: false};
  static getDerivedStateFromError() {return {failed: true};}
  render() {
    return this.state.failed ? <main className="main"><h1>SafaMarwah</h1><p>Aplikasi tidak dapat dipaparkan. Cuba muat semula.</p><button className="primary" onClick={() => location.reload()}>Muat semula</button></main> : this.props.children;
  }
}
if (new URLSearchParams(location.search).get('embed') === '1') document.body.classList.add('embed');
if (window.Capacitor?.isNativePlatform?.() || location.pathname.endsWith('/offline.html')) document.documentElement.classList.add('sm-native-android');
window.addEventListener('message', event => {
  if (event.data?.type === 'safamarwah-shell-ping' && ['https://localhost', 'http://localhost'].includes(event.origin)) event.source?.postMessage({type: 'safamarwah-shell-pong'}, event.origin);
});
createRoot(document.getElementById('root')).render(<ErrorBoundary><App/></ErrorBoundary>);
if ('serviceWorker' in navigator && import.meta.env.PROD && !document.documentElement.classList.contains('sm-native-android')) {
  const register = () => navigator.serviceWorker.register('./sw.js').catch(error => console.warn('PWA cache unavailable', error));
  if (document.readyState === 'complete') register(); else window.addEventListener('load', register, {once: true});
}
