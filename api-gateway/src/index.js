const express = require('express');
const bodyParser = require('body-parser');
const client = require('prom-client');
const { createHandler } = require('graphql-http/lib/use/express');
const { buildSchema } = require('graphql');
const { patientClient, rdvClient, pharmacieClient } = require('./grpc/clients');
const routes = require('./rest/routes');

const app = express();

// CORS : autorise l'interface web
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});
app.use(bodyParser.json());

// Health check pour Kubernetes
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'api-gateway' });
});

// Metriques pour Prometheus
client.collectDefaultMetrics();
const httpRequests = new client.Counter({
  name: 'http_requests_total',
  help: 'Nombre de requetes HTTP',
  labelNames: ['method', 'code']
});
app.use((req, res, next) => {
  res.on('finish', () => httpRequests.inc({ method: req.method, code: res.statusCode }));
  next();
});
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});

// API REST
app.use('/api', routes);

// GraphQL
const schema = buildSchema(`
  type Patient {
    id: ID!
    nom: String!
    prenom: String!
    date_naissance: String
    cin: String
    groupe_sanguin: String
    allergies: String
  }

  type RendezVous {
    id: ID!
    patient_id: String!
    medecin: String!
    date_heure: String!
    motif: String
    statut: String!
  }

  type Ordonnance {
    id: ID!
    patient_id: String!
    rdv_id: String!
    medicaments: String!
    statut: String!
    date_emission: String!
  }

  type Query {
    patient(id: ID!): Patient
    patients: [Patient]
    rendezvous(id: ID!): RendezVous
    rendezvousByPatient(patient_id: ID!): [RendezVous]
    ordonnance(id: ID!): Ordonnance
    ordonnancesByPatient(patient_id: ID!): [Ordonnance]
  }
`);

const root = {
  patient: ({ id }) => new Promise((resolve, reject) => {
    patientClient.getPatient({ id }, (err, res) => err ? reject(err) : resolve(res));
  }),
  patients: () => new Promise((resolve, reject) => {
    patientClient.listPatients({}, (err, res) => err ? reject(err) : resolve(res.patients));
  }),
  rendezvous: ({ id }) => new Promise((resolve, reject) => {
    rdvClient.getRendezVous({ id }, (err, res) => err ? reject(err) : resolve(res));
  }),
  rendezvousByPatient: ({ patient_id }) => new Promise((resolve, reject) => {
    rdvClient.listRendezVous({ patient_id }, (err, res) => err ? reject(err) : resolve(res.rendezvous));
  }),
  ordonnance: ({ id }) => new Promise((resolve, reject) => {
    pharmacieClient.getOrdonnance({ id }, (err, res) => err ? reject(err) : resolve(res));
  }),
  ordonnancesByPatient: ({ patient_id }) => new Promise((resolve, reject) => {
    pharmacieClient.listOrdonnances({ patient_id }, (err, res) => err ? reject(err) : resolve(res.ordonnances));
  }),
};

app.use('/graphql', createHandler({ schema, rootValue: root }));

app.listen(3000, () => {
  console.log(' API Gateway démarrée sur http://localhost:3000');
  console.log(' GraphQL disponible sur http://localhost:3000/graphql');
});