const express = require('express');
const https = require('https');

const router = express.Router();

const GEMINI_KEY = process.env.GEMINI_KEY;
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

function geminiFetch(body) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(GEMINI_URL);
    urlObj.searchParams.set('key', GEMINI_KEY);
    const json = JSON.stringify(body);
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(json),
      },
      timeout: 20000,
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Request timed out')); });
    req.write(json);
    req.end();
  });
}

const greetingKeywords = ['hello', 'hi', 'hey', 'good morning', 'good evening', 'good afternoon', 'muraho', 'bite', 'hola', 'bonjour'];

const localSystemResponses = [
  { keywords: ['irembo', 'apply irembo', 'irembo service'], response: 'To apply for Irembo services: 1) Visit irembo.gov.rw or use the Irembo section in this platform. 2) Select the service you need (e.g., birth certificate, land title, business registration). 3) Fill in the required information and upload documents. 4) Pay the applicable fee via MoMo or bank. 5) Receive a reference number to track your application. Most services are processed within 3-5 business days.' },
  { keywords: ['mutual', 'health insurance', 'mutuelle', 'cbhi'], response: 'Mutual Health Insurance (CBHI/Mutuelle de Santé) in Rwanda: Annual premiums start at 3,000 RWF per person. You can register at your local Ubudehe office or health center. Benefits include consultations, hospitalization, and maternity care with co-payments as low as 10%. Payment is available through MoMo or at partner banks.' },
  { keywords: ['bank', 'bank account', 'open bank', 'banking'], response: 'To open a bank account in Rwanda: Choose from banks like BK (Bank of Kigali), Equity, I&M, or Cogebanque. Requirements: National ID or passport, proof of residence (utility bill), and passport photo. Minimum deposits range from 0-5,000 RWF. You can apply via the Banking section on this platform or visit a branch.' },
  { keywords: ['agriculture', 'farming', 'farmer', 'crop', 'harvest', 'fertilizer'], response: 'Agriculture services available: 1) Browse and order inputs (seeds, fertilizers, tools) from verified suppliers. 2) List your harvest for sale to traders. 3) Check real-time market prices across all provinces. 4) Request logistics for crop transport. 5) Connect with verified traders. Use the Agriculture section on this platform to access these services.' },
  { keywords: ['wasac', 'water'], response: 'WASAC (Water and Sanitation Corporation) services: Apply for new water connection, report leaks, pay water bills, and request sanitation services. Connection fees start at 50,000 RWF for residential. You can pay bills via MoMo, bank, or through the Utilities section on this platform.' },
  { keywords: ['school', 'education', 'student', 'university', 'nesa', 'apply school'], response: 'Education services: 1) Apply to secondary schools (Senior 1-6) and view available combinations. 2) Check NESA exam results and timetables. 3) Apply to universities (University of Rwanda, Akilah, etc.). 4) Head teachers can manage applications and approve placements. Visit the Education section to get started.' },
  { keywords: ['job', 'employment', 'work', 'career', 'hiring'], response: 'Job services on One Rwanda: Browse current job openings across Rwanda, apply directly with your profile, and track applications. Employers can post jobs and find talent. Key sectors: IT, healthcare, education, agriculture, finance, and government. Visit the Jobs/Employment section.' },
  { keywords: ['transport', 'bus', 'travel', 'taxi', 'motorbike'], response: 'Transport services: Book bus tickets (intercity and rural routes), check fares and schedules, request moto-taxi pickup, and track your trips. Major routes include Kigali-Musanze (2h, ~3,000 RWF), Kigali-Butare (2.5h, ~3,500 RWF). Use the Transport section.' },
  { keywords: ['police', 'report', 'emergency', 'crime', 'safety'], response: 'Rwanda National Police services: Report incidents, find nearby police stations, request police clearance certificates, and view crime prevention tips. Emergency: Dial 112 (police), 912 (ambulance), or 111 (fire). Visit the Police section for more.' },
  { keywords: ['health', 'hospital', 'clinic', 'doctor', 'appointment', 'pharmacy'], response: 'Healthcare services: Find hospitals and clinics near you, book doctor appointments, check pharmacy medication stock, and access telemedicine. Major hospitals: CHUK (Kigali), Kibagabaga, Ruhengeri, Butare University Hospital. Use the Health section.' },
  { keywords: ['tourism', 'visit', 'tourist', 'attraction', 'hotel', 'accommodation'], response: 'Visit Rwanda tourism: Explore national parks (Volcanoes, Nyungwe, Akagera), book accommodations from lodges to hotels, apply for tourist visas, and discover cultural attractions. Popular: Gorilla trekking ($1,500/person), Nyungwe canopy walk, Kigali Genocide Memorial. Visit the Tourism section.' },
  { keywords: ['business', 'register business', 'company', 'rbd', 'rdb'], response: 'Business registration in Rwanda: Register with RDB (Rwanda Development Board) online. Steps: 1) Reserve your business name. 2) Submit incorporation documents. 3) Register for taxes (RRA). 4) Get your trading license. Processing takes 1-3 days. Cost starts at 15,000 RWF. Use the Business section.' },
  { keywords: ['tax', 'rra', 'taxes', 'file tax', 'income tax'], response: 'RRA (Rwanda Revenue Authority) services: File income taxes, VAT returns, and withholding taxes. Register for a TIN (Tax Identification Number). Due dates: Monthly returns by the 15th, annual returns by March 31. Use e-Tax portal or the Tax section on this platform.' },
  { keywords: ['momo', 'mobile money', 'mtn', 'airtel', 'money transfer'], response: 'Mobile Money services: Send and receive money, pay bills, buy airtime, withdraw cash, and make merchant payments. MTN MoMo and Airtel Money are available. Daily limits vary by tier (Tier 1: up to 300,000 RWF). Use the MoMo Pay section.' },
  { keywords: ['electricity', 'reg', 'power', 'light'], response: 'REG (Rwanda Energy Group) electricity services: Apply for new connection, report power outages, pay electricity bills, and request meter inspections. Connection costs vary. Emergency: Call REG toll-free at 9090. Use the Utilities section for bill payment.' },
  { keywords: ['rwanda', 'history', 'culture', 'kinyarwanda', 'country'], response: 'Rwanda, the Land of a Thousand Hills, is known for its stunning landscapes, gorilla trekking, and rich culture. Key facts: Capital is Kigali, official languages are Kinyarwanda, English, French, and Swahili. Population ~13 million. Known for its remarkable post-genocide reconciliation and rapid development. Umuganda (community work) takes place on the last Saturday of each month.' },
];

