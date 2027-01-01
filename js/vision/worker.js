import { analyse } from './analyse.js';
self.onmessage = e => { const { id, job } = e.data; try { self.postMessage({ id, res: analyse(job) }); } catch (err) { self.postMessage({ id, err: String(err) }); } };
