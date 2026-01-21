# ElevenLabs PCM Test Endpoint

Lightweight endpoint for testing ElevenLabs PCM audio output with hardware.

## Endpoints

### `GET /health`
Check if the service is running and API key is configured.

### `POST /tts`
Generate PCM audio (returns full audio at once).

**Request:**
```json
{
  "text": "Hello world",
  "voice_id": "EXAVITQu4vr4xnSDxMaL",  // optional, defaults to Sarah
  "sample_rate": 16000                   // optional: 16000, 22050, 24000, 44100
}
```

**Response:**
- Body: Raw PCM bytes
- Headers:
  - `X-Sample-Rate`: 16000 (or requested rate)
  - `X-Bit-Depth`: 16
  - `X-Channels`: 1
  - `X-Byte-Order`: little-endian
  - `X-Audio-Length-Bytes`: size in bytes

### `POST /tts/stream`
Same as `/tts` but streams chunks as they're generated.

## PCM Format Details

All formats are:
- **16-bit signed integers**
- **Mono (1 channel)**
- **Little-endian byte order**

| Format | Sample Rate | Bytes/sec |
|--------|-------------|-----------|
| pcm_16000 | 16 kHz | 32,000 |
| pcm_22050 | 22.05 kHz | 44,100 |
| pcm_24000 | 24 kHz | 48,000 |
| pcm_44100 | 44.1 kHz | 88,200 |

## Deploy to Render

1. Create new Web Service
2. Connect this repo/folder
3. Set environment variable: `ELEVENLABS_API_KEY`
4. Build command: `npm install`
5. Start command: `npm start`

## Test locally

```bash
# Install dependencies
npm install

# Set API key
export ELEVENLABS_API_KEY=your_key

# Run
npm start

# Test
curl -X POST http://localhost:3000/tts \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello world"}' \
  --output test.pcm

# Play with ffplay (if you have ffmpeg installed)
ffplay -f s16le -ar 16000 -ac 1 test.pcm
```

## For Seiya

The PCM data is raw 16-bit signed samples. To play on hardware:

```c
// Pseudocode for ESP32/Arduino
int16_t* samples = (int16_t*)pcm_buffer;
int num_samples = buffer_length / 2;  // 2 bytes per sample

for (int i = 0; i < num_samples; i++) {
    // samples[i] is a signed 16-bit value (-32768 to 32767)
    // Send to DAC or I2S
}
```