function isGreeting(message) {
  const lower = message.toLowerCase().trim();
  return greetingKeywords.some((kw) => lower.includes(kw));
}

function findLocalSystemResponse(message) {
  const lower = message.toLowerCase().trim();
  let best = null;
  let bestScore = 0;
  for (const entry of localSystemResponses) {
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) {
        const score = kw.length / lower.length;
        if (score > bestScore) {
          bestScore = score;
          best = entry.response;
        }
      }
    }
  }
  return best;
}

function buildHistory(history) {
  const contents = [];
  if (Array.isArray(history)) {
    history.forEach((h) => {
      if (h.role && h.parts) {
        contents.push({ role: h.role === 'assistant' ? 'model' : h.role, parts: h.parts });
      }
    });
  }
  return contents;
}

function buildReplyHistory(contents) {
  return contents.map((c) => ({
    role: c.role === 'model' ? 'assistant' : c.role,
    parts: c.parts,
  }));
}

router.post('/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const isSimpleGreeting = isGreeting(message);

    if (isSimpleGreeting) {
      const contents = buildHistory(history);
      contents.push({ role: 'user', parts: [{ text: message }] });
      const localReply = findLocalSystemResponse(message) || 'Muraho! Welcome to One Rwanda! I am your AI assistant. You can ask me about:\n• Irembo services and applications\n• Agriculture, farming, and market prices\n• Schools, universities, and education\n• Jobs and employment opportunities\n• Health services and hospitals\n• Transport and travel\n• Tourism and attractions\n• Banking and mobile money\n• Water (WASAC), electricity (REG)\n• Business registration and taxes\n• Rwanda history and culture\n\nHow can I help you today?';
      return res.json({ reply: localReply, history: buildReplyHistory(contents) });
    }

    const contents = buildHistory(history);
    contents.push({ role: 'user', parts: [{ text: message }] });

    if (!GEMINI_KEY) {
      const fallback = findLocalSystemResponse(message);
      return res.json({ reply: fallback || 'I can help you with Rwanda government services. Try asking about Irembo, agriculture, schools, health, transport, or tourism.', history: buildReplyHistory(contents) });
    }

    const requestBody = {
      contents,
      systemInstruction: {
        parts: [{ text: `You are a helpful assistant for the One Rwanda Government Digital Services Platform.
You help citizens with information about government services in Rwanda including:
- Irembo services, Mutual Health Insurance, Bank services
- Agriculture, Trading, Shopping, Transport
- Jobs, University applications, FinTech
- Schools, Hospitals, Police, Weather
- WASAC (water), NESA (education), Legal services
- Youth Center, Creative arts, GovTech
- Tourism, Sports, Utilities, Security
- MoMo Pay, Electricity, Profile management
- Rwanda history, culture, and landmarks

Answer questions helpfully, concisely, and accurately.
If you don't know something, say so politely.
Be friendly and always respond in English or Kinyarwanda if asked.
Keep responses under 200 words unless more detail is needed.` }],
      },
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024,
        topP: 0.9,
        topK: 40,
      },
    };

    const geminiRes = await geminiFetch(requestBody);

    if (geminiRes.status === 429) {
      const fallback = findLocalSystemResponse(message);
      return res.json({
        reply: fallback || 'I am currently experiencing high demand. Please try asking about: Irembo services, agriculture, schools, health, transport, tourism, or Rwanda culture.',
        history: buildReplyHistory(contents),
      });
    }

    if (geminiRes.status !== 200) {
      const fallback = findLocalSystemResponse(message);
      return res.json({
        reply: fallback || 'I can help you with information about Rwanda government services. Try asking about Irembo, agriculture, schools, health services, transport, tourism, or how to use this platform.',
        history: buildReplyHistory(contents),
      });
    }

    const reply = geminiRes.body?.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate a response.';
    res.json({ reply, history: buildReplyHistory(contents) });
  } catch (error) {
    const fallback = findLocalSystemResponse(req.body?.message || '');
    res.json({
      reply: fallback || 'I can help you with Rwanda government services! Ask me about Irembo, agriculture, schools, health, transport, tourism, or Rwanda culture.',
      history: [],
    });
  }
});

module.exports = router;
