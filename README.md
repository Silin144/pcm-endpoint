# ElevenLabs PCM Endpoint

Lightweight API for getting PCM audio from ElevenLabs TTS.

## Live Endpoint

**Base URL:** `https://pcm-endpoint.onrender.com`

---

## Quick Start

### 1. Check if it's working

```bash
curl https://pcm-endpoint.onrender.com/health
```

### 2. Generate PCM audio

```bash
curl -X POST https://pcm-endpoint.onrender.com/tts \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello world", "sample_rate": 16000}' \
  --output audio.pcm
```

### 3. Play the audio (requires ffmpeg)

```bash
ffplay -f s16le -ar 16000 -ac 1 audio.pcm
```

---

## API Reference

### `GET /health`

Check service status.

**Response:**
```json
{
  "status": "ok",
  "hasApiKey": true,
  "formats": ["pcm_16000", "pcm_22050", "pcm_24000", "pcm_44100"]
}
```

---

### `POST /tts`

Generate PCM audio (full response).

**Request Body:**
```json
{
  "text": "Your text here",
  "sample_rate": 16000
}
```

| Field | Type | Required | Default | Options |
|-------|------|----------|---------|---------|
| `text` | string | ✅ | - | Any text |
| `sample_rate` | number | ❌ | 16000 | 16000, 22050, 24000, 44100 |
| `voice_id` | string | ❌ | Sarah | Any ElevenLabs voice ID |

**Response:**
- **Body:** Raw PCM bytes
- **Headers:**
  - `X-Sample-Rate`: Sample rate used
  - `X-Bit-Depth`: 16
  - `X-Channels`: 1
  - `X-Byte-Order`: little-endian
  - `X-Audio-Length-Bytes`: Total size

---

### `POST /tts/stream`

Same as `/tts` but streams audio chunks as they're generated. Use this for real-time playback.

---

## PCM Format Specs

All output is:
- **16-bit signed integers** (int16_t / short)
- **Mono** (1 channel)
- **Little-endian** byte order

| Sample Rate | Bytes/second | Best For |
|-------------|--------------|----------|
| 16000 Hz | 32,000 | ESP32, low bandwidth |
| 22050 Hz | 44,100 | Balanced quality |
| 24000 Hz | 48,000 | Good quality |
| 44100 Hz | 88,200 | CD quality |

**Calculate duration:** `duration_seconds = bytes / (sample_rate * 2)`

---

## Hardware Integration (ESP32/Arduino)

```cpp
// Reading PCM samples from the buffer
int16_t* samples = (int16_t*)pcm_buffer;
int num_samples = buffer_length / 2;  // 2 bytes per sample

for (int i = 0; i < num_samples; i++) {
    int16_t sample = samples[i];  // Range: -32768 to 32767
    
    // Option 1: Send to I2S
    i2s_write(I2S_NUM_0, &sample, sizeof(sample), &bytes_written, portMAX_DELAY);
    
    // Option 2: Convert to unsigned for 8-bit DAC
    uint8_t dac_value = (sample + 32768) >> 8;  // Convert to 0-255
    dacWrite(DAC_PIN, dac_value);
}
```

**HTTP request from ESP32:**
```cpp
#include <HTTPClient.h>

HTTPClient http;
http.begin("https://pcm-endpoint.onrender.com/tts");
http.addHeader("Content-Type", "application/json");

String payload = "{\"text\":\"Hello\",\"sample_rate\":16000}";
int httpCode = http.POST(payload);

if (httpCode == 200) {
    int len = http.getSize();
    uint8_t* buffer = (uint8_t*)malloc(len);
    
    WiFiClient* stream = http.getStreamPtr();
    stream->readBytes(buffer, len);
    
    // buffer now contains PCM data
    // Play it through I2S or DAC
}

http.end();
```

---

## Example: Python

```python
import requests

response = requests.post(
    "https://pcm-endpoint.onrender.com/tts",
    json={"text": "Hello world", "sample_rate": 16000}
)

with open("audio.pcm", "wb") as f:
    f.write(response.content)

print(f"Saved {len(response.content)} bytes")
print(f"Sample rate: {response.headers['X-Sample-Rate']}")
```

---

## Local Development

```bash
# Clone and install
git clone https://github.com/Silin144/pcm-endpoint.git
cd pcm-endpoint
npm install

# Set API key
export ELEVENLABS_API_KEY=your_key_here

# Run
npm start
# Server runs at http://localhost:3000
```

---

## Deploy Your Own

### Render

1. Fork/clone this repo
2. New Web Service → Connect repo
3. **Build:** `npm install`
4. **Start:** `npm start`
5. **Env:** `ELEVENLABS_API_KEY=your_key`

### Railway

```bash
railway login
railway init
railway add
railway variables set ELEVENLABS_API_KEY=your_key
railway up
```
