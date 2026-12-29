const fs = require('fs');
const { createRxDatabase } = require('rxdb');
const { getRxStorageMemory } = require('rxdb/plugins/storage-memory');

const DB_PATH = process.env.DB_PATH || './ordonnances.json';

const ordonnanceSchema = {
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 100 },
    patient_id: { type: 'string' },
    rdv_id: { type: 'string' },
    medicaments: { type: 'string' },
    statut: { type: 'string' },
    date_emission: { type: 'string' }
  },
  required: ['id', 'patient_id', 'rdv_id', 'medicaments']
};

let db;

async function getDb() {
  if (db) return db;

  const database = await createRxDatabase({
    name: 'pharmaciedb',
    storage: getRxStorageMemory()
  });
  await database.addCollections({
    ordonnances: { schema: ordonnanceSchema }
  });

  // Au demarrage : relire les ordonnances du fichier
  if (fs.existsSync(DB_PATH)) {
    const saved = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    await database.ordonnances.bulkInsert(saved);
    console.log(` ${saved.length} ordonnance(s) relue(s)`);
  }

  // Apres chaque ajout ou modification : ecrire dans le fichier
  const saveDb = async () => {
    const all = await database.ordonnances.find().exec();
    fs.writeFileSync(DB_PATH, JSON.stringify(all.map(o => o.toJSON())));
  };
  database.ordonnances.postInsert(saveDb, false);
  database.ordonnances.postSave(saveDb, false);

  db = database;
  return db;
}

module.exports = { getDb };