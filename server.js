const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// Configure Google Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'your-gemini-api-key-here');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed!'), false);
    }
  }
});

// Predefined responses for common questions
const predefinedResponses = {
  "voice commands": "You can use voice commands like 'Tell me about RV400', 'What's the battery range?', 'Charging options', 'Pricing and variants', or ask any other question about Revolt Motors products.",
  "faq": "Frequently asked questions about Revolt bikes include: 1. What is the range of Revolt bikes? 2. How long does it take to charge? 3. What is the top speed? 4. What is the price? 5. Where can I buy a Revolt bike? 6. What is the warranty period? 7. How does battery swapping work?",
  "rv400": "The Revolt RV400 is India's first AI-enabled electric motorcycle. It offers a range of 150 km on a full charge and can reach a top speed of 85 km/h. It comes with removable lithium-ion batteries that can be charged at home or swapped at Revolt's battery swapping stations.",
  "range": "Revolt motorcycles offer a range of up to 150 km on a full charge, depending on riding conditions. The lithium-ion batteries are removable and can be fully charged in 4.5 hours.",
  "charging": "Revolt bikes can be charged in two ways: 1) Using a standard 5A socket at home (takes about 4.5 hours for full charge), or 2) Through Revolt's battery swapping stations where you can exchange your depleted battery for a fully charged one in just a few minutes.",
  "price": "The Revolt RV400 is priced starting at ₹1.25 lakh (ex-showroom). There's also a RV300 model with slightly lower specifications. Revolt offers various purchase options including outright purchase and a monthly subscription model.",
  "default": "Revolt Motors is revolutionizing electric mobility in India with smart, connected electric motorcycles. Our bikes offer great performance, low running costs, and zero emissions. How can I assist you further?"
};

// Text chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'No message provided' });
    }

    // Check for predefined responses
    const lowerCaseMessage = message.toLowerCase();
    let responseText = predefinedResponses.default;
    
    for (const key in predefinedResponses) {
      if (lowerCaseMessage.includes(key)) {
        responseText = predefinedResponses[key];
        break;
      }
    }

    // If it's not a predefined response, use Gemini AI
    if (responseText === predefinedResponses.default) {
      try {
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
        const result = await model.generateContent(
          `You are a helpful Revolt Motors assistant. Answer questions about Revolt electric vehicles. 
          Question: ${message}. 
          Keep the response concise, informative, and under 150 words.`
        );
        
        responseText = result.response.text();
      } catch (geminiError) {
        console.error('Gemini AI error:', geminiError);
        responseText = "I'm having trouble connecting to the AI service. Please try again later.";
      }
    }

    res.json({
      text: responseText,
      audio: null // You can add text-to-speech here later
    });
  } catch (error) {
    console.error('Error in /api/chat:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Voice chat endpoint - simplified version without speech-to-text
app.post('/api/voice-chat', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    // In a real implementation, you would process the audio here
    // For this demo, we'll just return a predefined response
    const responseText = "Thanks for your voice message! In a full implementation, I would process your audio and respond accordingly. For now, please type your question in the text box.";
    
    res.json({
      text: responseText,
      audio: null
    });
  } catch (error) {
    console.error('Error in /api/voice-chat:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Serve the frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});