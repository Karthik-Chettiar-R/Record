# Record
This app is a pet project as i did not want to search for an app which records my webcam and also over lays it on the screen i am working on (so i can just screenrecord and get the entire video in one take ) or just seeing your video getting recorded ub real time without having to switch to the camera app again and again
Also you can change the size of the recording window by simple dragging 

A simple desktop app for recording your webcam and saving as MP4.

![Electron](https://img.shields.io/badge/Electron-39-47848F?logo=electron&logoColor=white)

## Features

- 📹 Record webcam with audio
- 🎬 Automatic WebM to MP4 conversion
- 💾 Save anywhere with native file dialog
- 📌 Always-on-top window
- 🖥️ Fullscreen recording controls

## Installation

```bash
npm install
```

## Usage

```bash
npm start
```

1. Maximize the window to reveal recording controls
2. Click **Start** to begin recording
3. Click **Stop** to finish
4. Choose where to save your MP4 file

## Tech Stack

- Electron
- FFmpeg (bundled via @ffmpeg-installer/ffmpeg)

## License

MIT
