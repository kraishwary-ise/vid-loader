import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = 'http://localhost:3001';

function App() {
  const [url, setUrl] = useState('');
  const [quality, setQuality] = useState('best');
  const [loading, setLoading] = useState(false);
  const [videoInfo, setVideoInfo] = useState(null);
  const [downloadResult, setDownloadResult] = useState(null);
  const [error, setError] = useState('');

  const handleGetInfo = async () => {
    if (!url.trim()) return;
    
    setLoading(true);
    setError('');
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/info`, { url });
      setVideoInfo(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to get video info');
      setVideoInfo(null);
    }
    
    setLoading(false);
  };

  const handleDownload = async () => {
    if (!url.trim()) return;
    
    setLoading(true);
    setError('');
    setDownloadResult(null);
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/download`, {
        url,
        quality
      });
      
      setDownloadResult(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Download failed');
    }
    
    setLoading(false);
  };

  const formatDuration = (seconds) => {
    if (!seconds) return 'Unknown';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="App">
      <div className="container">
        <h1>Video Downloader</h1>
        <p>Download videos from YouTube, Instagram, and Twitter/X</p>
        
        <div className="input-section">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste video URL here..."
            className="url-input"
          />
          
          <div className="controls">
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
              className="quality-select"
            >
              <option value="best">Best Quality</option>
              <option value="worst">Lowest Quality</option>
              <option value="audio">Audio Only</option>
            </select>
            
            <button onClick={handleGetInfo} disabled={loading || !url.trim()}>
              Get Info
            </button>
            
            <button onClick={handleDownload} disabled={loading || !url.trim()}>
              {loading ? 'Processing...' : 'Download'}
            </button>
          </div>
        </div>

        {error && (
          <div className="error">
            <strong>Error:</strong> {error}
          </div>
        )}

        {videoInfo && (
          <div className="video-info">
            <h3>Video Information</h3>
            {videoInfo.thumbnail && (
              <img src={videoInfo.thumbnail} alt="Thumbnail" className="thumbnail" />
            )}
            <div className="info-details">
              <p><strong>Title:</strong> {videoInfo.title}</p>
              <p><strong>Duration:</strong> {formatDuration(videoInfo.duration)}</p>
              <p><strong>Uploader:</strong> {videoInfo.uploader}</p>
              {videoInfo.view_count && (
                <p><strong>Views:</strong> {videoInfo.view_count.toLocaleString()}</p>
              )}
            </div>
          </div>
        )}

        {downloadResult && (
          <div className="download-result">
            <h3>Download Complete!</h3>
            <p>{downloadResult.message}</p>
            <a
              href={`${API_BASE_URL}${downloadResult.downloadUrl}`}
              download
              className="download-link"
            >
              Download {downloadResult.filename}
            </a>
          </div>
        )}

        <div className="supported-platforms">
          <h3>Supported Platforms:</h3>
          <ul>
            <li>YouTube (youtube.com, youtu.be)</li>
            <li>Instagram (instagram.com)</li>
            <li>Twitter/X (twitter.com, x.com)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default App;