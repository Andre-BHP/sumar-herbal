import { crearMancha } from './mancha.js'
self.onmessage = async () => { try { self.postMessage(await crearMancha()) } catch { self.postMessage(null) } }
