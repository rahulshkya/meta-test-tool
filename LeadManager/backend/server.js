const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const { createServer } = require('node:http');
const { Server } = require('socket.io');

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer,{
  cors:{origin:"*"},
});

io.on("connection",(socket)=>{
    console.log("Socket connected : ", socket.id);
    socket.on("disconnect", () => {
        console.log("Socket disconnected : ", socket.id);
    });
});
app.use(cors());
app.use(express.json());

let leads=[];

app.get("/",(req,res)=>{
  res.send("Hello World");
})

app.get("/leads",(req,res)=>{
    res.json(leads);
});
app.post("/leads",(req,res)=>{
    const {name,email}=req.body;
    const newLead={id:leads.length+1,name,email};
    console.log("New Lead Added:",newLead);
    leads.push(newLead);
    io.emit('lead:created', newLead);
    res.json(newLead);
});

app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const verifyToken = process.env.META_VERIFY_TOKEN;

  if (
    mode === 'subscribe' &&
    verifyToken &&
    token === verifyToken &&
    typeof challenge === 'string'
  ) {
    return res.status(200).type('text/plain').send(challenge);
  }

  if (!verifyToken) {
    console.error('Webhook verification failed: META_VERIFY_TOKEN is not set.');
    return res.sendStatus(500);
  }

  console.error('Webhook verification failed: mode or verify token did not match.');
  return res.sendStatus(403);
});
    
app.post('/webhook', async (req, res) => {
  const pageToken = process.env.META_PAGE_ACCESS_TOKEN;

  if (!pageToken) {
    console.error('META_PAGE_ACCESS_TOKEN is missing');
    return res.sendStatus(503);
  }

  try {
    for (const entry of req.body?.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const leadId = String(change.value?.leadgen_id ?? '');

        if (change.field !== 'leadgen' || !/^\d+$/.test(leadId)) {
          continue;
        }

        const id = `meta-${leadId}`;

        const response = await fetch(
          `https://graph.facebook.com/v27.0/${leadId}?fields=id,field_data`,
          { headers: { Authorization: `Bearer ${pageToken}` } }
        );

        if (!response.ok) {
          const { error } = await response.json().catch(() => ({}));

          console.error('Meta Graph API error:', {
            leadId,
            status: response.status,
            code: error?.code,
            subcode: error?.error_subcode,
            message: error?.message,
          });

          throw new Error(`Graph API returned HTTP ${response.status}`);
        }

        const { field_data: fields = [] } = await response.json();
        const name = fields.find((field) => field.name === 'full_name')?.values?.[0];
        const email = fields.find((field) => field.name === 'email')?.values?.[0];

        if (!name || !email) {
          console.log('Lead skipped because name or email is missing:', leadId);
          continue;
        }

        if (leads.some((lead) => lead.id === id)) {
          continue;
        }

        const newLead = { id, name, email };
        leads.push(newLead);
        io.emit('lead:created', newLead);
        console.log('Meta lead saved:', id);
      }
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error('Could not fetch Meta lead:', error.message);
    return res.sendStatus(502);
  }
});
const port = Number(process.env.PORT) || 5000;

httpServer.listen(port, '0.0.0.0', () => {
    console.log(`SERVER RUNNING AT PORT ${port}`);
    if (!process.env.META_VERIFY_TOKEN) {
      console.warn('META_VERIFY_TOKEN is not set; Meta webhook verification will fail.');
    }
})