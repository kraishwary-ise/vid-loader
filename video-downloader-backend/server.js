const express = require('express');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/downloads', express.static(path.join(__dirname, 'downloads')));

// Create downloads directory if it doesn't exist
const downloadsDir = path.join(__dirname, 'downloads');
if (!fs.existsSync(downloadsDir)) {
    fs.mkdirSync(downloadsDir);
}

// Download endpoint
app.post('/api/download', async (req, res) => {
    const { url, quality = 'best' } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    // Validate URL
    const supportedDomains = ['youtube.com', 'youtu.be', 'instagram.com', 'twitter.com', 'x.com'];
    const isSupported = supportedDomains.some(domain => url.includes(domain));
    
    if (!isSupported) {
        return res.status(400).json({ error: 'Unsupported platform' });
    }

    try {
        // Generate unique filename
        const timestamp = Date.now();
        const outputTemplate = path.join(downloadsDir, `video_${timestamp}_%(title)s.%(ext)s`);

        // yt-dlp command arguments
        const args = [
            url,
            '--output', outputTemplate,
            '--format', quality === 'audio' ? 'bestaudio/best' : 'best[height<=720]/best',
            '--no-playlist',
            '--extract-flat', 'false'
        ];

        const ytdlp = spawn('yt-dlp', args);
        let output = '';
        let error = '';

        ytdlp.stdout.on('data', (data) => {
            output += data.toString();
            console.log(data.toString());
        });

        ytdlp.stderr.on('data', (data) => {
            error += data.toString();
            console.error(data.toString());
        });

        ytdlp.on('close', (code) => {
            if (code === 0) {
                // Find the downloaded file
                const files = fs.readdirSync(downloadsDir)
                    .filter(file => file.includes(`video_${timestamp}_`))
                    .sort((a, b) => fs.statSync(path.join(downloadsDir, b)).mtime - fs.statSync(path.join(downloadsDir, a)).mtime);

                if (files.length > 0) {
                    const filename = files[0];
                    const downloadUrl = `/downloads/${filename}`;
                    
                    res.json({
                        success: true,
                        downloadUrl,
                        filename,
                        message: 'Video downloaded successfully'
                    });
                } else {
                    res.status(500).json({ error: 'Download completed but file not found' });
                }
            } else {
                res.status(500).json({ 
                    error: 'Download failed', 
                    details: error || 'Unknown error occurred'
                });
            }
        });

    } catch (err) {
        console.error('Server error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get video info endpoint
app.post('/api/info', async (req, res) => {
    const { url } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    try {
        const ytdlp = spawn('yt-dlp', ['--dump-json', '--no-playlist', url]);
        let output = '';
        let error = '';

        ytdlp.stdout.on('data', (data) => {
            output += data.toString();
        });

        ytdlp.stderr.on('data', (data) => {
            error += data.toString();
        });

        ytdlp.on('close', (code) => {
            if (code === 0) {
                try {
                    const info = JSON.parse(output);
                    res.json({
                        title: info.title,
                        duration: info.duration,
                        thumbnail: info.thumbnail,
                        uploader: info.uploader,
                        view_count: info.view_count
                    });
                } catch (parseErr) {
                    res.status(500).json({ error: 'Failed to parse video info' });
                }
            } else {
                res.status(500).json({ error: 'Failed to get video info', details: error });
            }
        });

    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});