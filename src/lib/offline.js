const BUILD_ID = __SM_BUILD_ID__;
export function inspectOffline(worker, timeout = 3500, prepare = false) {
  return new Promise(resolve => {
    if (!worker) {resolve({state: 'unavailable'}); return;}
    const channel = new MessageChannel();
    const timer = setTimeout(() => finish({state: 'unavailable'}), timeout);
    function finish(value) {clearTimeout(timer); channel.port1.close(); channel.port2.close(); resolve(value);}
    channel.port1.onmessage = event => {
      const result = event.data;
      if (result?.type !== 'SM_OFFLINE_STATUS') return;
      finish({state: result.buildId !== BUILD_ID ? 'updating' : result.ready ? 'ready' : 'incomplete'});
    };
    try {worker.postMessage({type: prepare ? 'SM_PREPARE_OFFLINE' : 'SM_OFFLINE_STATUS'}, [channel.port2]);} catch {finish({state: 'unavailable'});}
  });
}
export async function prepareOffline() {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (!registration) return {state: 'unavailable'};
    await registration.update().catch(() => {});
    return await inspectOffline(registration.waiting || registration.active, 20000, true);
  } catch {return {state: 'unavailable'};}
}
export async function checkOffline() {
  if (location.pathname.endsWith('/offline.html') || window.Capacitor?.isNativePlatform?.()) return {state: 'bundled'};
  if (!('serviceWorker' in navigator) || !('caches' in window)) return {state: 'unsupported'};
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) return {state: 'unavailable'};
    const worker = registration.waiting || registration.active;
    if (!worker || registration.installing) return {state: 'preparing'};
    return await inspectOffline(worker);
  } catch {return {state: 'unavailable'};}
}
