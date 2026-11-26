const http = require('http');

const data = JSON.stringify({
  title: "Fallen Tree Obstructing Main Access Road",
  description: "A large fallen tree is completely blocking traffic and pedestrian movement near the sector entrance.",
  domain: "ENERGY_ENVIRONMENT",
  domainName: "Clean Energy & Environmental Safety",
  urgency: "HIGH",
  priority: "HIGH",
  submitterName: "Resident Submitter",
  citizenEmail: "citizen@adhikar.in",
  district: "Ranchi",
  block: "Kanke",
  area: "Circular Road",
  latitude: 23.3441,
  longitude: 85.3096,
  isVisualEvidenceVerified: true,
  evidenceImageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb180c5f5?w=800"
});

const req = http.request({
  hostname: '127.0.0.1',
  port: 8085,
  path: '/api/challenges',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
}, (res) => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => {
    console.log("POST /api/challenges Status:", res.statusCode);
    console.log("Created Record:", JSON.parse(body));

    // Verify GET
    http.get('http://127.0.0.1:8085/api/challenges', (res2) => {
      let b2 = '';
      res2.on('data', d => b2 += d);
      res2.on('end', () => {
        const list = JSON.parse(b2);
        console.log(`GET /api/challenges count: ${list.length}`);
        console.log("Challenge in database:", list[0].title);
      });
    });
  });
});

req.write(data);
req.end();
