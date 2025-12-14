const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
	saveRecording: async (mp4Filename, arrayBuffer) => {
		const uint8Array = new Uint8Array(arrayBuffer)
		return ipcRenderer.invoke('save-recording', {
			filename: mp4Filename,
			buffer: uint8Array
		})
	}
})
