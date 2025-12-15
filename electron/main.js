import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import { mkdir, unlink, writeFile } from 'fs/promises'
import { spawn } from 'child_process'
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ffmpegPath = ffmpegInstaller.path

let cameraWindow

function createCameraWindow() {
    cameraWindow = new BrowserWindow({
        width: 400,
        height: 400,
        alwaysOnTop: true,
        alwaysOnTopLevel: 'screen-saver',
        resizable: true,
        autoHideMenuBar: true,
        webPreferences: {
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    })
    cameraWindow.loadFile('camera.html')
    
    cameraWindow.setAlwaysOnTop(true, 'screen-saver')
}

function convertWebmToMp4(inputPath, outputPath) {
    return new Promise((resolve, reject) => {
        const ffmpeg = spawn(ffmpegPath, [
            '-y',
            '-hwaccel', 'none', // Disable hardware acceleration
            '-i', inputPath,
            '-c:v', 'libx264',
            '-preset', 'ultrafast', // Use ultrafast for software encoding
            '-crf', '23',
            '-c:a', 'aac',
            '-b:a', '128k',
            outputPath
        ])

        let errorOutput = ''

        ffmpeg.stderr.on('data', data => {
            errorOutput += data.toString()
        })

        ffmpeg.on('error', err => {
            reject(err)
        })

        ffmpeg.on('close', code => {
            if (code === 0) {
                resolve()
            } else {
                reject(new Error(`ffmpeg exited with code ${code}: ${errorOutput}`))
            }
        })
    })
}

ipcMain.handle('save-recording', async (_event, { filename, buffer }) => {
    const nodeBuffer = Array.isArray(buffer?.data)
        ? Buffer.from(buffer.data)
        : Buffer.from(buffer)

    const baseName = path.basename(filename, path.extname(filename))
    const tempDir = app.getPath('temp')
    const tempWebmPath = path.join(tempDir, `${Date.now()}.webm`)

    const { canceled, filePath } = await dialog.showSaveDialog(cameraWindow, {
        title: 'Save recording',
        defaultPath: path.join(app.getPath('documents'), `${baseName}.mp4`),
        filters: [{ name: 'MP4 Video', extensions: ['mp4'] }]
    })

    if (canceled || !filePath) {
        return { canceled: true }
    }

    const mp4Path = filePath.endsWith('.mp4') ? filePath : `${filePath}.mp4`

    await writeFile(tempWebmPath, nodeBuffer)

    // Validate file exists and is not empty
    const { stat, copyFile } = await import('fs/promises')
    let stats
    try {
        stats = await stat(tempWebmPath)
    } catch (e) {
        console.error('WebM temp file not found:', e)
        return { error: 'Temporary WebM file not found.' }
    }
    if (!stats || stats.size < 1000) { // Arbitrary small size check
        await unlink(tempWebmPath).catch(() => {})
        console.error('WebM file empty or corrupted:', tempWebmPath)
        return { error: 'Recording file appears to be empty or corrupted.' }
    }

    try {
        await convertWebmToMp4(tempWebmPath, mp4Path)
        shell.showItemInFolder(mp4Path)
        return { mp4Path }
    } catch (err) {
        // Save the original WebM for debugging
        const debugWebmPath = mp4Path.replace(/\.mp4$/, '-debug.webm')
        try {
            await copyFile(tempWebmPath, debugWebmPath)
        } catch (copyErr) {
            console.error('Failed to save debug WebM:', copyErr)
        }
        console.error('FFmpeg conversion error:', err)
        return { error: 'Video conversion failed. Original WebM saved as ' + debugWebmPath }
    } finally {
        await unlink(tempWebmPath).catch(() => {})
    }
})

app.whenReady().then(createCameraWindow)

app.on('window-all-closed', () => app.quit())
