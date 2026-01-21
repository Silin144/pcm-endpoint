const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const DEFAULT_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL'; // Sarah - clear female voice

// PCM formats: pcm_16000, pcm_22050, pcm_24000, pcm_44100
// All are 16-bit signed, mono, little-endian

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    hasApiKey: !!ELEVENLABS_API_KEY,
    formats: ['pcm_16000', 'pcm_22050', 'pcm_24000', 'pcm_44100'],
    note: 'All PCM formats are 16-bit signed, mono, little-endian'
  });
});

app.post('/tts', async (req, res) => {
  try {
    const { 
      text, 
      voice_id = DEFAULT_VOICE_ID,
      sample_rate = 16000 // Default to 16kHz for embedded devices
    } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'text is required' });
    }

    if (!ELEVENLABS_API_KEY) {
      return res.status(500).json({ error: 'ELEVENLABS_API_KEY not configured' });
    }

    // Map sample rate to ElevenLabs format
    const validRates = [16000, 22050, 24000, 44100];
    const rate = validRates.includes(sample_rate) ? sample_rate : 16000;
    const outputFormat = `pcm_${rate}`;

    console.log(`[TTS] Generating PCM audio: "${text.substring(0, 50)}..." @ ${rate}Hz`);

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice_id}?output_format=${outputFormat}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_turbo_v2_5',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('[TTS] ElevenLabs error:', error);
      return res.status(response.status).json({ 
        error: 'ElevenLabs API error', 
        details: error 
      });
    }

    const audioBuffer = await response.arrayBuffer();
    const pcmData = Buffer.from(audioBuffer);

    console.log(`[TTS] Generated ${pcmData.length} bytes of PCM audio`);

    // Set headers with audio metadata
    res.setHeader('Content-Type', 'audio/pcm');
    res.setHeader('X-Sample-Rate', rate);
    res.setHeader('X-Bit-Depth', 16);
    res.setHeader('X-Channels', 1);
    res.setHeader('X-Byte-Order', 'little-endian');
    res.setHeader('X-Audio-Length-Bytes', pcmData.length);
    res.setHeader('Content-Length', pcmData.length);

    res.send(pcmData);

  } catch (error) {
    console.error('[TTS] Error:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Streaming endpoint (if needed)
app.post('/tts/stream', async (req, res) => {
  try {
    const { 
      text, 
      voice_id = DEFAULT_VOICE_ID,
      sample_rate = 16000
    } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'text is required' });
    }

    if (!ELEVENLABS_API_KEY) {
      return res.status(500).json({ error: 'ELEVENLABS_API_KEY not configured' });
    }

    const validRates = [16000, 22050, 24000, 44100];
    const rate = validRates.includes(sample_rate) ? sample_rate : 16000;
    const outputFormat = `pcm_${rate}`;

    console.log(`[TTS Stream] Streaming PCM audio: "${text.substring(0, 50)}..." @ ${rate}Hz`);

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice_id}/stream?output_format=${outputFormat}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_turbo_v2_5',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('[TTS Stream] ElevenLabs error:', error);
      return res.status(response.status).json({ 
        error: 'ElevenLabs API error', 
        details: error 
      });
    }

    // Set headers for streaming PCM
    res.setHeader('Content-Type', 'audio/pcm');
    res.setHeader('X-Sample-Rate', rate);
    res.setHeader('X-Bit-Depth', 16);
    res.setHeader('X-Channels', 1);
    res.setHeader('X-Byte-Order', 'little-endian');
    res.setHeader('Transfer-Encoding', 'chunked');

    // Pipe the stream directly
    const reader = response.body.getReader();
    
    const pump = async () => {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      res.end();
    };

    pump().catch(err => {
      console.error('[TTS Stream] Stream error:', err);
      res.end();
    });

  } catch (error) {
    console.error('[TTS Stream] Error:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`ElevenLabs PCM Test Server running on port ${PORT}`);
  console.log(`API Key configured: ${!!ELEVENLABS_API_KEY}`);
});
